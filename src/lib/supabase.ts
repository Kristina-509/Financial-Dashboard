import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Income = {
  id: string;
  user_id: string;
  source: string;
  amount: number;
  frequency: string;
  notes: string;
  date_added: string;
  start_date: string | null;
  end_date: string | null;
  recurrence_pattern: string;
  day_of_week: number | null;
  week_of_month: number | null;
  day_of_month: number | null;
  monthly_type: string | null;
  created_at: string;
  updated_at: string;
};

export type Expense = {
  id: string;
  user_id: string;
  category: string;
  description: string;
  amount: number;
  frequency: string;
  recurrence_type: string;
  due_date: string | null;
  paid: number;
  date_paid: string | null;
  amount_paid: number | null;
  notes: string;
  date_added: string;
  start_date: string;
  end_date: string | null;
  variable: number;
  auto_pay: number;
  expense_type: 'bill' | 'living' | 'needs_wants';
  owner: string | null;
  created_at: string;
  updated_at: string;
};

export type Payment = {
  id: string;
  user_id: string;
  expense_id: string;
  paid: number;
  payment_date: string;
  month: number;
  year: number;
  amount_paid: number;
  notes: string;
  created_at: string;
};

export type SavingsGoal = {
  id: string;
  user_id: string;
  goal_name: string;
  target_percentage: number;
  date_added: string;
  created_at: string;
  updated_at: string;
};

export type IncomeInstance = {
  id: string;
  user_id: string;
  income_id: string;
  instance_date: string;
  amount: number;
  notes: string;
  is_generated: boolean;
  created_at: string;
  updated_at: string;
};

export type ExpenseInstance = {
  id: string;
  user_id: string;
  expense_id: string;
  instance_date: string;
  amount: number;
  notes: string;
  is_generated: boolean;
  paid: number;
  date_paid: string | null;
  amount_paid: number | null;
  created_at: string;
  updated_at: string;
};

export type NotificationPreferences = {
  id: string;
  user_id: string;
  enabled: boolean;
  browser_enabled: boolean;
  overdue_enabled: boolean;
  due_soon_enabled: boolean;
  due_soon_days: number;
  daily_digest_enabled: boolean;
  daily_digest_time: string;
  created_at: string;
  updated_at: string;
};
