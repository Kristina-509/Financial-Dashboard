export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function convertToMonthly(amount: number, frequency: 'monthly' | 'biweekly' | 'weekly'): number {
  switch (frequency) {
    case 'weekly':
      return amount * 4;
    case 'biweekly':
      return amount * 2;
    case 'monthly':
    default:
      return amount;
  }
}

export function getCurrentMonth(): number {
  return new Date().getMonth() + 1;
}

export function getCurrentYear(): number {
  return new Date().getFullYear();
}

export function getMonthName(month: number): string {
  const date = new Date(2000, month - 1, 1);
  return date.toLocaleString('en-US', { month: 'long' });
}
