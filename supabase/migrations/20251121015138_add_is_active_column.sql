/*
  # Add Soft Delete Support with is_active Column

  1. Changes
    - Add `is_active` boolean column to all main tables
    - Default value is TRUE for all existing and new records
    - This enables soft deletes instead of physical deletions
    
  2. Tables Updated
    - `expenses` - Add is_active column
    - `income` - Add is_active column
    - `expense_categories` - Add is_active column
    - `savings_goals` - Add is_active column
    - `expense_owners` - Add is_active column
    - `income_owners` - Add is_active column
    
  3. Important Notes
    - All existing records will be marked as active (TRUE)
    - Inactive records (FALSE) will be filtered out in application queries
    - Records can be reactivated by setting is_active back to TRUE
    - This preserves data for audit trails and historical reporting
*/

-- Add is_active column to expenses table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE expenses ADD COLUMN is_active boolean DEFAULT true NOT NULL;
  END IF;
END $$;

-- Add is_active column to income table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'income' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE income ADD COLUMN is_active boolean DEFAULT true NOT NULL;
  END IF;
END $$;

-- Add is_active column to expense_categories table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expense_categories' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE expense_categories ADD COLUMN is_active boolean DEFAULT true NOT NULL;
  END IF;
END $$;

-- Add is_active column to savings_goals table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'savings_goals' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE savings_goals ADD COLUMN is_active boolean DEFAULT true NOT NULL;
  END IF;
END $$;

-- Add is_active column to expense_owners table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expense_owners' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE expense_owners ADD COLUMN is_active boolean DEFAULT true NOT NULL;
  END IF;
END $$;

-- Add is_active column to income_owners table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'income_owners' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE income_owners ADD COLUMN is_active boolean DEFAULT true NOT NULL;
  END IF;
END $$;