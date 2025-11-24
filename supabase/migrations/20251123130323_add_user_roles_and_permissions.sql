/*
  # Add User Roles and Permissions System

  1. Overview
    This migration creates a role-based access control (RBAC) system for the application.
    It allows different permission levels for users, with specific focus on admin-level
    operations like system-wide backups and restores.

  2. New Tables
    - `user_roles`
      - `id` (uuid, primary key) - Unique identifier
      - `user_id` (uuid, references auth.users) - User reference
      - `role` (text) - Role name: 'user', 'poweruser', or 'admin'
      - `granted_by` (uuid, references auth.users) - Who granted this role
      - `granted_at` (timestamptz) - When role was granted
      - `created_at` (timestamptz) - Record creation time
      - `updated_at` (timestamptz) - Record update time

  3. Security
    - Enable RLS on `user_roles` table
    - Add policies:
      - All authenticated users can view their own role
      - Only admins can insert new roles
      - Only admins can update roles
      - Only admins can delete roles

  4. Functions
    - `get_user_role(user_id)` - Returns the role of a user
    - `is_admin(user_id)` - Returns true if user is admin
    - `is_poweruser_or_admin(user_id)` - Returns true if user is poweruser or admin

  5. Constraints
    - Check constraint: role must be 'user', 'poweruser', or 'admin'
    - Unique constraint: one role per user

  6. Default Data
    - Set klhobbs2005@gmail.com as admin (if exists)
    - All existing users without a role get 'user' role by default

  7. Notes
    - New users will need to be assigned a role (default: 'user')
    - This migration is safe and non-destructive
    - Admin role has full system access including database backups
*/

-- Create user_roles table
CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL CHECK (role IN ('user', 'poweruser', 'admin')),
  granted_by uuid REFERENCES auth.users(id),
  granted_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own role
CREATE POLICY "Users can view own role"
  ON user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy: Only admins can view all roles
CREATE POLICY "Admins can view all roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- Policy: Only admins can insert roles
CREATE POLICY "Admins can insert roles"
  ON user_roles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- Policy: Only admins can update roles
CREATE POLICY "Admins can update roles"
  ON user_roles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- Policy: Only admins can delete roles
CREATE POLICY "Admins can delete roles"
  ON user_roles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- Function: Get user role
CREATE OR REPLACE FUNCTION get_user_role(check_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_role text;
BEGIN
  SELECT role INTO user_role
  FROM user_roles
  WHERE user_id = check_user_id;
  
  RETURN COALESCE(user_role, 'user');
END;
$$;

-- Function: Check if user is admin
CREATE OR REPLACE FUNCTION is_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = check_user_id
    AND role = 'admin'
  );
END;
$$;

-- Function: Check if user is poweruser or admin
CREATE OR REPLACE FUNCTION is_poweruser_or_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = check_user_id
    AND role IN ('poweruser', 'admin')
  );
END;
$$;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role);

-- Set admin role for klhobbs2005@gmail.com
DO $$
DECLARE
  admin_user_id uuid;
BEGIN
  -- Find the user ID for klhobbs2005@gmail.com
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = 'klhobbs2005@gmail.com';
  
  -- If user exists, set them as admin
  IF admin_user_id IS NOT NULL THEN
    INSERT INTO user_roles (user_id, role, granted_by)
    VALUES (admin_user_id, 'admin', admin_user_id)
    ON CONFLICT (user_id) DO UPDATE
    SET role = 'admin', updated_at = now();
  END IF;
END $$;

-- Assign default 'user' role to all existing users who don't have a role
INSERT INTO user_roles (user_id, role)
SELECT id, 'user'
FROM auth.users
WHERE id NOT IN (SELECT user_id FROM user_roles)
ON CONFLICT (user_id) DO NOTHING;
