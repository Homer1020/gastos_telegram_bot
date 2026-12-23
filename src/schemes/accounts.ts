import { z } from 'zod';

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
