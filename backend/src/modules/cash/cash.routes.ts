import { Router } from 'express';
import { z } from 'zod';
import { cashService } from './cash.service';
import { serialize } from '../../lib/serialize';

const amountSchema = z.object({ amount: z.coerce.number().min(0, 'Valor inválido') });
const movementSchema = z.object({
  type: z.enum(['SANGRIA', 'SUPRIMENTO']),
  amount: z.coerce.number().positive('Valor deve ser maior que zero'),
  description: z.string().nullish(),
});

export const cashRouter = Router();

cashRouter.get('/current', async (_req, res) => {
  const session = await cashService.getCurrent();
  if (!session) return res.json(null);
  const expected = cashService.computeExpected(session);
  res.json(serialize({ ...session, expectedAmount: expected }));
});

cashRouter.post('/open', async (req, res) => {
  const { amount } = amountSchema.parse(req.body);
  res.status(201).json(serialize(await cashService.open(amount)));
});

cashRouter.post('/movements', async (req, res) => {
  const data = movementSchema.parse(req.body);
  res.status(201).json(serialize(await cashService.addMovement(data.type, data.amount, data.description)));
});

cashRouter.post('/close', async (req, res) => {
  const { amount } = amountSchema.parse(req.body);
  res.json(serialize(await cashService.close(amount)));
});

cashRouter.get('/sessions', async (_req, res) => {
  res.json(serialize(await cashService.listSessions()));
});

cashRouter.get('/sessions/:id', async (req, res) => {
  res.json(serialize(await cashService.getSession(Number(req.params.id))));
});
