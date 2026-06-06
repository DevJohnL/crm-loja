import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import { customersRouter } from './modules/customers/customers.routes';
import { categoriesRouter } from './modules/categories/categories.routes';
import { productsRouter } from './modules/products/products.routes';
import { suppliersRouter } from './modules/suppliers/suppliers.routes';
import { stockRouter } from './modules/stock/stock.routes';
import { cashRouter } from './modules/cash/cash.routes';
import { salesRouter } from './modules/sales/sales.routes';
import { dashboardRouter } from './modules/dashboard/dashboard.routes';

export const app = express();

app.use(cors({ origin: env.CORS_ORIGINS }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/customers', customersRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/products', productsRouter);
app.use('/api/suppliers', suppliersRouter);
app.use('/api/stock', stockRouter);
app.use('/api/cash', cashRouter);
app.use('/api/sales', salesRouter);
app.use('/api/dashboard', dashboardRouter);

app.use(errorHandler);
