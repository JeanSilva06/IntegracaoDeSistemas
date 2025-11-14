import { pool } from '../config/db.js';

export async function listar() {
  const [rows] = await pool.query(
    'SELECT id, nome, descricao, preco, qtd, qtd_min FROM produtos ORDER BY id DESC'
  );
  return rows;
}

export async function criar({ nome, descricao, preco, qtd, qtd_min = 0 }) {
  if (!nome || preco == null || qtd == null) {
    throw { status: 400, message: 'nome, preco e qtd são obrigatórios' };
  }
  if (Number(preco) < 0 || Number(qtd) < 0 || Number(qtd_min) < 0) {
    throw { status: 400, message: 'valores numéricos não podem ser negativos' };
  }

  try {
    const [r] = await pool.query(
      'INSERT INTO produtos (nome, descricao, preco, qtd, qtd_min) VALUES (?,?,?,?,?)',
      [nome, descricao || null, Number(preco), Number(qtd), Number(qtd_min)]
    );
    return { id: r.insertId, nome, descricao: descricao || null, preco: Number(preco), qtd: Number(qtd), qtd_min: Number(qtd_min) };
  } catch (e) {
    throw e;
  }
}
