/*
  # Add income owner support

  1. New Tables
    - `income_owners`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `name` (text) - owner name
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Changes
    - Add `owner` column to `income` table (nullable text field)
    
  3. Security
    - Enable RLS on `income_owners` table
    - Add policies for authenticated users to manage their own income owners

  4. Notes
    - Income owners can be used to track who receives each income source
    - Existing income records will have NULL owner initially
*/

-- Create income_owners table
CREATE TABLE IF NOT EXISTS income_owners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on income_owners
ALTER TABLE income_owners ENABLE ROW LEVEL SECURITY;

-- Create policies for income_owners
CREATE POLICY "Users can view own income owners"
  ON income_owners FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own income owners"
  ON income_owners FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own income owners"
  ON income_owners FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own income owners"
  ON income_owners FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Add owner column to income table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'income' AND column_name = 'owner'
  ) THEN
    ALTER TABLE income ADD COLUMN owner text;
  END IF;
END $$;
