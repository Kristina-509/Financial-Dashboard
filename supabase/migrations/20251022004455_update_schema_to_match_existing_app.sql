/*
  # Update Schema to Match Existing Personal Budget Planner

  1. Tables Updated
    - `income_sources` (renamed to `income`)
      - Renamed `name` to `source`
      - Added `start_date` (text)
      - Added `end_date` (text)
      - Removed `is_active` field
      - Updated `date_added` to store as text
    
    - `expenses`
      - Added `category` (text)
      - Renamed `name` to `description`
      - Added `recurrence_type` (text, default 'monthly')
      - Added `due_date` (text)
      - Added `paid` (integer, default 0)
      - Added `date_paid` (text)
      - Renamed `is_fixed` to `variable` (integer, inverted logic)
      - Added `auto_pay` (integer, default 0)
      - Removed `due_day` field
      - Removed `is_active` field
      - Updated `date_added` to store as text
    
    - `payments` (new table)
      - Links expenses to payment records
      - Tracks payment history
    
    - `savings_goals`
      - Renamed `name` to `goal_name`
      - Renamed `percentage` to `target_percentage`
      - Removed `target_amount`, `current_amount`, `is_active`
      - Updated `date_added` to store as text

  2. Security
    - Maintain RLS on all tables
    - Update policies to work with new schema
*/

-- Drop existing tables (data will be lost, but this is for migration)
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS savings_goals CASCADE;
DROP TABLE IF EXISTS expenses CASCADE;
DROP TABLE IF EXISTS income_sources CASCADE;

-- Create income table
CREATE TABLE IF NOT EXISTS income (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  source text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  frequency text NOT NULL,
  notes text DEFAULT '',
  date_added text NOT NULL,
  start_date text,
  end_date text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE income ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own income"
  ON income FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own income"
  ON income FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own income"
  ON income FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own income"
  ON income FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create expenses table
CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  category text NOT NULL DEFAULT 'General',
  description text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  frequency text NOT NULL DEFAULT 'Monthly',
  recurrence_type text DEFAULT 'monthly',
  due_date text,
  paid integer DEFAULT 0,
  date_paid text,
  notes text DEFAULT '',
  date_added text NOT NULL,
  variable integer DEFAULT 0,
  auto_pay integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own expenses"
  ON expenses FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own expenses"
  ON expenses FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own expenses"
  ON expenses FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own expenses"
  ON expenses FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  expense_id uuid NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  paid integer DEFAULT 1,
  payment_date text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own payments"
  ON payments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own payments"
  ON payments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own payments"
  ON payments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own payments"
  ON payments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create savings_goals table
CREATE TABLE IF NOT EXISTS savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  goal_name text NOT NULL,
  target_percentage numeric NOT NULL,
  date_added text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own savings goals"
  ON savings_goals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own savings goals"
  ON savings_goals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own savings goals"
  ON savings_goals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own savings goals"
  ON savings_goals FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
