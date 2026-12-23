const EXCHANGE_RATES_TO_USD: Record<string, number> = {
  USD: 1,
  EUR: 1.09,
  GBP: 1.27,
  INR: 0.012,
  JPY: 0.0067,
  AUD: 0.65,
  CAD: 0.72,
  SGD: 0.74,
  THB: 0.029,
};

export const SUPPORTED_CURRENCIES = Object.keys(EXCHANGE_RATES_TO_USD);

/**
 * Converts an amount from `fromCurrency` to `toCurrency` using static rates
 * (can be swapped for a live FX API later without changing callers).
 */
export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string
): number {
  if (fromCurrency === toCurrency) return Number(amount.toFixed(2));
  const fromRate = EXCHANGE_RATES_TO_USD[fromCurrency.toUpperCase()] ?? 1;
  const toRate = EXCHANGE_RATES_TO_USD[toCurrency.toUpperCase()] ?? 1;
  const amountInUsd = amount * fromRate;
  return Number((amountInUsd / toRate).toFixed(2));
}

export function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}
