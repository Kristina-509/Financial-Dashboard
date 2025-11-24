/*
  # Create Unified Categories System

  1. Overview
    This migration creates a unified categories table that combines both expense and income categories
    into a single table with a type discriminator. This simplifies category management by providing
    a single interface for adding categories regardless of their purpose.

  2. New Tables
    - `categories`
      - `id` (uuid, primary key) - Unique identifier
      - `user_id` (uuid, references auth.users) - Owner of the category
      - `name` (text) - Category name
      - `category_type` (text) - Either 'expense' or 'income'
      - `expense_type` (text, nullable) - For expense categories: 'bill', 'living', or 'needs_wants'
      - `income_type` (text, nullable) - For income categories: future use (e.g., 'salary', 'freelance', 'investment')
      - `is_active` (boolean) - Soft delete flag
      - `created_at` (timestamptz) - When category was created
      - `updated_at` (timestamptz) - When category was last modified

  3. Security
    - Enable RLS on `categories` table
    - Add policies for authenticated users to:
      - View their own categories
      - Insert their own categories
      - Update their own categories
      - Delete (soft delete) their own categories

  4. Indexes
    - Index on (user_id, category_type) for efficient filtering
    - Index on (user_id, is_active) for active categories queries

  5. Constraints
    - Check constraint: category_type must be 'expense' or 'income'
    - Check constraint: expense_type must be 'bill', 'living', or 'needs_wants' (when not null)
    - Check constraint: If category_type is 'expense', expense_type must not be null
    - Check constraint: If category_type is 'income', income_type should be used (future)
    
  6. Notes
    - This is a NEW table separate from expense_categories
    - Existing expense_categories table remains unchanged
    - This allows testing without affecting current functionality
    - Future migration can migrate data from old tables to new unified table
*/

-- Create unified categories table
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  name text NOT NULL,
  category_type text NOT NULL CHECK (category_type IN ('expense', 'income')),
  expense_type text CHECK (expense_type IN ('bill', 'living', 'needs_wants')),
  income_type text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add constraint: if category_type is 'expense', expense_type must not be null
ALTER TABLE categories ADD CONSTRAINT categories_expense_type_required
  CHECK (
    (category_type = 'expense' AND expense_type IS NOT NULL) OR
    (category_type = 'income')
  );

-- Enable RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Policies for categories
CREATE POLICY "Users can view own categories"
  ON categories FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own categories"
  ON categories FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own categories"
  ON categories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_categories_user_type ON categories(user_id, category_type);
CREATE INDEX IF NOT EXISTS idx_categories_user_active ON categories(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_categories_expense_type ON categories(user_id, expense_type) WHERE category_type = 'expense';
