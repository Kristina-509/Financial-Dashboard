# Database Migration Safety Guide

## Critical Rules to Prevent Data Loss

### ❌ NEVER DO THESE (Destructive Operations)

1. **NEVER use DROP TABLE** - This deletes all data permanently
   ```sql
   -- ❌ DANGEROUS - DO NOT USE
   DROP TABLE expenses;
   DROP TABLE IF EXISTS expenses CASCADE;
   ```

2. **NEVER use DROP COLUMN without backing up data first**
   ```sql
   -- ❌ DANGEROUS - Loses all data in that column
   ALTER TABLE expenses DROP COLUMN amount;
   ```

3. **NEVER use TRUNCATE** - Removes all rows from a table
   ```sql
   -- ❌ DANGEROUS - Deletes all data
   TRUNCATE TABLE payments;
   ```

4. **NEVER use DELETE without WHERE clause**
   ```sql
   -- ❌ DANGEROUS - Deletes everything
   DELETE FROM expenses;
   ```

### ✅ ALWAYS DO THESE (Safe Operations)

1. **Use IF NOT EXISTS for new tables/columns**
   ```sql
   -- ✅ SAFE - Only creates if doesn't exist
   CREATE TABLE IF NOT EXISTS my_table (...);

   -- ✅ SAFE - Only adds column if doesn't exist
   DO $$
   BEGIN
     IF NOT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_name = 'expenses' AND column_name = 'new_field'
     ) THEN
       ALTER TABLE expenses ADD COLUMN new_field text;
     END IF;
   END $$;
   ```

2. **Use ALTER TABLE ADD COLUMN (safe - never removes data)**
   ```sql
   -- ✅ SAFE - Adds new column, existing data is preserved
   ALTER TABLE expenses ADD COLUMN IF NOT EXISTS category text DEFAULT 'General';
   ```

3. **Use UPDATE to modify data (with WHERE clause)**
   ```sql
   -- ✅ SAFE - Updates specific records
   UPDATE expenses SET category = 'Utilities' WHERE description LIKE '%Electric%';
   ```

4. **Create backups before complex changes**
   ```sql
   -- ✅ SAFE - Create backup before major changes
   CREATE TABLE backups.expenses_backup_20251025 AS SELECT * FROM expenses;

   -- Then perform your migration
   ALTER TABLE expenses ...;
   ```

### Safe Column Renaming Pattern

When renaming columns, use this pattern to preserve data:

```sql
-- Step 1: Add new column
ALTER TABLE expenses ADD COLUMN new_name text;

-- Step 2: Copy data
UPDATE expenses SET new_name = old_name;

-- Step 3: Keep old column (don't drop it immediately)
-- Only drop after verifying everything works in production
-- ALTER TABLE expenses DROP COLUMN old_name;  -- Do this later, manually
```

### Safe Table Renaming Pattern

```sql
-- ✅ SAFE - Rename preserves all data
ALTER TABLE old_table_name RENAME TO new_table_name;
```

## Backup Strategy

### Automatic Supabase Backups
- Supabase automatically creates daily backups
- Available in project dashboard under Settings > Database
- Can restore to any point in the last 7 days (Pro plan) or 30 days (Team/Enterprise)

### Manual Backup Before Risky Changes
```sql
-- Create a timestamped backup
CREATE TABLE backups.table_name_backup_YYYYMMDD AS
SELECT * FROM table_name;
```

### Export Data via Dashboard
1. Go to Supabase Dashboard
2. Navigate to Table Editor
3. Select table
4. Click "Export" to download CSV

## Migration Checklist

Before running any migration:

- [ ] Review the SQL for DROP, TRUNCATE, or DELETE statements
- [ ] Ensure all CREATE statements use IF NOT EXISTS
- [ ] Verify column additions use conditional checks
- [ ] Test migration on development database first
- [ ] Create manual backup for complex changes
- [ ] Document what the migration does in comments
- [ ] Have rollback plan ready

## Rollback Procedures

If something goes wrong:

1. **Restore from Supabase Backup**
   - Go to Dashboard > Settings > Database > Backups
   - Select restore point before the migration
   - Restore entire database

2. **Restore from Manual Backup**
   ```sql
   -- Copy data back from backup table
   INSERT INTO expenses SELECT * FROM backups.expenses_backup_20251025;
   ```

## Contact for Help

If you're unsure about a migration:
1. Test it on a development database first
2. Create a backup before running
3. Run during low-usage hours
4. Have rollback plan ready
