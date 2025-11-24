/*
  # Add monthly_type field to income table

  ## Changes
  1. Add `monthly_type` field to income table
     - Stores the type of monthly schedule: 'specific_date' or 'nth_weekday'
     - Used to distinguish between fixed dates (e.g., 15th of each month) and dynamic dates (e.g., 2nd Wednesday)
  
  ## Notes
  - 'specific_date': Uses day_of_month field for fixed date each month
  - 'nth_weekday': Uses week_of_month and day_of_week for patterns like "2nd Wednesday"
  - This allows flexibility for income like SS/SSD that changes based on the month
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'income' AND column_name = 'monthly_type'
  ) THEN
    ALTER TABLE income ADD COLUMN monthly_type text;
  END IF;
END $$;