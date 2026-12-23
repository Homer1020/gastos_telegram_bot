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
