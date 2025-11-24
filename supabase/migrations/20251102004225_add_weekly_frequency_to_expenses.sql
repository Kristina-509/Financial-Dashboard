/*
  # Add Weekly Frequency to Expenses

  1. Changes
    - Update the frequency check constraint on expenses table to include 'weekly' and 'Weekly' options
    - Maintains compatibility with existing capitalized values (Monthly, Yearly, One-Time)
    - This allows expenses to be scheduled on a weekly basis (every Monday)

  2. Notes
    - Weekly expenses will calculate their due date to the Monday of each week
    - This helps with planning expenditures based on weekly income cycles
*/

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'expenses_frequency_check'
    AND table_name = 'expenses'
  ) THEN
    ALTER TABLE expenses DROP CONSTRAINT expenses_frequency_check;
  END IF;

  ALTER TABLE expenses ADD CONSTRAINT expenses_frequency_check 
    CHECK (frequency IN ('monthly', 'yearly', 'one-time', 'weekly', 'Monthly', 'Yearly', 'One-Time', 'Weekly'));
END $$;
