import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface ExpenseCategory {
  id: string;
  user_id?: string;
  name: string;
  type: 'bill' | 'living' | 'needs_wants';
  created_at?: string;
  updated_at?: string;
}

export function useCategories(type?: 'bill' | 'living' | 'needs_wants') {
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCategories = async () => {
    try {
      let query = supabase
        .from('expense_categories')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (type) {
        query = query.eq('type', type);
      }

      const { data, error } = await query;

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [type]);

  const addCategory = async (category: Omit<ExpenseCategory, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data: existing } = await supabase
        .from('expense_categories')
        .select('id')
        .eq('name', category.name.trim())
        .eq('type', category.type)
        .eq('is_active', true)
        .maybeSingle();

      if (existing) {
        throw new Error('A category with this name already exists');
      }

      const { data, error } = await supabase
        .from('expense_categories')
        .insert([{ ...category, name: category.name.trim() }])
        .select()
        .single();

      if (error) throw error;
      await fetchCategories();
      return data;
    } catch (error) {
      console.error('Error adding category:', error);
      throw error;
    }
  };

  const updateCategory = async (id: string, updates: Partial<ExpenseCategory>) => {
    try {
      if (updates.name) {
        const { data: existing } = await supabase
          .from('expense_categories')
          .select('id, type')
          .eq('name', updates.name.trim())
          .eq('is_active', true)
          .neq('id', id)
          .maybeSingle();

        if (existing) {
          throw new Error('A category with this name already exists');
        }
        updates.name = updates.name.trim();
      }

      const { error } = await supabase
        .from('expense_categories')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      await fetchCategories();
    } catch (error) {
      console.error('Error updating category:', error);
      throw error;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      const { error } = await supabase
        .from('expense_categories')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
      await fetchCategories();
    } catch (error) {
      console.error('Error deleting category:', error);
      throw error;
    }
  };

  return {
    categories,
    loading,
    addCategory,
    updateCategory,
    deleteCategory,
    refetch: fetchCategories,
  };
}
