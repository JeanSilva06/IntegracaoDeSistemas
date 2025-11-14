import * as service from '../services/clientes.service.js';

export async function listar(req, res, next) {
  try {
    const data = await service.listar();
    res.json(data);
  } catch (e) { next(e); }
}

export async function criar(req, res, next) {
  try {
    const data = await service.criar(req.body);
    res.status(201).json(data);
  } catch (e) { next(e); }
}
