import { Router } from 'express';
import * as ctrl from '../controllers/produtos.controller.js';
import { authRequired } from '../middlewares/auth.js';

const r = Router();
r.get('/', authRequired, ctrl.listar);
r.post('/', authRequired, ctrl.criar);
export default r;
