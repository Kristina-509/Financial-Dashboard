import { useState, useEffect, useCallback } from 'react';
import { supabase, type IncomeInstance } from '../lib/supabase';

export function useIncomeInstances(incomeId?: string, month?: number, year?: number) {
  const [instances, setInstances] = useState<IncomeInstance[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchInstances = useCallback(async () => {
    try {
      let query = supabase
        .from('income_instances')
        .select('*')
        .order('instance_date', { ascending: true });

      if (incomeId) {
        query = query.eq('income_id', incomeId);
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
      console.error('Error fetching income instances:', error);
      setInstances([]);
    } finally {
      setLoading(false);
    }
  }, [incomeId, month, year]);

  useEffect(() => {
    fetchInstances();
  }, [fetchInstances]);

  const addInstance = async (instance: Omit<IncomeInstance, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('income_instances')
        .insert([{ ...instance, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      await fetchInstances();
      return data;
    } catch (error) {
      console.error('Error adding income instance:', error);
      throw error;
    }
  };

  const updateInstance = async (id: string, updates: Partial<IncomeInstance>) => {
    try {
      const { error } = await supabase
        .from('income_instances')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      await fetchInstances();
    } catch (error) {
      console.error('Error updating income instance:', error);
      throw error;
    }
  };

  const deleteInstance = async (id: string) => {
    try {
      const { error } = await supabase
        .from('income_instances')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchInstances();
    } catch (error) {
      console.error('Error deleting income instance:', error);
      throw error;
    }
  };

  const deleteAllInstancesForIncome = async (incomeId: string) => {
    try {
      const { error } = await supabase
        .from('income_instances')
        .delete()
        .eq('income_id', incomeId);

      if (error) throw error;
      await fetchInstances();
    } catch (error) {
      console.error('Error deleting income instances:', error);
      throw error;
    }
  };

  const getInstanceForDate = (date: string): IncomeInstance | null => {
    return instances.find(instance => instance.instance_date === date) || null;
  };

  return {
    instances,
    loading,
    addInstance,
    updateInstance,
    deleteInstance,
    deleteAllInstancesForIncome,
    getInstanceForDate,
    refetch: fetchInstances,
  };
}
