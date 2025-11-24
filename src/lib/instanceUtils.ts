import type { Income, Expense, IncomeInstance, ExpenseInstance } from './supabase';
import { getPaymentDatesForMonth, getExpenseOccurrencesForMonth } from './dateUtils';

export function generateIncomeInstances(
  income: Income,
  month: number,
  year: number
): Omit<IncomeInstance, 'id' | 'user_id' | 'created_at' | 'updated_at'>[] {
  const instances: Omit<IncomeInstance, 'id' | 'user_id' | 'created_at' | 'updated_at'>[] = [];

  const paymentDates = getPaymentDatesForMonth(income, year, month);

  paymentDates.forEach(date => {
    const dateStr = date.toISOString().split('T')[0];
    instances.push({
      income_id: income.id,
      instance_date: dateStr,
      amount: Number(income.amount),
      notes: '',
      is_generated: true,
    });
  });

  return instances;
}

export function generateExpenseInstances(
  expense: Expense,
  month: number,
  year: number
): Omit<ExpenseInstance, 'id' | 'user_id' | 'created_at' | 'updated_at'>[] {
  const instances: Omit<ExpenseInstance, 'id' | 'user_id' | 'created_at' | 'updated_at'>[] = [];

  const frequency = expense.frequency?.toLowerCase();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);

  if (frequency === 'monthly') {
    if (!expense.start_date) return instances;

    const startDate = new Date(expense.start_date);
    if (startDate > monthEnd) return instances;

    if (expense.end_date) {
      const endDate = new Date(expense.end_date);
      if (endDate < monthStart) return instances;
    }

    const day = expense.due_date ? parseInt(expense.due_date) : 1;
    const instanceDate = new Date(year, month, day);

    instances.push({
      expense_id: expense.id,
      instance_date: instanceDate.toISOString().split('T')[0],
      amount: Number(expense.amount),
      notes: '',
      is_generated: true,
      paid: 0,
      date_paid: null,
      amount_paid: null,
    });
  } else if (frequency === 'yearly') {
    if (!expense.due_date) return instances;

    const dueDate = new Date(expense.due_date);
    const expenseMonth = dueDate.getMonth();

    if (expenseMonth !== month) return instances;

    if (expense.end_date) {
      const endDate = new Date(expense.end_date);
      if (year > endDate.getFullYear()) return instances;
    }

    if (year >= dueDate.getFullYear()) {
      const instanceDate = new Date(year, month, dueDate.getDate());
      instances.push({
        expense_id: expense.id,
        instance_date: instanceDate.toISOString().split('T')[0],
        amount: Number(expense.amount),
        notes: '',
        is_generated: true,
        paid: 0,
        date_paid: null,
        amount_paid: null,
      });
    }
  } else if (frequency === 'weekly') {
    const occurrences = getExpenseOccurrencesForMonth(expense, year, month);

    occurrences.forEach(date => {
      const dateStr = date.toISOString().split('T')[0];
      instances.push({
        expense_id: expense.id,
        instance_date: dateStr,
        amount: Number(expense.amount),
        notes: '',
        is_generated: true,
        paid: 0,
        date_paid: null,
        amount_paid: null,
      });
    });
  } else if (frequency === 'one-time') {
    if (!expense.due_date) return instances;

    const dueDate = new Date(expense.due_date);
    if (dueDate.getMonth() === month && dueDate.getFullYear() === year) {
      instances.push({
        expense_id: expense.id,
        instance_date: expense.due_date,
        amount: Number(expense.amount),
        notes: '',
        is_generated: true,
        paid: 0,
        date_paid: null,
        amount_paid: null,
      });
    }
  }

  return instances;
}

export function getInstancesForMonth(
  instances: (IncomeInstance | ExpenseInstance)[],
  month: number,
  year: number
): (IncomeInstance | ExpenseInstance)[] {
  // Format as YYYY-MM for comparison to avoid timezone issues
  const targetYearMonth = `${year}-${String(month + 1).padStart(2, '0')}`;

  return instances.filter(instance => {
    // Extract year-month from instance_date (YYYY-MM-DD)
    const instanceYearMonth = instance.instance_date.substring(0, 7);
    return instanceYearMonth === targetYearMonth;
  });
}

export function hasInstancesForMonth(
  instances: (IncomeInstance | ExpenseInstance)[],
  month: number,
  year: number
): boolean {
  return getInstancesForMonth(instances, month, year).length > 0;
}

export function calculateIncomeForMonth(
  income: Income,
  month: number,
  year: number,
  instances: IncomeInstance[]
): number {
  const monthInstances = getInstancesForMonth(instances, month, year) as IncomeInstance[];

  if (monthInstances.length > 0) {
    return monthInstances.reduce((sum, instance) => sum + Number(instance.amount), 0);
  }

  const paymentDates = getPaymentDatesForMonth(income, year, month);
  return Number(income.amount) * paymentDates.length;
}

export function calculateExpenseForMonth(
  expense: Expense,
  month: number,
  year: number,
  instances: ExpenseInstance[]
): number {
  const frequency = expense.frequency?.toLowerCase();

  if (frequency === 'weekly') {
    const monthInstances = getInstancesForMonth(instances, month, year) as ExpenseInstance[];

    if (monthInstances.length > 0) {
      return monthInstances.reduce((sum, instance) => sum + Number(instance.amount), 0);
    }

    const occurrences = getExpenseOccurrencesForMonth(expense, year, month);
    return Number(expense.amount) * occurrences.length;
  }

  return Number(expense.amount);
}
