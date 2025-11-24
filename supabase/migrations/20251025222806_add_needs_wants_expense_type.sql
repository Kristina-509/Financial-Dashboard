/*
  # Add Needs/Wants Expense Type

  1. Changes to Existing Tables
    - Update expense_type column check constraint to include 'needs_wants'
    - Update expense_categories type column to include 'needs_wants'

  2. Notes
    - Needs/Wants expenses are tracked separately and NOT included in monthly totals
    - Users can move items from Needs/Wants to Living Expenses as appropriate
*/

-- Update expense_type check constraint
ALTER TABLE expenses DROP CONSTRAINT IF EXISTS expenses_expense_type_check;
ALTER TABLE expenses ADD CONSTRAINT expenses_expense_type_check 
  CHECK (expense_type IN ('bill', 'living', 'needs_wants'));

-- Update expense_categories type check constraint  
ALTER TABLE expense_categories DROP CONSTRAINT IF EXISTS expense_categories_type_check;
ALTER TABLE expense_categories ADD CONSTRAINT expense_categories_type_check 
  CHECK (type IN ('bill', 'living', 'needs_wants'));
