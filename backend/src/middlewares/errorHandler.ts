import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { HttpError } from '../lib/httpError';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err instanceof ZodError) {
    const message = err.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
    return res.status(400).json({ error: `Dados inválidos — ${message}` });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = (err.meta?.target as string) ?? 'campo único';
      return res.status(409).json({ error: `Já existe um registro com esse valor (${target}).` });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Registro não encontrado.' });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({ error: 'Não é possível excluir: registro em uso por outros dados.' });
    }
  }

  console.error(err);
  return res.status(500).json({ error: 'Erro interno do servidor.' });
}
