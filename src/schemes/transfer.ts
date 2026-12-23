import { z } from 'zod';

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