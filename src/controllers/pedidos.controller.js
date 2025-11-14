import * as service from '../services/pedidos.service.js';

export async function criar(req, res, next) {
  try {
    const usuarioId = req.user?.id; // vem do JWT
    const { clienteId, itens } = req.body;
    const data = await service.criarPedido({ clienteId, usuarioId, itens });
    res.status(201).json(data);
  } catch (e) {
    next(e);
  }
}

export async function obter(req, res, next) {
  try {
    const data = await service.obterPedido(Number(req.params.id));
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function listar(req, res, next) {
  try {
    const rows = await service.listarPedidos();
    res.json(rows);
  } catch (e) {
    next(e);
  }
}

/**
 * DELETE /pedidos/:id
 * Exclui pedido apenas se estiver PENDENTE (não faturado).
 * O service:
 *  - valida status,
 *  - estorna estoque,
 *  - cancela fatura aberta/não paga,
 *  - remove itens e o pedido.
 * Respostas:
 *  - 204 sucesso
 *  - 404 se não encontrado
 *  - 409 se não for PENDENTE ou tiver fatura paga
 */
export async function remover(req, res, next) {
  try {
    const id = Number(req.params.id);
    await service.removerPedido(id);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
}
