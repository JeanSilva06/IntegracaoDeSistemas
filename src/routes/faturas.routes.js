import { Router } from 'express';
import { authRequired } from '../middlewares/auth.js';
import * as ctrl from '../controllers/faturas.controller.js';

const r = Router();

r.get('/', authRequired, ctrl.listar);
r.get('/:id', authRequired, ctrl.obter);
r.post('/:id/pagar', authRequired, ctrl.pagar);
r.post('/:id/cancelar', authRequired, ctrl.cancelar); // opcional

export default r;
