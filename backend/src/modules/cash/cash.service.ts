import { Prisma } from '@prisma/client';
import { prisma } from '../../prisma';
import { HttpError } from '../../lib/httpError';

const D = (n: number | string | Prisma.Decimal) => new Prisma.Decimal(n);

export const cashService = {
  async getCurrent() {
    return prisma.cashSession.findFirst({
      where: { status: 'ABERTO' },
      include: { movements: { orderBy: { createdAt: 'desc' } } },
    });
  },

  /** Saldo esperado em dinheiro: abertura + vendas dinheiro + suprimentos − sangrias − estornos */
  computeExpected(session: { openingAmount: Prisma.Decimal; movements: { type: string; amount: Prisma.Decimal }[] }) {
    let expected = D(session.openingAmount);
    for (const m of session.movements) {
      if (m.type === 'VENDA' || m.type === 'SUPRIMENTO') expected = expected.plus(m.amount);
      if (m.type === 'SANGRIA' || m.type === 'ESTORNO') expected = expected.minus(m.amount);
    }
    return expected;
  },

  async open(openingAmount: number) {
    const current = await this.getCurrent();
    if (current) throw new HttpError(400, 'Já existe um caixa aberto. Feche-o antes de abrir outro.');

    return prisma.$transaction(async (tx) => {
      const session = await tx.cashSession.create({ data: { openingAmount: D(openingAmount) } });
      await tx.cashMovement.create({
        data: {
          cashSessionId: session.id,
          type: 'ABERTURA',
          amount: D(openingAmount),
          description: 'Abertura de caixa',
        },
      });
      return session;
    });
  },

  async addMovement(type: 'SANGRIA' | 'SUPRIMENTO', amount: number, description?: string | null) {
    const session = await this.getCurrent();
    if (!session) throw new HttpError(400, 'Nenhum caixa aberto.');

    if (type === 'SANGRIA') {
      const expected = this.computeExpected(session);
      if (D(amount).gt(expected)) {
        throw new HttpError(400, `Valor da sangria (R$ ${amount.toFixed(2)}) maior que o saldo do caixa (R$ ${expected.toFixed(2)}).`);
      }
    }

    return prisma.cashMovement.create({
      data: { cashSessionId: session.id, type, amount: D(amount), description: description ?? undefined },
    });
  },

  async close(closingAmount: number) {
    const session = await this.getCurrent();
    if (!session) throw new HttpError(400, 'Nenhum caixa aberto.');

    const expected = this.computeExpected(session);
    const difference = D(closingAmount).minus(expected);

    return prisma.$transaction(async (tx) => {
      await tx.cashMovement.create({
        data: {
          cashSessionId: session.id,
          type: 'FECHAMENTO',
          amount: D(closingAmount),
          description: 'Fechamento de caixa',
        },
      });
      return tx.cashSession.update({
        where: { id: session.id },
        data: {
          status: 'FECHADO',
          closingAmount: D(closingAmount),
          expectedAmount: expected,
          difference,
          closedAt: new Date(),
        },
      });
    });
  },

  async listSessions() {
    return prisma.cashSession.findMany({
      orderBy: { openedAt: 'desc' },
      take: 50,
      include: { _count: { select: { sales: true } } },
    });
  },

  async getSession(id: number) {
    const session = await prisma.cashSession.findUnique({
      where: { id },
      include: {
        movements: { orderBy: { createdAt: 'asc' }, include: { sale: { select: { id: true } } } },
        sales: { orderBy: { createdAt: 'asc' }, select: { id: true, total: true, paymentMethod: true, status: true } },
      },
    });
    if (!session) throw new HttpError(404, 'Sessão de caixa não encontrada.');
    return session;
  },
};
