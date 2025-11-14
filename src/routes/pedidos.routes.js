import { Router } from 'express';
import { authRequired } from '../middlewares/auth.js';
import * as ctrl from '../controllers/pedidos.controller.js';

const r = Router();

// Lista pedidos
r.get('/', authRequired, ctrl.listar);

// Detalhe de um pedido (com itens)
r.get('/:id', authRequired, ctrl.obter);

// Cria pedido
r.post('/', authRequired, ctrl.criar);

// ❌ Exclui pedido (só se PENDENTE / não faturado).
// O service faz: valida status, estorna estoque e cancela fatura não paga.
r.delete('/:id', authRequired, ctrl.remover);

export default r;
