import { z } from 'zod';

export const productSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  sku: z.string().nullish().transform((v) => v || null),
  barcode: z.string().nullish().transform((v) => v || null),
  categoryId: z.number().int().positive().nullish(),
  costPrice: z.coerce.number().min(0, 'Preço de custo não pode ser negativo').default(0),
  salePrice: z.coerce.number().positive('Preço de venda deve ser maior que zero'),
  quantity: z.coerce.number().int().min(0).default(0),
  minStock: z.coerce.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

export type ProductInput = z.infer<typeof productSchema>;
