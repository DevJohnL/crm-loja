import { Prisma } from '@prisma/client';
import { prisma } from '../../prisma';
import { HttpError } from '../../lib/httpError';
import { CreateSaleInput } from './sales.schema';

const D = (n: number | string | Prisma.Decimal) => new Prisma.Decimal(n);

export const salesService = {
  /**
   * Finaliza a venda do PDV em uma única transação:
   * valida caixa aberto e estoque, cria Sale + itens (snapshot de preço),
   * baixa estoque, registra StockMovement e (se dinheiro) CashMovement.
   */
  async create(data: CreateSaleInput) {
    const session = await prisma.cashSession.findFirst({ where: { status: 'ABERTO' } });
    if (!session) throw new HttpError(400, 'Nenhum caixa aberto. Abra o caixa antes de vender.');

    return prisma.$transaction(async (tx) => {
      // valida estoque e captura snapshot de preço
      const items: { productId: number; quantity: number; unitPrice: Prisma.Decimal; total: Prisma.Decimal }[] = [];
      let subtotal = D(0);

      for (const item of data.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product || !product.active) {
          throw new HttpError(404, `Produto ${item.productId} não encontrado ou inativo.`);
        }
        if (product.quantity < item.quantity) {
          throw new HttpError(400, `Estoque insuficiente: "${product.name}" tem ${product.quantity} unidade(s).`);
        }
        const total = D(product.salePrice).times(item.quantity);
        items.push({ productId: product.id, quantity: item.quantity, unitPrice: product.salePrice, total });
        subtotal = subtotal.plus(total);
      }

      const discount = D(data.discount);
      if (discount.gt(subtotal)) throw new HttpError(400, 'Desconto não pode ser maior que o subtotal.');
      const total = subtotal.minus(discount);

      const sale = await tx.sale.create({
        data: {
          customerId: data.customerId ?? undefined,
          cashSessionId: session.id,
          paymentMethod: data.paymentMethod,
          subtotal,
          discount,
          total,
          items: { create: items },
        },
        include: { items: { include: { product: { select: { name: true } } } }, customer: true },
      });

      // baixa de estoque + histórico
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { quantity: { decrement: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            type: 'SAIDA',
            quantity: item.quantity,
            saleId: sale.id,
            reason: `Venda #${sale.id}`,
          },
        });
      }

      // só dinheiro impacta o caixa físico
      if (data.paymentMethod === 'DINHEIRO') {
        await tx.cashMovement.create({
          data: {
            cashSessionId: session.id,
            type: 'VENDA',
            amount: total,
            saleId: sale.id,
            description: `Venda #${sale.id}`,
          },
        });
      }

      return sale;
    });
  },

  async list(params: { from?: string; to?: string; status?: string; customerId?: number }) {
    return prisma.sale.findMany({
      where: {
        ...(params.status ? { status: params.status as 'CONCLUIDA' | 'CANCELADA' } : {}),
        ...(params.customerId ? { customerId: params.customerId } : {}),
        ...(params.from || params.to
          ? {
              createdAt: {
                ...(params.from ? { gte: new Date(`${params.from}T00:00:00`) } : {}),
                ...(params.to ? { lte: new Date(`${params.to}T23:59:59.999`) } : {}),
              },
            }
          : {}),
      },
      include: {
        customer: { select: { name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  },

  async getById(id: number) {
    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        customer: true,
        items: { include: { product: { select: { name: true, sku: true } } } },
        cashSession: { select: { id: true } },
      },
    });
    if (!sale) throw new HttpError(404, 'Venda não encontrada.');
    return sale;
  },

  /** Cancela a venda: estorna estoque e, se foi dinheiro, lança estorno no caixa aberto. */
  async cancel(id: number) {
    const sale = await prisma.sale.findUnique({ where: { id }, include: { items: true } });
    if (!sale) throw new HttpError(404, 'Venda não encontrada.');
    if (sale.status === 'CANCELADA') throw new HttpError(400, 'Venda já está cancelada.');

    return prisma.$transaction(async (tx) => {
      for (const item of sale.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { quantity: { increment: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            type: 'ENTRADA',
            quantity: item.quantity,
            saleId: sale.id,
            reason: `Estorno da venda #${sale.id}`,
          },
        });
      }

      if (sale.paymentMethod === 'DINHEIRO') {
        const openSession = await tx.cashSession.findFirst({ where: { status: 'ABERTO' } });
        if (openSession) {
          await tx.cashMovement.create({
            data: {
              cashSessionId: openSession.id,
              type: 'ESTORNO',
              amount: sale.total,
              saleId: sale.id,
              description: `Estorno da venda #${sale.id}`,
            },
          });
        }
      }

      return tx.sale.update({
        where: { id: sale.id },
        data: { status: 'CANCELADA' },
        include: { items: { include: { product: { select: { name: true } } } }, customer: true },
      });
    });
  },
};
