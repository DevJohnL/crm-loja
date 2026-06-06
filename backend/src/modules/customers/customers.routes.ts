import { Router } from 'express';
import { customersService } from './customers.service';
import { customerSchema } from './customers.schema';
import { serialize } from '../../lib/serialize';

export const customersRouter = Router();

customersRouter.get('/', async (req, res) => {
  const search = req.query.search as string | undefined;
  res.json(serialize(await customersService.list(search)));
});

customersRouter.get('/:id', async (req, res) => {
  res.json(serialize(await customersService.getById(Number(req.params.id))));
});

customersRouter.get('/:id/sales', async (req, res) => {
  res.json(serialize(await customersService.getSales(Number(req.params.id))));
});

customersRouter.post('/', async (req, res) => {
  const data = customerSchema.parse(req.body);
  res.status(201).json(serialize(await customersService.create(data)));
});

customersRouter.put('/:id', async (req, res) => {
  const data = customerSchema.parse(req.body);
  res.json(serialize(await customersService.update(Number(req.params.id), data)));
});

customersRouter.delete('/:id', async (req, res) => {
  await customersService.remove(Number(req.params.id));
  res.status(204).end();
});
