import { useState, useEffect, useCallback } from 'react';
import { supabase, type ExpenseInstance } from '../lib/supabase';

export function useExpenseInstances(expenseId?: string, month?: number, year?: number) {
  const [instances, setInstances] = useState<ExpenseInstance[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchInstances = useCallback(async () => {
    try {
      let query = supabase
        .from('expense_instances')
        .select('*')
        .order('instance_date', { ascending: true });

      if (expenseId) {
        query = query.eq('expense_id', expenseId);
      }

      if (month !== undefined && year !== undefined) {
        const startDate = new Date(year, month, 1).toISOString().split('T')[0];
        const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0];
        query = query.gte('instance_date', startDate).lte('instance_date', endDate);
      }

      const { data, error } = await query;

      if (error) throw error;
      setInstances(data || []);
    } catch (error) {
      console.error('Error fetching expense instances:', error);
      setInstances([]);
    } finally {
      setLoading(false);
    }
  }, [expenseId, month, year]);

  useEffect(() => {
    fetchInstances();
  }, [fetchInstances]);

  const addInstance = async (instance: Omit<ExpenseInstance, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('expense_instances')
        .insert([{ ...instance, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      await fetchInstances();
      return data;
    } catch (error) {
      console.error('Error adding expense instance:', error);
      throw error;
    }
  };

  const updateInstance = async (id: string, updates: Partial<ExpenseInstance>) => {
    try {
      const { error } = await supabase
        .from('expense_instances')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      await fetchInstances();
    } catch (error) {
      console.error('Error updating expense instance:', error);
      throw error;
    }
  };

  const deleteInstance = async (id: string) => {
    try {
      const { error } = await supabase
        .from('expense_instances')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchInstances();
    } catch (error) {
      console.error('Error deleting expense instance:', error);
      throw error;
    }
  };

  const deleteAllInstancesForExpense = async (expenseId: string) => {
    try {
      const { error } = await supabase
        .from('expense_instances')
        .delete()
        .eq('expense_id', expenseId);

      if (error) throw error;
      await fetchInstances();
    } catch (error) {
      console.error('Error deleting expense instances:', error);
      throw error;
    }
  };

  const getInstanceForDate = (date: string): ExpenseInstance | null => {
    return instances.find(instance => instance.instance_date === date) || null;
  };

  return {
    instances,
    loading,
    addInstance,
    updateInstance,
    deleteInstance,
    deleteAllInstancesForExpense,
    getInstanceForDate,
    refetch: fetchInstances,
  };
}
