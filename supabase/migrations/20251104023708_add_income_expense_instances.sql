/*
  # Add Income and Expense Instance Tracking

  This migration adds support for tracking individual weekly income and expense instances,
  allowing users to override base amounts for specific weeks (e.g., overtime pay, variable expenses).

  ## New Tables

  ### `income_instances`
  Tracks individual weekly income occurrences that override the base income entry
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key to auth.users)
  - `income_id` (uuid, foreign key to income)
  - `instance_date` (date) - The specific date this income instance occurs
  - `amount` (numeric) - The amount for this specific instance (overrides base)
  - `notes` (text) - Optional notes for this instance
  - `is_generated` (boolean) - True if auto-generated from base, false if manually customized
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `expense_instances`
  Tracks individual weekly expense occurrences that override the base expense entry
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key to auth.users)
  - `expense_id` (uuid, foreign key to expenses)
  - `instance_date` (date) - The specific date this expense instance occurs
  - `amount` (numeric) - The amount for this specific instance (overrides base)
  - `notes` (text) - Optional notes for this instance
  - `is_generated` (boolean) - True if auto-generated from base, false if manually customized
  - `paid` (integer) - Payment status for this instance
  - `date_paid` (date) - Date this instance was paid
  - `amount_paid` (numeric) - Amount actually paid for this instance
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ## Security
  - Enable RLS on both tables
  - Add policies for authenticated users to manage their own instances
  - Ensure users can only access instances linked to their own income/expenses

  ## Important Notes
  1. When instances exist for a period, calculations should use instance amounts instead of base amounts
  2. Instances completely override the base entry for that specific date
  3. Users can generate instances for a month, then customize individual weeks
  4. The `is_generated` flag helps track which instances have been customized
*/

-- Create income_instances table
CREATE TABLE IF NOT EXISTS income_instances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  income_id uuid NOT NULL REFERENCES income(id) ON DELETE CASCADE,
  instance_date date NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  notes text DEFAULT '',
  is_generated boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create expense_instances table
CREATE TABLE IF NOT EXISTS expense_instances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expense_id uuid NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  instance_date date NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  notes text DEFAULT '',
  is_generated boolean NOT NULL DEFAULT true,
  paid integer DEFAULT 0,
  date_paid date,
  amount_paid numeric,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_income_instances_user_id ON income_instances(user_id);
CREATE INDEX IF NOT EXISTS idx_income_instances_income_id ON income_instances(income_id);
CREATE INDEX IF NOT EXISTS idx_income_instances_date ON income_instances(instance_date);
CREATE INDEX IF NOT EXISTS idx_income_instances_user_income ON income_instances(user_id, income_id);

CREATE INDEX IF NOT EXISTS idx_expense_instances_user_id ON expense_instances(user_id);
CREATE INDEX IF NOT EXISTS idx_expense_instances_expense_id ON expense_instances(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_instances_date ON expense_instances(instance_date);
CREATE INDEX IF NOT EXISTS idx_expense_instances_user_expense ON expense_instances(user_id, expense_id);

-- Add unique constraint to prevent duplicate instances for the same date
CREATE UNIQUE INDEX IF NOT EXISTS idx_income_instances_unique_date 
  ON income_instances(income_id, instance_date);

CREATE UNIQUE INDEX IF NOT EXISTS idx_expense_instances_unique_date 
  ON expense_instances(expense_id, instance_date);

-- Enable Row Level Security
ALTER TABLE income_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_instances ENABLE ROW LEVEL SECURITY;

-- RLS Policies for income_instances

CREATE POLICY "Users can view own income instances"
  ON income_instances FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own income instances"
  ON income_instances FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own income instances"
  ON income_instances FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own income instances"
  ON income_instances FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for expense_instances

CREATE POLICY "Users can view own expense instances"
  ON expense_instances FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own expense instances"
  ON expense_instances FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own expense instances"
  ON expense_instances FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own expense instances"
  ON expense_instances FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Add updated_at trigger for income_instances
CREATE OR REPLACE FUNCTION update_income_instances_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_income_instances_updated_at
  BEFORE UPDATE ON income_instances
  FOR EACH ROW
  EXECUTE FUNCTION update_income_instances_updated_at();

-- Add updated_at trigger for expense_instances
CREATE OR REPLACE FUNCTION update_expense_instances_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_expense_instances_updated_at
  BEFORE UPDATE ON expense_instances
  FOR EACH ROW
  EXECUTE FUNCTION update_expense_instances_updated_at();
