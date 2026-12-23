export function parseAmount(input: string): number | null {
  let s = input.trim().replace(/\s/g, '');
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');

  if (lastComma !== -1 && lastDot !== -1) {
    // Hay ambos: el que aparece último es el decimal
    if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.'); // 3.650,50
    else s = s.replace(/,/g, '');                                        // 3,650.50
  } else if (lastComma !== -1) {
    s = s.replace(',', '.');                                             // 12,50 -> 12.50
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');                                            // 3.650 -> 3650
  }

  // Después de normalizar: solo dígitos y hasta 2 decimales
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;

  const n = Number(s);
  return n > 0 ? n : null;
}

// 10050 -> "100.50" | -1250 -> "-12.50" | con moneda -> "100.50 USD"
export function formatAmount(cents: number, currency?: string): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.trunc(abs / 100);
  const decimals = String(abs % 100).padStart(2, '0');
  const text = `${sign}${whole}.${decimals}`;
  return currency ? `${text} ${currency}` : text;
}

export function calculateExchangeRate(
  sourceAmount: number,
  targetAmount: number,
  decimals = 6
): number {
  if (!Number.isFinite(sourceAmount) || !Number.isFinite(targetAmount)) {
    throw new TypeError("Amounts must be finite numbers.");
  }
  if (sourceAmount <= 0 || targetAmount <= 0) {
    throw new RangeError("Amounts must be greater than zero.");
  }

  const rate = Math.max(sourceAmount, targetAmount) / Math.min(sourceAmount, targetAmount);
  const factor = 10 ** decimals;
  return Math.round(rate * factor) / factor;
}
