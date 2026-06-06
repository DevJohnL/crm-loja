import { Router } from 'express';
import { salesService } from './sales.service';
import { createSaleSchema } from './sales.schema';
import { serialize } from '../../lib/serialize';

export const salesRouter = Router();

salesRouter.post('/', async (req, res) => {
  const data = createSaleSchema.parse(req.body);
  res.status(201).json(serialize(await salesService.create(data)));
});

salesRouter.get('/', async (req, res) => {
  const sales = await salesService.list({
    from: req.query.from as string | undefined,
    to: req.query.to as string | undefined,
    status: req.query.status as string | undefined,
    customerId: req.query.customerId ? Number(req.query.customerId) : undefined,
  });
  res.json(serialize(sales));
});

salesRouter.get('/:id', async (req, res) => {
  res.json(serialize(await salesService.getById(Number(req.params.id))));
});

salesRouter.post('/:id/cancel', async (req, res) => {
  res.json(serialize(await salesService.cancel(Number(req.params.id))));
});
