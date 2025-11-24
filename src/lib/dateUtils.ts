import type { Income, Expense } from './supabase';

export const getDayName = (dayNum: number): string => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[dayNum] || '';
};

export const getOrdinalSuffix = (num: number): string => {
  const j = num % 10;
  const k = num % 100;
  if (j === 1 && k !== 11) return 'st';
  if (j === 2 && k !== 12) return 'nd';
  if (j === 3 && k !== 13) return 'rd';
  return 'th';
};

export const getNthWeekdayOfMonth = (year: number, month: number, dayOfWeek: number, weekOfMonth: number): Date | null => {
  const firstDay = new Date(year, month, 1, 12, 0, 0);
  const firstDayOfWeek = firstDay.getDay();

  let daysUntilTarget = (dayOfWeek - firstDayOfWeek + 7) % 7;
  let targetDate = 1 + daysUntilTarget + ((weekOfMonth - 1) * 7);

  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();

  if (targetDate > lastDayOfMonth) {
    return null;
  }

  return new Date(year, month, targetDate, 12, 0, 0);
};

export const getAllWeekdaysInMonth = (year: number, month: number, dayOfWeek: number): Date[] => {
  const dates: Date[] = [];
  const lastDay = new Date(year, month + 1, 0).getDate();

  for (let day = 1; day <= lastDay; day++) {
    const date = new Date(year, month, day, 12, 0, 0);
    if (date.getDay() === dayOfWeek) {
      dates.push(date);
    }
  }

  return dates;
};

export const getPaymentDatesForMonth = (income: Income, year: number, month: number): Date[] => {
  const pattern = income.recurrence_pattern?.toLowerCase();
  let dates: Date[] = [];

  if (pattern === 'monthly') {
    if (income.monthly_type === 'specific_date' && income.day_of_month !== null) {
      const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
      const dayOfMonth = Math.min(income.day_of_month, lastDayOfMonth);
      dates = [new Date(year, month, dayOfMonth, 12, 0, 0)];
    } else if (income.monthly_type === 'nth_weekday' && income.day_of_week !== null && income.week_of_month !== null) {
      const date = getNthWeekdayOfMonth(year, month, income.day_of_week, income.week_of_month);
      dates = date ? [date] : [];
    }
  } else if (pattern === 'weekly' && income.day_of_week !== null) {
    dates = getAllWeekdaysInMonth(year, month, income.day_of_week);
  }

  if (dates.length === 0) return [];

  const startDate = income.start_date ? new Date(income.start_date + 'T00:00:00') : null;
  const endDate = income.end_date ? new Date(income.end_date + 'T00:00:00') : null;

  return dates.filter(date => {
    if (startDate && date < startDate) return false;
    if (endDate && date > endDate) return false;
    return true;
  });
};

export const formatPaymentSchedule = (income: Income): string => {
  const pattern = income.recurrence_pattern?.toLowerCase();

  if (pattern === 'monthly') {
    if (income.monthly_type === 'specific_date' && income.day_of_month !== null) {
      const ordinal = income.day_of_month + getOrdinalSuffix(income.day_of_month);
      return `${ordinal} of each month`;
    }
    if (income.monthly_type === 'nth_weekday' && income.day_of_week !== null && income.week_of_month !== null) {
      const ordinal = income.week_of_month + getOrdinalSuffix(income.week_of_month);
      return `${ordinal} ${getDayName(income.day_of_week)} of month`;
    }
  }

  if (pattern === 'weekly' && income.day_of_week !== null) {
    return `Every ${getDayName(income.day_of_week)}`;
  }

  return income.frequency || 'Monthly';
};

export const formatDateList = (dates: Date[]): string => {
  if (dates.length === 0) return 'None';
  return dates.map(d => `${d.getMonth() + 1}/${d.getDate()}`).join(', ');
};

export const getMondaysInMonth = (year: number, month: number): Date[] => {
  const mondays: Date[] = [];
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  let current = new Date(firstDay);
  while (current.getDay() !== 1 && current <= lastDay) {
    current.setDate(current.getDate() + 1);
  }

  while (current <= lastDay) {
    mondays.push(new Date(current));
    current.setDate(current.getDate() + 7);
  }

  return mondays;
};

export const getExpenseOccurrencesForMonth = (expense: Expense, year: number, month: number): Date[] => {
  const frequency = expense.frequency?.toLowerCase();
  const dates: Date[] = [];

  if (frequency === 'weekly') {
    const startDate = expense.start_date ? new Date(expense.start_date + 'T00:00:00') : null;
    const endDate = expense.end_date ? new Date(expense.end_date + 'T00:00:00') : null;

    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month + 1, 0);

    if (startDate && startDate > monthEnd) return [];
    if (endDate && endDate < monthStart) return [];

    const mondays = getMondaysInMonth(year, month);

    return mondays.filter(date => {
      if (startDate && date < startDate) return false;
      if (endDate && date > endDate) return false;
      return true;
    });
  }

  return dates;
};
