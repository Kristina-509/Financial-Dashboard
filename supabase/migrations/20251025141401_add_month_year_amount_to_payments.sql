/*
  # Add month, year, and amount_paid to payments table

  ## Changes
  1. Add fields to payments table:
     - `month` (integer): The month (1-12) this payment is for
     - `year` (integer): The year this payment is for
     - `amount_paid` (numeric): The amount that was paid
     - `notes` (text): Optional notes for this payment
  
  ## Notes
  - This allows tracking payments per month for recurring expenses
  - An expense can have different payment records for different months
  - October payment and November payment are tracked separately
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payments' AND column_name = 'month'
  ) THEN
    ALTER TABLE payments ADD COLUMN month integer NOT NULL DEFAULT 1;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payments' AND column_name = 'year'
  ) THEN
    ALTER TABLE payments ADD COLUMN year integer NOT NULL DEFAULT 2025;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payments' AND column_name = 'amount_paid'
  ) THEN
    ALTER TABLE payments ADD COLUMN amount_paid numeric NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payments' AND column_name = 'notes'
  ) THEN
    ALTER TABLE payments ADD COLUMN notes text DEFAULT '';
  END IF;
END $$;