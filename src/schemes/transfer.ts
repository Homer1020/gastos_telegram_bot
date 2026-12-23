import { z } from 'zod';
import { parseAmount } from '../utils/money.js';

const transferSchema = z.object({
  amountOut: z.number().positive(),
  amountIn: z.number().positive(),
  fromId: z.number().int().optional(),
});

export function parseTransferArgs(text: string) {
  const parts = text.trim().split(/\s+/);
  const rawOut = parts.shift() ?? '';
  const rawIn = parts.shift() ?? '';

  return transferSchema.safeParse({
    amountOut: parseAmount(rawOut) ?? undefined,
    amountIn: parseAmount(rawIn) ?? undefined,
  });
}