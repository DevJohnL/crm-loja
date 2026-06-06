import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../prisma';
import { HttpError } from '../../lib/httpError';
import { serialize } from '../../lib/serialize';

const movementSchema = z.object({
  productId: z.number().int().positive(),
  type: z.enum(['ENTRADA', 'SAIDA']),
  quantity: z.coerce.number().int().positive('Quantidade deve ser maior que zero'),
  unitCost: z.coerce.number().min(0).nullish(),
  supplierId: z.number().int().positive().nullish(),
  reason: z.string().nullish(),
  updateCostPrice: z.boolean().default(false),
});

export const stockRouter = Router();

stockRouter.post('/movements', async (req, res) => {
  const data = movementSchema.parse(req.body);

  const movement = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: data.productId } });
    if (!product) throw new HttpError(404, 'Produto não encontrado.');

    if (data.type === 'SAIDA' && product.quantity < data.quantity) {
      throw new HttpError(400, `Estoque insuficiente: ${product.name} tem ${product.quantity} unidade(s).`);
    }

    const delta = data.type === 'ENTRADA' ? data.quantity : -data.quantity;
    await tx.product.update({
      where: { id: product.id },
      data: {
        quantity: { increment: delta },
        ...(data.type === 'ENTRADA' && data.updateCostPrice && data.unitCost != null
          ? { costPrice: data.unitCost }
          : {}),
      },
    });

    return tx.stockMovement.create({
      data: {
        productId: data.productId,
        type: data.type,
        quantity: data.quantity,
        unitCost: data.unitCost ?? undefined,
        supplierId: data.supplierId ?? undefined,
        reason: data.reason ?? undefined,
      },
      include: { product: { select: { name: true } }, supplier: { select: { name: true } } },
    });
  });

  res.status(201).json(serialize(movement));
});

stockRouter.get('/movements', async (req, res) => {
  const { productId, type, from, to } = req.query;
  const movements = await prisma.stockMovement.findMany({
    where: {
      ...(productId ? { productId: Number(productId) } : {}),
      ...(type ? { type: type as 'ENTRADA' | 'SAIDA' } : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: new Date(`${from}T00:00:00`) } : {}),
              ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
            },
          }
        : {}),
    },
    include: {
      product: { select: { name: true } },
      supplier: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  res.json(serialize(movements));
});
