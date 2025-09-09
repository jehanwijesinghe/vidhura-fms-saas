export function formatCurrency(n: number, currency: string = 'LKR', locale = 'en-LK') {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(n);
  } catch {
    return new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(n);
  }
}
