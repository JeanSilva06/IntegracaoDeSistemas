import * as service from '../services/faturas.service.js';

export async function listar(req, res, next) {
  try {
    res.json(await service.listar());
  } catch (e) { next(e); }
}

export async function obter(req, res, next) {
  try {
    const data = await service.obter(Number(req.params.id));
    res.json(data);
  } catch (e) { next(e); }
}

export async function pagar(req, res, next) {
  try {
    const usuarioId = req.user?.id;
    const data = await service.pagar(Number(req.params.id), usuarioId);
    res.json(data);
  } catch (e) { next(e); }
}

export async function cancelar(req, res, next) {
  try {
    const usuarioId = req.user?.id;
    const data = await service.cancelar(Number(req.params.id), usuarioId);
    res.json(data);
  } catch (e) { next(e); }
}
