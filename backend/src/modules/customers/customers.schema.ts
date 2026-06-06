import { z } from 'zod';

export const customerSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  personType: z.enum(['FISICA', 'JURIDICA']).default('FISICA'),
  document: z.string().nullish().transform((v) => (v ? v.replace(/\D/g, '') : null)),
  phone: z.string().nullish(),
  email: z.string().email('E-mail inválido').nullish().or(z.literal('').transform(() => null)),
  zipCode: z.string().nullish(),
  street: z.string().nullish(),
  number: z.string().nullish(),
  complement: z.string().nullish(),
  district: z.string().nullish(),
  city: z.string().nullish(),
  state: z.string().length(2, 'UF deve ter 2 letras').nullish().or(z.literal('').transform(() => null)),
  notes: z.string().nullish(),
});

export type CustomerInput = z.infer<typeof customerSchema>;
