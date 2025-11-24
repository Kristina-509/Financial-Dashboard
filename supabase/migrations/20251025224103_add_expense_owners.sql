/*
  # Add Expense Owners

  1. New Tables
    - `expense_owners`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `name` (text) - Owner name
      - `type` (text) - 'bill', 'living', or 'needs_wants'
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Changes to Existing Tables
    - Add `owner` column to expenses table (nullable text)

  3. Security
    - Enable RLS on `expense_owners` table
    - Add policies for authenticated users to manage their own owners

  4. Notes
    - Users can define custom owners for each expense type
    - Default owners: Kristina, Tom, Hobbs
*/

-- Create expense_owners table
CREATE TABLE IF NOT EXISTS expense_owners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('bill', 'living', 'needs_wants')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE expense_owners ENABLE ROW LEVEL SECURITY;

-- Policies for expense_owners
CREATE POLICY "Users can view own owners"
  ON expense_owners FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own owners"
  ON expense_owners FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own owners"
  ON expense_owners FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own owners"
  ON expense_owners FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Add owner column to expenses table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'owner'
  ) THEN
    ALTER TABLE expenses ADD COLUMN owner text;
  END IF;
END $$;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_expense_owners_user_type ON expense_owners(user_id, type);
