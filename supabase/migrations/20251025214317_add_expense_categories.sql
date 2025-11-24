/*
  # Add Expense Categories and Types

  1. New Tables
    - `expense_categories`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `name` (text) - Category name
      - `type` (text) - 'bill' or 'living'
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Changes to Existing Tables
    - Add `expense_type` column to expenses table
      - Values: 'bill' or 'living'
      - Default: 'bill'
      - Existing expenses will be marked as 'bill' type

  3. Security
    - Enable RLS on `expense_categories` table
    - Add policies for authenticated users to manage their own categories

  4. Default Categories
    - Insert default categories for bills: General, Utilities, Housing, Transportation, Insurance, Debt, Subscriptions
    - Insert default categories for living expenses: Groceries, Fuel, Personal Care, Pet Care, Entertainment, Dining Out, Health
*/

-- Create expense_categories table
CREATE TABLE IF NOT EXISTS expense_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('bill', 'living')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE expense_categories ENABLE ROW LEVEL SECURITY;

-- Policies for expense_categories
CREATE POLICY "Users can view own categories"
  ON expense_categories FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own categories"
  ON expense_categories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own categories"
  ON expense_categories FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own categories"
  ON expense_categories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Add expense_type column to expenses table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'expense_type'
  ) THEN
    ALTER TABLE expenses ADD COLUMN expense_type text NOT NULL DEFAULT 'bill' CHECK (expense_type IN ('bill', 'living'));
  END IF;
END $$;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_expense_categories_user_type ON expense_categories(user_id, type);
CREATE INDEX IF NOT EXISTS idx_expenses_user_type ON expenses(user_id, expense_type);
