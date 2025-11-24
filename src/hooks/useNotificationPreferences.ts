import { useState, useEffect } from 'react';
import { supabase, type NotificationPreferences } from '../lib/supabase';

export function useNotificationPreferences() {
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPreferences = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setPreferences(null);
        return;
      }

      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        const defaultPreferences = {
          user_id: user.id,
          enabled: true,
          browser_enabled: true,
          overdue_enabled: true,
          due_soon_enabled: true,
          due_soon_days: 7,
          daily_digest_enabled: false,
          daily_digest_time: '09:00',
        };

        const { data: newData, error: insertError } = await supabase
          .from('notification_preferences')
          .insert([defaultPreferences])
          .select()
          .single();

        if (insertError) throw insertError;
        setPreferences(newData);
      } else {
        setPreferences(data);
      }
    } catch (error) {
      console.error('Error fetching notification preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPreferences();
  }, []);

  const updatePreferences = async (updates: Partial<NotificationPreferences>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('notification_preferences')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;
      setPreferences(data);
      return data;
    } catch (error) {
      console.error('Error updating notification preferences:', error);
      throw error;
    }
  };

  return {
    preferences,
    loading,
    updatePreferences,
    refresh: fetchPreferences,
  };
}
