import { Router } from 'express';
import { productsService } from './products.service';
import { productSchema } from './products.schema';
import { serialize } from '../../lib/serialize';

export const productsRouter = Router();

productsRouter.get('/', async (req, res) => {
  const products = await productsService.list({
    search: req.query.search as string | undefined,
    categoryId: req.query.categoryId ? Number(req.query.categoryId) : undefined,
    lowStock: req.query.lowStock === 'true',
    includeInactive: req.query.includeInactive === 'true',
  });
  res.json(serialize(products));
});

productsRouter.get('/search', async (req, res) => {
  const q = (req.query.q as string) ?? '';
  if (q.length < 1) return res.json([]);
  res.json(serialize(await productsService.search(q)));
});

productsRouter.get('/:id', async (req, res) => {
  res.json(serialize(await productsService.getById(Number(req.params.id))));
});

productsRouter.post('/', async (req, res) => {
  const data = productSchema.parse(req.body);
  res.status(201).json(serialize(await productsService.create(data)));
});

productsRouter.put('/:id', async (req, res) => {
  const data = productSchema.parse(req.body);
  res.json(serialize(await productsService.update(Number(req.params.id), data)));
});

productsRouter.delete('/:id', async (req, res) => {
  await productsService.remove(Number(req.params.id));
  res.status(204).end();
});
