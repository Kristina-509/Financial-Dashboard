import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface UnifiedCategory {
  id: string;
  user_id?: string;
  name: string;
  category_type: 'expense' | 'income';
  expense_type?: 'bill' | 'living' | 'needs_wants' | null;
  income_type?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export function useUnifiedCategories(categoryType?: 'expense' | 'income') {
  const [categories, setCategories] = useState<UnifiedCategory[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCategories = async () => {
    try {
      let query = supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (categoryType) {
        query = query.eq('category_type', categoryType);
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
  }, [categoryType]);

  const addCategory = async (category: Omit<UnifiedCategory, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_active'>) => {
    try {
      const { data: existing } = await supabase
        .from('categories')
        .select('id')
        .eq('name', category.name.trim())
        .eq('category_type', category.category_type)
        .eq('is_active', true)
        .maybeSingle();

      if (existing) {
        throw new Error('A category with this name already exists');
      }

      const { data, error } = await supabase
        .from('categories')
        .insert([{
          ...category,
          name: category.name.trim(),
          expense_type: category.category_type === 'expense' ? category.expense_type : null,
          income_type: category.category_type === 'income' ? category.income_type : null
        }])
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

  const updateCategory = async (id: string, updates: Partial<UnifiedCategory>) => {
    try {
      if (updates.name) {
        const { data: existing } = await supabase
          .from('categories')
          .select('id, category_type')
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
        .from('categories')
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
        .from('categories')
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
