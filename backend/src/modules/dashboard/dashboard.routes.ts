import { Router } from 'express';
import { prisma } from '../../prisma';
import { serialize } from '../../lib/serialize';

export const dashboardRouter = Router();

function parseRange(req: { query: Record<string, unknown> }) {
  const from = req.query.from ? new Date(`${req.query.from}T00:00:00`) : defaultFrom();
  const to = req.query.to ? new Date(`${req.query.to}T23:59:59.999`) : new Date();
  return { from, to };
}

function defaultFrom() {
  const d = new Date();
  d.setDate(d.getDate() - 29);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Faturamento, nº de vendas e ticket médio do período
dashboardRouter.get('/summary', async (req, res) => {
  const { from, to } = parseRange(req);
  const agg = await prisma.sale.aggregate({
    where: { status: 'CONCLUIDA', createdAt: { gte: from, lte: to } },
    _sum: { total: true },
    _count: true,
  });
  const revenue = Number(agg._sum.total ?? 0);
  const count = agg._count;
  res.json({
    revenue,
    salesCount: count,
    averageTicket: count > 0 ? revenue / count : 0,
  });
});

// Vendas por dia do período
dashboardRouter.get('/sales-by-period', async (req, res) => {
  const { from, to } = parseRange(req);
  const sales = await prisma.sale.findMany({
    where: { status: 'CONCLUIDA', createdAt: { gte: from, lte: to } },
    select: { createdAt: true, total: true },
  });

  const byDay = new Map<string, number>();
  // preenche todos os dias do período com zero para o gráfico ficar contínuo
  for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
    byDay.set(d.toISOString().slice(0, 10), 0);
  }
  for (const sale of sales) {
    const key = sale.createdAt.toISOString().slice(0, 10);
    byDay.set(key, (byDay.get(key) ?? 0) + Number(sale.total));
  }

  res.json([...byDay.entries()].map(([date, total]) => ({ date, total })));
});

// Produtos mais vendidos do período
dashboardRouter.get('/top-products', async (req, res) => {
  const { from, to } = parseRange(req);
  const limit = Number(req.query.limit ?? 5);

  const grouped = await prisma.saleItem.groupBy({
    by: ['productId'],
    where: { sale: { status: 'CONCLUIDA', createdAt: { gte: from, lte: to } } },
    _sum: { quantity: true, total: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: limit,
  });

  const products = await prisma.product.findMany({
    where: { id: { in: grouped.map((g) => g.productId) } },
    select: { id: true, name: true },
  });
  const nameById = new Map(products.map((p) => [p.id, p.name]));

  res.json(
    grouped.map((g) => ({
      productId: g.productId,
      name: nameById.get(g.productId) ?? `Produto ${g.productId}`,
      quantity: g._sum.quantity ?? 0,
      total: Number(g._sum.total ?? 0),
    }))
  );
});

// Faturamento por forma de pagamento no período
dashboardRouter.get('/cash-flow', async (req, res) => {
  const { from, to } = parseRange(req);
  const grouped = await prisma.sale.groupBy({
    by: ['paymentMethod'],
    where: { status: 'CONCLUIDA', createdAt: { gte: from, lte: to } },
    _sum: { total: true },
    _count: true,
  });
  res.json(
    grouped.map((g) => ({
      paymentMethod: g.paymentMethod,
      total: Number(g._sum.total ?? 0),
      count: g._count,
    }))
  );
});

// Produtos com estoque igual ou abaixo do mínimo
dashboardRouter.get('/low-stock', async (_req, res) => {
  const products = await prisma.product.findMany({
    where: { active: true },
    select: { id: true, name: true, quantity: true, minStock: true },
    orderBy: { quantity: 'asc' },
  });
  res.json(serialize(products.filter((p) => p.quantity <= p.minStock)));
});
