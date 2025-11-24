/*
  # Add Income Recurrence Pattern Fields

  ## Changes
  1. Add recurrence pattern fields to income table:
     - `recurrence_pattern` (text) - Pattern type: 'weekly', 'nth_weekday_of_month', etc.
     - `day_of_week` (integer) - Day of week (0=Sunday, 1=Monday, ..., 6=Saturday)
     - `week_of_month` (integer) - Which week of the month (1=first, 2=second, 3=third, 4=fourth, 5=fifth)
  
  ## Notes
  - For weekly income (like Judge - every Friday): recurrence_pattern='weekly', day_of_week=5
  - For nth weekday (like SSD - 2nd Wednesday): recurrence_pattern='nth_weekday_of_month', day_of_week=3, week_of_month=2
  - For monthly income on specific date: existing frequency field is sufficient
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'income' AND column_name = 'recurrence_pattern'
  ) THEN
    ALTER TABLE income ADD COLUMN recurrence_pattern text DEFAULT 'monthly';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'income' AND column_name = 'day_of_week'
  ) THEN
    ALTER TABLE income ADD COLUMN day_of_week integer;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'income' AND column_name = 'week_of_month'
  ) THEN
    ALTER TABLE income ADD COLUMN week_of_month integer;
  END IF;
END $$;