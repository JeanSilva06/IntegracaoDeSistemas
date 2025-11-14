import * as service from '../services/auth.service.js';

export async function login(req, res, next) {
  try {
    const { usuario, senha } = req.body;
    const data = await service.login(usuario, senha);
    res.json(data);
  } catch (e) { next(e); }
}
