import { prisma } from '../../prisma';
import { HttpError } from '../../lib/httpError';
import { ProductInput } from './products.schema';

export const productsService = {
  async list(params: { search?: string; categoryId?: number; lowStock?: boolean; includeInactive?: boolean }) {
    return prisma.product.findMany({
      where: {
        ...(params.includeInactive ? {} : { active: true }),
        ...(params.categoryId ? { categoryId: params.categoryId } : {}),
        ...(params.search
          ? {
              OR: [
                { name: { contains: params.search } },
                { sku: { contains: params.search } },
                { barcode: { contains: params.search } },
              ],
            }
          : {}),
      },
      include: { category: { select: { name: true } } },
      orderBy: { name: 'asc' },
    }).then((products) =>
      params.lowStock ? products.filter((p) => p.quantity <= p.minStock) : products
    );
  },

  async search(q: string) {
    // autocomplete do PDV: nome, SKU ou código de barras
    return prisma.product.findMany({
      where: {
        active: true,
        OR: [{ name: { contains: q } }, { sku: { contains: q } }, { barcode: { contains: q } }],
      },
      take: 15,
      orderBy: { name: 'asc' },
    });
  },

  async getById(id: number) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: { select: { name: true } } },
    });
    if (!product) throw new HttpError(404, 'Produto não encontrado.');
    return product;
  },

  async create(data: ProductInput) {
    const { quantity, ...rest } = data;
    return prisma.$transaction(async (tx) => {
      const product = await tx.product.create({ data: { ...rest, quantity } });
      if (quantity > 0) {
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            type: 'ENTRADA',
            quantity,
            unitCost: data.costPrice,
            reason: 'Saldo inicial',
          },
        });
      }
      return product;
    });
  },

  async update(id: number, data: ProductInput) {
    await this.getById(id);
    // quantity não é alterada por aqui — apenas via movimentações de estoque
    const { quantity: _ignored, ...rest } = data;
    return prisma.product.update({ where: { id }, data: rest });
  },

  async remove(id: number) {
    await this.getById(id);
    const used = await prisma.saleItem.count({ where: { productId: id } });
    if (used > 0) {
      // soft delete: produto já vendido não pode sumir do histórico
      return prisma.product.update({ where: { id }, data: { active: false } });
    }
    await prisma.stockMovement.deleteMany({ where: { productId: id } });
    return prisma.product.delete({ where: { id } });
  },
};
