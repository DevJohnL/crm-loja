import { prisma } from '../../prisma';
import { HttpError } from '../../lib/httpError';
import { CustomerInput } from './customers.schema';

export const customersService = {
  async list(search?: string) {
    return prisma.customer.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search } },
              { document: { contains: search.replace(/\D/g, '') || search } },
              { phone: { contains: search } },
              { email: { contains: search } },
            ],
          }
        : undefined,
      orderBy: { name: 'asc' },
    });
  },

  async getById(id: number) {
    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new HttpError(404, 'Cliente não encontrado.');
    return customer;
  },

  async getSales(id: number) {
    await this.getById(id);
    return prisma.sale.findMany({
      where: { customerId: id },
      include: { items: { include: { product: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
  },

  async create(data: CustomerInput) {
    return prisma.customer.create({ data });
  },

  async update(id: number, data: CustomerInput) {
    await this.getById(id);
    return prisma.customer.update({ where: { id }, data });
  },

  async remove(id: number) {
    await this.getById(id);
    const salesCount = await prisma.sale.count({ where: { customerId: id } });
    if (salesCount > 0) {
      throw new HttpError(409, 'Cliente possui vendas registradas e não pode ser excluído.');
    }
    await prisma.customer.delete({ where: { id } });
  },
};
