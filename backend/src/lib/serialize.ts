import { Prisma } from '@prisma/client';

/**
 * Converte recursivamente Prisma.Decimal -> number para serialização JSON.
 * Toda aritmética monetária deve acontecer no backend com Decimal;
 * o frontend recebe number apenas para exibição.
 */
export function serialize<T>(data: T): T {
  if (data === null || data === undefined) return data;
  if (data instanceof Prisma.Decimal) return Number(data) as unknown as T;
  if (data instanceof Date) return data;
  if (Array.isArray(data)) return data.map(serialize) as unknown as T;
  if (typeof data === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      out[key] = serialize(value);
    }
    return out as T;
  }
  return data;
}
