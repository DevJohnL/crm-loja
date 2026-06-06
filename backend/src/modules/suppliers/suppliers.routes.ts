import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../prisma';
import { HttpError } from '../../lib/httpError';
import { serialize } from '../../lib/serialize';

const supplierSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  document: z.string().nullish().transform((v) => (v ? v.replace(/\D/g, '') : null)),
  phone: z.string().nullish(),
  email: z.string().email('E-mail inválido').nullish().or(z.literal('').transform(() => null)),
  notes: z.string().nullish(),
});

export const suppliersRouter = Router();

suppliersRouter.get('/', async (req, res) => {
  const search = req.query.search as string | undefined;
  const suppliers = await prisma.supplier.findMany({
    where: search ? { OR: [{ name: { contains: search } }, { document: { contains: search } }] } : undefined,
    orderBy: { name: 'asc' },
  });
  res.json(serialize(suppliers));
});

suppliersRouter.get('/:id', async (req, res) => {
  const supplier = await prisma.supplier.findUnique({ where: { id: Number(req.params.id) } });
  if (!supplier) throw new HttpError(404, 'Fornecedor não encontrado.');
  res.json(serialize(supplier));
});

suppliersRouter.post('/', async (req, res) => {
  const data = supplierSchema.parse(req.body);
  res.status(201).json(serialize(await prisma.supplier.create({ data })));
});

suppliersRouter.put('/:id', async (req, res) => {
  const data = supplierSchema.parse(req.body);
  res.json(serialize(await prisma.supplier.update({ where: { id: Number(req.params.id) }, data })));
});

suppliersRouter.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const count = await prisma.stockMovement.count({ where: { supplierId: id } });
  if (count > 0) throw new HttpError(409, 'Fornecedor possui movimentações de estoque vinculadas.');
  await prisma.supplier.delete({ where: { id } });
  res.status(204).end();
});
