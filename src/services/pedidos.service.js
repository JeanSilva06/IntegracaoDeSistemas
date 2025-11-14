import { pool } from '../config/db.js';

/**
 * Cria um pedido com itens, baixa estoque e gera fatura PENDENTE.
 * Tudo dentro de UMA transação (commit/rollback).
 *
 * payload esperado:
 * { clienteId: number, itens: [{ produtoId:number, qtd:number, preco?:number }] }
 * usuarioId vem do JWT (req.user.id)
 */
export async function criarPedido({ clienteId, usuarioId, itens }) {
  if (!clienteId || !usuarioId || !Array.isArray(itens) || itens.length === 0) {
    throw { status: 400, message: 'clienteId, usuarioId e itens são obrigatórios' };
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // valida cliente
    const [[cli]] = await conn.query('SELECT id FROM clientes WHERE id=?', [clienteId]);
    if (!cli) throw { status: 400, message: 'Cliente inexistente' };

    // valida produtos + estoque + calcula total
    let total = 0;
    for (const it of itens) {
      if (!it?.produtoId || !it?.qtd || it.qtd <= 0) {
        throw { status: 400, message: 'Cada item precisa de produtoId e qtd > 0' };
      }
      const [[p]] = await conn.query(
        'SELECT id, preco, qtd FROM produtos WHERE id=? FOR UPDATE',
        [it.produtoId]
      );
      if (!p) throw { status: 400, message: `Produto ${it.produtoId} inexistente` };
      if (p.qtd < it.qtd) {
        throw { status: 409, message: `Estoque insuficiente para produto ${it.produtoId}` };
      }
      const preco = Number(it.preco ?? p.preco);
      total += preco * it.qtd;
    }

    // cria pedido
    const [rPed] = await conn.query(
      'INSERT INTO pedidos (cliente_id, usuario_id, total, status) VALUES (?, ?, ?, "PENDENTE")',
      [clienteId, usuarioId, total]
    );
    const pedidoId = rPed.insertId;

    // itens + baixa estoque
    for (const it of itens) {
      const [[p]] = await conn.query('SELECT preco FROM produtos WHERE id=?', [it.produtoId]);
      const preco = Number(it.preco ?? p.preco);
      await conn.query(
        'INSERT INTO pedido_itens (pedido_id, produto_id, qtd, preco) VALUES (?,?,?,?)',
        [pedidoId, it.produtoId, it.qtd, preco]
      );
      await conn.query('UPDATE produtos SET qtd = qtd - ? WHERE id=?', [it.qtd, it.produtoId]);
    }

    // cria fatura pendente (1:1 com pedido)
    await conn.query(
      'INSERT INTO faturas (pedido_id, valor, status) VALUES (?,?, "PENDENTE")',
      [pedidoId, total]
    );

    await conn.commit();
    return { pedidoId, total, status: 'PENDENTE' };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function obterPedido(pedidoId) {
  const [[ped]] = await pool.query(
    `SELECT p.id, p.cliente_id, p.usuario_id, p.total, p.status, p.criado_em,
            c.nome AS cliente_nome
       FROM pedidos p
       JOIN clientes c ON c.id = p.cliente_id
      WHERE p.id = ?`,
    [pedidoId]
  );
  if (!ped) throw { status: 404, message: 'Pedido não encontrado' };

  const [itens] = await pool.query(
    `SELECT i.id, i.produto_id, pr.nome AS produto_nome, i.qtd, i.preco
       FROM pedido_itens i
       JOIN produtos pr ON pr.id = i.produto_id
      WHERE i.pedido_id = ?
      ORDER BY i.id`,
    [pedidoId]
  );

  const [[fat]] = await pool.query(
    'SELECT id, status, valor, criado_em FROM faturas WHERE pedido_id = ?',
    [pedidoId]
  );

  return { ...ped, itens, fatura: fat || null };
}

export async function listarPedidos() {
  const [rows] = await pool.query(
    `SELECT p.id, p.total, p.status, p.criado_em, c.nome AS cliente_nome
       FROM pedidos p
       JOIN clientes c ON c.id = p.cliente_id
      ORDER BY p.id DESC`
  );
  return rows;
}

/**
 * Remove um pedido SOMENTE se estiver PENDENTE (não faturado).
 * - Estorna o estoque dos itens.
 * - Cancela e REMOVE faturas associadas (respeitando ON DELETE RESTRICT).
 * - Bloqueia se fatura estiver PAGA.
 */
export async function removerPedido(pedidoId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1️⃣ Verifica o pedido
    const [[pedido]] = await conn.query(
      'SELECT id, status FROM pedidos WHERE id = ? FOR UPDATE',
      [pedidoId]
    );
    if (!pedido) throw { status: 404, message: 'Pedido não encontrado' };
    if (String(pedido.status).toUpperCase() !== 'PENDENTE') {
      throw { status: 409, message: 'Somente pedidos PENDENTES (não faturados) podem ser excluídos' };
    }

    // 2️⃣ Estorna estoque
    const [itens] = await conn.query(
      'SELECT produto_id, qtd FROM pedido_itens WHERE pedido_id = ?',
      [pedidoId]
    );
    for (const it of itens) {
      await conn.query(
        'UPDATE produtos SET qtd = qtd + ? WHERE id = ?',
        [it.qtd, it.produto_id]
      );
    }

    // 3️⃣ Cancela e deleta faturas associadas
    const [fats] = await conn.query(
      'SELECT id, status FROM faturas WHERE pedido_id = ? FOR UPDATE',
      [pedidoId]
    );

    if (fats.some(f => ['PAGA', 'PAGO'].includes(String(f.status || '').toUpperCase()))) {
      throw { status: 409, message: 'Pedido possui fatura paga — não pode ser excluído' };
    }

    if (fats.length > 0) {
      await conn.query('UPDATE faturas SET status = "CANCELADA" WHERE pedido_id = ?', [pedidoId]);
      await conn.query('DELETE FROM faturas WHERE pedido_id = ?', [pedidoId]);
    }

    // 4️⃣ Remove itens e o pedido
    await conn.query('DELETE FROM pedido_itens WHERE pedido_id = ?', [pedidoId]);
    await conn.query('DELETE FROM pedidos WHERE id = ?', [pedidoId]);

    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
