import { z } from 'zod';

const transactionSchema = z.object({
  amount: z.number().int().positive(),
  description: z.string().trim().max(200).optional(),
});

export function parseTransactionArgs(text: string) {
    const parts = text.trim().split(/\s+/);
    const amount = parts.shift();
    const description = parts.join(' ');
    return transactionSchema.safeParse({ amount: amount ? parseInt(amount) : undefined, description });
}

const transferSchema = z.object({
  amountOut: z.number().int().positive(),
  amountIn: z.number().int().positive(),
  fromId: z.number().int().optional(),
});

export function parseTransferArgs(text: string) {
    const parts = text.trim().split(/\s+/);
    const amountOut = parts.shift();
    const amountIn = parts.shift();

    return transferSchema.safeParse({ amountOut: amountOut ? parseInt(amountOut) : undefined, amountIn: amountIn ? parseInt(amountIn) : undefined, fromId: undefined });
}

const accountSchema = z.object({
  name: z.string().trim().min(2).max(40),
  currency: z.enum(['USD', 'VES', 'EUR']),
});

// "Banco de Venezuela VES" -> nombre: "Banco de Venezuela", moneda: "VES"
export function parseAccountArgs(text: string) {
  const parts = text.trim().split(/\s+/);
  const currency = parts.pop()?.toUpperCase();
  return accountSchema.safeParse({ name: parts.join(' '), currency });
}
