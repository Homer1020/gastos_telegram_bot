import { z } from 'zod';
import { parseAmount } from '../utils/money.js';

const transactionSchema = z.object({
  amount: z.number().positive(),
  description: z.string().trim().max(200).optional(),
});

export function parseTransactionArgs(text: string) {
  const parts = text.trim().split(/\s+/);
  const rawAmount = parts.shift() ?? '';
  const description = parts.join(' ');

  return transactionSchema.safeParse({
    amount: parseAmount(rawAmount) ?? undefined, // null (inválido) pasa a undefined y Zod lo rechaza
    description,
  });
}