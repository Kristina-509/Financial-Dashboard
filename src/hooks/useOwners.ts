import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface ExpenseOwner {
  id: string;
  user_id?: string;
  name: string;
  type: 'bill' | 'living' | 'needs_wants';
  created_at?: string;
  updated_at?: string;
}

export function useOwners(type?: 'bill' | 'living' | 'needs_wants') {
  const [owners, setOwners] = useState<ExpenseOwner[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchOwners = async () => {
    try {
      let query = supabase
        .from('expense_owners')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (type) {
        query = query.eq('type', type);
      }

      const { data, error } = await query;

      if (error) throw error;
      setOwners(data || []);
    } catch (error) {
      console.error('Error fetching owners:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOwners();
  }, [type]);

  const addOwner = async (owner: Omit<ExpenseOwner, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data: existing } = await supabase
        .from('expense_owners')
        .select('id')
        .eq('name', owner.name.trim())
        .eq('type', owner.type)
        .eq('is_active', true)
        .maybeSingle();

      if (existing) {
        throw new Error('An owner with this name already exists');
      }

      const { data, error } = await supabase
        .from('expense_owners')
        .insert([{ ...owner, name: owner.name.trim() }])
        .select()
        .single();

      if (error) throw error;
      await fetchOwners();
      return data;
    } catch (error) {
      console.error('Error adding owner:', error);
      throw error;
    }
  };

  const updateOwner = async (id: string, updates: Partial<ExpenseOwner>) => {
    try {
      if (updates.name) {
        const { data: existing } = await supabase
          .from('expense_owners')
          .select('id, type')
          .eq('name', updates.name.trim())
          .eq('is_active', true)
          .neq('id', id)
          .maybeSingle();

        if (existing) {
          throw new Error('An owner with this name already exists');
        }
        updates.name = updates.name.trim();
      }

      const { error } = await supabase
        .from('expense_owners')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      await fetchOwners();
    } catch (error) {
      console.error('Error updating owner:', error);
      throw error;
    }
  };

  const deleteOwner = async (id: string) => {
    try {
      const { error } = await supabase
        .from('expense_owners')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
      await fetchOwners();
    } catch (error) {
      console.error('Error deleting owner:', error);
      throw error;
    }
  };

  return {
    owners,
    loading,
    addOwner,
    updateOwner,
    deleteOwner,
    refetch: fetchOwners,
  };
}
