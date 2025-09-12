// Simulated cards: only the brand and last four digits are ever stored.
export function luhn(num: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (alt) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function cardBrand(num: string): string {
  if (/^4/.test(num)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(num)) return 'Mastercard';
  if (/^3[47]/.test(num)) return 'Amex';
  return 'Card';
}

export type CardInput = { number: string; expMonth: number; expYear: number };
export type ParsedCard = { brand: string; last4: string; expMonth: number; expYear: number };

export function parseCard(input: CardInput, now = new Date()): ParsedCard | { error: string } {
  const digits = String(input.number ?? '').replace(/[\s-]/g, '');
  if (!/^\d{13,19}$/.test(digits) || !luhn(digits)) return { error: 'Enter a valid card number (use 4242 4242 4242 4242 for a test card).' };
  const m = Number(input.expMonth);
  const y = Number(input.expYear);
  if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y)) return { error: 'Enter a valid expiry.' };
  const fullYear = y < 100 ? 2000 + y : y;
  if (fullYear < now.getFullYear() || (fullYear === now.getFullYear() && m < now.getMonth() + 1)) {
    return { error: 'This card has expired.' };
  }
  return { brand: cardBrand(digits), last4: digits.slice(-4), expMonth: m, expYear: fullYear };
}
