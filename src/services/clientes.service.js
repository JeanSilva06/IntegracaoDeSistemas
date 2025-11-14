import { pool } from '../config/db.js';

export async function listar() {
  const [rows] = await pool.query(
    'SELECT id, nome, email, criado_em FROM clientes ORDER BY id DESC'
  );
  return rows;
}

export async function criar({ nome, email }) {
  if (!nome || !email) throw { status: 400, message: 'nome e email são obrigatórios' };
  const [r] = await pool.query(
    'INSERT INTO clientes (nome, email) VALUES (?, ?)', [nome, email]
  );
  return { id: r.insertId, nome, email };
}
