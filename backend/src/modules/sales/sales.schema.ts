import { z } from 'zod';

export const createSaleSchema = z.object({
  customerId: z.number().int().positive().nullish(),
  paymentMethod: z.enum(['DINHEIRO', 'CARTAO_DEBITO', 'CARTAO_CREDITO', 'PIX']),
  discount: z.coerce.number().min(0).default(0),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.coerce.number().int().positive('Quantidade deve ser maior que zero'),
      })
    )
    .min(1, 'A venda precisa de pelo menos um item'),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
