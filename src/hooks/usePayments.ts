import { useState, useEffect } from 'react';
import { supabase, type Payment } from '../lib/supabase';

export function usePayments(month?: number, year?: number) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchPayments = async () => {
    try {
      let query = supabase
        .from('payments')
        .select('*');

      if (month !== undefined && year !== undefined) {
        query = query.eq('month', month).eq('year', year);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setPayments(data || []);
    } catch (error) {
      console.error('Error fetching payments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  const addPayment = async (payment: Omit<Payment, 'id' | 'user_id' | 'created_at'>) => {
    try {
      const { data, error } = await supabase
        .from('payments')
        .insert([payment])
        .select()
        .single();

      if (error) throw error;
      await fetchPayments();
      return data;
    } catch (error) {
      console.error('Error adding payment:', error);
      throw error;
    }
  };

  const updatePayment = async (id: string, updates: Partial<Payment>) => {
    try {
      const { error } = await supabase
        .from('payments')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      await fetchPayments();
    } catch (error) {
      console.error('Error updating payment:', error);
      throw error;
    }
  };

  const deletePayment = async (id: string) => {
    try {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchPayments();
    } catch (error) {
      console.error('Error deleting payment:', error);
      throw error;
    }
  };

  const getPaymentForExpense = (expenseId: string, month: number, year: number): Payment | null => {
    return payments.find(
      p => p.expense_id === expenseId && p.month === month && p.year === year
    ) || null;
  };

  return {
    payments,
    loading,
    addPayment,
    updatePayment,
    deletePayment,
    getPaymentForExpense,
    refresh: fetchPayments,
  };
}
