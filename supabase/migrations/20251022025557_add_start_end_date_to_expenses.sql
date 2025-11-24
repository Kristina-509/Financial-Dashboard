/*
  # Add start_date and end_date to expenses table

  1. Changes
    - Add `start_date` column (text, NOT NULL)
    - Add `end_date` column (text, nullable)
    - Populate start_date with existing date_added values for existing records
  
  2. Notes
    - start_date is required and represents when the expense begins
    - end_date is optional and represents when the expense ends
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'start_date'
  ) THEN
    ALTER TABLE expenses ADD COLUMN start_date text;
    UPDATE expenses SET start_date = date_added WHERE start_date IS NULL;
    ALTER TABLE expenses ALTER COLUMN start_date SET NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'end_date'
  ) THEN
    ALTER TABLE expenses ADD COLUMN end_date text;
  END IF;
END $$;
