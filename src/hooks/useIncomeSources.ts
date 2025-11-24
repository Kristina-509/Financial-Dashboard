import { useState, useEffect } from 'react';
import { supabase, type Income } from '../lib/supabase';

export function useIncomeSources() {
  const [incomeSources, setIncomeSources] = useState<Income[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchIncomeSources = async () => {
    try {
      const { data, error } = await supabase
        .from('income')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setIncomeSources(data || []);
    } catch (error) {
      console.error('Error fetching income sources:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncomeSources();
  }, []);

  const addIncomeSource = async (incomeSource: Omit<Income, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error } = await supabase
        .from('income')
        .insert([incomeSource])
        .select()
        .single();

      if (error) throw error;
      await fetchIncomeSources();
      return data;
    } catch (error) {
      console.error('Error adding income source:', error);
      throw error;
    }
  };

  const updateIncomeSource = async (id: string, updates: Partial<Income>) => {
    try {
      const { error } = await supabase
        .from('income')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      await fetchIncomeSources();
    } catch (error) {
      console.error('Error updating income source:', error);
      throw error;
    }
  };

  const deleteIncomeSource = async (id: string) => {
    try {
      const { error } = await supabase
        .from('income')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
      await fetchIncomeSources();
    } catch (error) {
      console.error('Error deleting income source:', error);
      throw error;
    }
  };

  return {
    incomeSources,
    loading,
    addIncomeSource,
    updateIncomeSource,
    deleteIncomeSource,
    refresh: fetchIncomeSources,
  };
}
