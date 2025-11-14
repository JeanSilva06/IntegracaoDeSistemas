import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes from './routes/auth.routes.js';
import clientesRoutes from './routes/clientes.routes.js';
import produtosRoutes from './routes/produtos.routes.js';
import pedidosRoutes from './routes/pedidos.routes.js';
import faturasRoutes from './routes/faturas.routes.js'; // ✅ novo módulo adicionado

import { errorHandler } from './middlewares/error-handler.js';

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (_, res) => res.json({ ok: true }));

// 🔹 Rotas principais
app.use('/auth', authRoutes);
app.use('/clientes', clientesRoutes);
app.use('/produtos', produtosRoutes);
app.use('/pedidos', pedidosRoutes);
app.use('/faturas', faturasRoutes); // ✅ ativado

// 🔹 Middleware de erros
app.use(errorHandler);

export default app;
