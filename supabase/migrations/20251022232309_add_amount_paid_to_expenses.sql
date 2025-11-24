/*
  # Add amount_paid column to expenses table

  1. Changes
    - Add `amount_paid` column to `expenses` table
      - Type: numeric (decimal)
      - Nullable: true (expenses that aren't paid yet won't have this)
      - Default: null
  
  2. Purpose
    - Track the actual amount paid for an expense
    - Useful for variable expenses where the paid amount may differ from the budgeted amount
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'amount_paid'
  ) THEN
    ALTER TABLE expenses ADD COLUMN amount_paid numeric;
  END IF;
END $$;