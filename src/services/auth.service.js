import { pool } from '../config/db.js';
import jwt from 'jsonwebtoken';
import { compare } from '../utils/hash.js';

export async function login(usuario, senha) {
  if (!usuario || !senha)
    throw { status: 400, message: 'usuario e senha são obrigatórios' };

  const [rows] = await pool.query(
    'SELECT id, usuario, nome, senha_hash, perfil FROM usuarios WHERE usuario = ?',
    [usuario]
  );
  const user = rows[0];
  if (!user) throw { status: 401, message: 'Usuário ou senha inválidos' };

  // Durante os seeds você salvou "123456" em texto puro. Mantemos fallback temporário.
  const senhaOk = compare(senha, user.senha_hash) || senha === user.senha_hash;
  if (!senhaOk) throw { status: 401, message: 'Usuário ou senha inválidos' };

  const token = jwt.sign(
    { id: user.id, usuario: user.usuario, perfil: user.perfil },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  return { token, id: user.id, usuario: user.usuario, nome: user.nome, perfil: user.perfil };
}
