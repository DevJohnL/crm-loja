import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../prisma';
import { HttpError } from '../../lib/httpError';
import { serialize } from '../../lib/serialize';

const categorySchema = z.object({ name: z.string().min(1, 'Nome é obrigatório') });

export const categoriesRouter = Router();

categoriesRouter.get('/', async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  });
  res.json(serialize(categories));
});

categoriesRouter.post('/', async (req, res) => {
  const data = categorySchema.parse(req.body);
  res.status(201).json(serialize(await prisma.category.create({ data })));
});

categoriesRouter.put('/:id', async (req, res) => {
  const data = categorySchema.parse(req.body);
  res.json(serialize(await prisma.category.update({ where: { id: Number(req.params.id) }, data })));
});

categoriesRouter.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) throw new HttpError(409, 'Categoria possui produtos vinculados.');
  await prisma.category.delete({ where: { id } });
  res.status(204).end();
});
