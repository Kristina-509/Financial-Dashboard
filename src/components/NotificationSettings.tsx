import { useState } from 'react';
import { Bell, BellOff, AlertCircle, Clock, Calendar } from 'lucide-react';
import { useNotificationPreferences } from '../hooks/useNotificationPreferences';

export function NotificationSettings() {
  const { preferences, updatePreferences } = useNotificationPreferences();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleToggle = async (field: string, value: boolean) => {
    try {
      setSaving(true);
      await updatePreferences({ [field]: value });
      setMessage({ type: 'success', text: 'Settings saved successfully' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save settings' });
      setTimeout(() => setMessage(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleNumberChange = async (field: string, value: number) => {
    try {
      setSaving(true);
      await updatePreferences({ [field]: value });
      setMessage({ type: 'success', text: 'Settings saved successfully' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save settings' });
      setTimeout(() => setMessage(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleTimeChange = async (value: string) => {
    try {
      setSaving(true);
      await updatePreferences({ daily_digest_time: value });
      setMessage({ type: 'success', text: 'Settings saved successfully' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save settings' });
      setTimeout(() => setMessage(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setMessage({ type: 'success', text: 'Browser notifications enabled' });
        setTimeout(() => setMessage(null), 3000);
      } else if (permission === 'denied') {
        setMessage({ type: 'error', text: 'Browser notifications blocked. Please enable in browser settings.' });
        setTimeout(() => setMessage(null), 5000);
      }
    }
  };

  if (!preferences) {
    return (
      <div className="bg-white rounded-xl shadow-lg border-2 border-slate-200 p-6">
        <div className="text-center py-8 text-slate-500">Loading notification settings...</div>
      </div>
    );
  }

  const browserPermission = typeof Notification !== 'undefined' ? Notification.permission : 'default';

  return (
    <div className="space-y-6">
      {message && (
        <div className={`p-4 rounded-lg ${
          message.type === 'success' ? 'bg-green-50 text-green-800 border-2 border-green-200' : 'bg-red-50 text-red-800 border-2 border-red-200'
        }`}>
          {message.text}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg border-2 border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <Bell className="text-blue-600" size={24} />
          <h3 className="text-xl font-bold text-slate-900">Notification Settings</h3>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border-2 border-slate-200">
            <div className="flex items-center gap-3">
              {preferences.enabled ? (
                <Bell className="text-blue-600" size={20} />
              ) : (
                <BellOff className="text-slate-400" size={20} />
              )}
              <div>
                <p className="font-semibold text-slate-900">Master Notifications</p>
                <p className="text-sm text-slate-600">Enable or disable all notifications</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.enabled}
                onChange={(e) => handleToggle('enabled', e.target.checked)}
                disabled={saving}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {preferences.enabled && (
            <>
              <div className="pl-4 space-y-4 border-l-4 border-blue-200">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border-2 border-slate-200">
                  <div className="flex items-center gap-3">
                    <Bell className="text-blue-600" size={20} />
                    <div>
                      <p className="font-semibold text-slate-900">Browser Notifications</p>
                      <p className="text-sm text-slate-600">
                        Receive notifications in your browser
                        {browserPermission !== 'granted' && (
                          <button
                            onClick={requestNotificationPermission}
                            className="ml-2 text-blue-600 hover:text-blue-700 underline"
                          >
                            Enable browser permission
                          </button>
                        )}
                      </p>
                      {browserPermission === 'denied' && (
                        <p className="text-xs text-red-600 mt-1">
                          Browser notifications are blocked. Please enable in browser settings.
                        </p>
                      )}
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.browser_enabled}
                      onChange={(e) => handleToggle('browser_enabled', e.target.checked)}
                      disabled={saving || browserPermission === 'denied'}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 peer-disabled:opacity-50"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border-2 border-slate-200">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="text-red-600" size={20} />
                    <div>
                      <p className="font-semibold text-slate-900">Overdue Bills</p>
                      <p className="text-sm text-slate-600">Alert me about overdue payments</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.overdue_enabled}
                      onChange={(e) => handleToggle('overdue_enabled', e.target.checked)}
                      disabled={saving}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="p-4 bg-slate-50 rounded-lg border-2 border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Clock className="text-orange-600" size={20} />
                      <div>
                        <p className="font-semibold text-slate-900">Bills Due Soon</p>
                        <p className="text-sm text-slate-600">Alert me about upcoming payments</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={preferences.due_soon_enabled}
                        onChange={(e) => handleToggle('due_soon_enabled', e.target.checked)}
                        disabled={saving}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                  {preferences.due_soon_enabled && (
                    <div className="ml-8 mt-3">
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Notify me how many days in advance?
                      </label>
                      <select
                        value={preferences.due_soon_days}
                        onChange={(e) => handleNumberChange('due_soon_days', Number(e.target.value))}
                        disabled={saving}
                        className="px-3 py-2 border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-900 disabled:opacity-50"
                      >
                        <option value={1}>1 day</option>
                        <option value={2}>2 days</option>
                        <option value={3}>3 days</option>
                        <option value={5}>5 days</option>
                        <option value={7}>7 days</option>
                        <option value={14}>14 days</option>
                        <option value={30}>30 days</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-slate-50 rounded-lg border-2 border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Calendar className="text-green-600" size={20} />
                      <div>
                        <p className="font-semibold text-slate-900">Daily Digest</p>
                        <p className="text-sm text-slate-600">Daily summary of upcoming bills</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={preferences.daily_digest_enabled}
                        onChange={(e) => handleToggle('daily_digest_enabled', e.target.checked)}
                        disabled={saving}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                  {preferences.daily_digest_enabled && (
                    <div className="ml-8 mt-3">
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Preferred time for daily digest
                      </label>
                      <input
                        type="time"
                        value={preferences.daily_digest_time}
                        onChange={(e) => handleTimeChange(e.target.value)}
                        disabled={saving}
                        className="px-3 py-2 border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-900 disabled:opacity-50"
                      />
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mt-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-2">About Notifications</h4>
          <ul className="space-y-1 text-sm text-blue-800">
            <li>• Notifications help you stay on top of your bills and payments</li>
            <li>• Browser notifications work even when the app is closed</li>
            <li>• You can customize which notifications you receive</li>
            <li>• All notification data is stored securely and never shared</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
