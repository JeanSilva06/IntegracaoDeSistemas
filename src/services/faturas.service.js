import { pool } from '../config/db.js';

/** Lista faturas (com nome do cliente e status do pedido) */
export async function listar() {
  const [rows] = await pool.query(
    `SELECT f.id, f.pedido_id, f.valor, f.status, f.criado_em,
            p.status AS pedido_status, c.nome AS cliente_nome
       FROM faturas f
       JOIN pedidos p ON p.id = f.pedido_id
       JOIN clientes c ON c.id = p.cliente_id
      ORDER BY f.id DESC`
  );
  return rows;
}

/** Detalhe da fatura + itens do pedido */
export async function obter(id) {
  const [[fat]] = await pool.query(
    `SELECT f.id, f.pedido_id, f.valor, f.status, f.criado_em,
            p.status AS pedido_status, c.nome AS cliente_nome
       FROM faturas f
       JOIN pedidos p ON p.id = f.pedido_id
       JOIN clientes c ON c.id = p.cliente_id
      WHERE f.id = ?`,
    [id]
  );
  if (!fat) throw { status: 404, message: 'Fatura não encontrada' };

  const [itens] = await pool.query(
    `SELECT i.id, i.produto_id, pr.nome AS produto_nome, i.qtd, i.preco
       FROM pedido_itens i
       JOIN produtos pr ON pr.id = i.produto_id
      WHERE i.pedido_id = ?`,
    [fat.pedido_id]
  );
  return { ...fat, itens };
}

/** Paga fatura (atomicamente) e marca pedido como FATURADO */
export async function pagar(id, usuarioId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // trava fatura e pedido para evitar corrida
    const [[f]] = await conn.query(
      `SELECT f.id, f.pedido_id, f.valor, f.status,
              p.status AS pedido_status
         FROM faturas f
         JOIN pedidos p ON p.id = f.pedido_id
        WHERE f.id = ?
        FOR UPDATE`,
      [id]
    );
    if (!f) throw { status: 404, message: 'Fatura não encontrada' };
    if (f.status === 'PAGA') throw { status: 409, message: 'Fatura já está paga' };
    if (f.status === 'CANCELADA') throw { status: 409, message: 'Fatura cancelada' };
    if (f.pedido_status === 'CANCELADO') throw { status: 409, message: 'Pedido cancelado' };

    // atualiza status
    await conn.query('UPDATE faturas SET status="PAGA" WHERE id=?', [id]);
    await conn.query('UPDATE pedidos SET status="FATURADO" WHERE id=?', [f.pedido_id]);

    await conn.commit();
    return { id: f.id, pedido_id: f.pedido_id, valor: f.valor, status: 'PAGA' };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

/** (Opcional) Cancela fatura pendente e reverte pedido para PENDENTE */
export async function cancelar(id, usuarioId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[f]] = await conn.query(
      `SELECT f.id, f.pedido_id, f.status, p.status AS pedido_status
         FROM faturas f
         JOIN pedidos p ON p.id = f.pedido_id
        WHERE f.id = ?
        FOR UPDATE`,
      [id]
    );
    if (!f) throw { status: 404, message: 'Fatura não encontrada' };
    if (f.status === 'PAGA') throw { status: 409, message: 'Não é possível cancelar fatura paga' };
    if (f.status === 'CANCELADA') throw { status: 409, message: 'Fatura já cancelada' };

    await conn.query('UPDATE faturas SET status="CANCELADA" WHERE id=?', [id]);
    // por regra simples: pedido volta a PENDENTE (ajuste se quiser)
    await conn.query('UPDATE pedidos SET status="PENDENTE" WHERE id=?', [f.pedido_id]);

    await conn.commit();
    return { id: f.id, pedido_id: f.pedido_id, status: 'CANCELADA' };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
