import { useState } from 'react';
import { Database, Download, Upload, AlertCircle, CheckCircle, Clock, Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export function AdminBackup() {
  const { isAdmin, user } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(null);

  if (!isAdmin) {
    return (
      <div className="bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-300 rounded-xl p-8 text-center">
        <Shield className="mx-auto mb-4 text-red-500" size={48} />
        <h3 className="text-xl font-bold text-slate-900 mb-2">Admin Access Required</h3>
        <p className="text-slate-700">
          You need administrator privileges to access system-wide backup and restore features.
        </p>
      </div>
    );
  }

  const handleExport = async () => {
    setExporting(true);
    setMessage(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const response = await fetch(`${supabaseUrl}/functions/v1/admin-backup?action=export`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to export data');
      }

      const backupData = await response.json();

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `database-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const now = new Date().toLocaleString();
      setLastBackupTime(now);
      setMessage({
        type: 'success',
        text: `Database backup exported successfully! Downloaded ${Object.keys(backupData.tables || {}).length} tables.`
      });
    } catch (error: any) {
      console.error('Export error:', error);
      setMessage({
        type: 'error',
        text: error.message || 'Failed to export database backup'
      });
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setMessage(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const fileContent = await file.text();
      const backupData = JSON.parse(fileContent);

      if (!backupData.version || !backupData.tables) {
        throw new Error('Invalid backup file format');
      }

      const confirmed = window.confirm(
        'WARNING: This will replace existing data with the backup data. This action cannot be undone. Are you sure you want to continue?'
      );

      if (!confirmed) {
        setImporting(false);
        return;
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const response = await fetch(`${supabaseUrl}/functions/v1/admin-backup?action=import`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(backupData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to import data');
      }

      const result = await response.json();

      if (result.success) {
        const importedCount = Object.values(result.imported).reduce((sum: number, count) => sum + (count as number), 0);
        setMessage({
          type: 'success',
          text: `Database restored successfully! Imported ${importedCount} records across ${Object.keys(result.imported).length} tables.`
        });
      } else {
        const errors = Object.entries(result.errors).map(([table, error]) => `${table}: ${error}`).join(', ');
        setMessage({
          type: 'error',
          text: `Import completed with errors: ${errors}`
        });
      }
    } catch (error: any) {
      console.error('Import error:', error);
      setMessage({
        type: 'error',
        text: error.message || 'Failed to import database backup'
      });
    } finally {
      setImporting(false);
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-300 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Database className="text-blue-600" size={32} />
          <div>
            <h3 className="text-xl font-bold text-slate-900">System-Wide Database Backup</h3>
            <p className="text-sm text-slate-600">Administrator access only</p>
          </div>
        </div>

        <div className="bg-white border-2 border-blue-200 rounded-lg p-4 mb-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-amber-500 flex-shrink-0 mt-1" size={20} />
            <div className="flex-1">
              <h4 className="font-semibold text-slate-900 mb-2">Important Notes:</h4>
              <ul className="text-sm text-slate-700 space-y-1 list-disc list-inside">
                <li>System backup exports ALL user data from the entire database</li>
                <li>Restore operations will overwrite existing data</li>
                <li>Always verify backup files before restoring</li>
                <li>Keep backup files secure as they contain sensitive data</li>
                <li>For scheduled daily backups, see documentation below</li>
              </ul>
            </div>
          </div>
        </div>

        {message && (
          <div className={`p-4 rounded-lg mb-4 flex items-start gap-3 border-2 ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : message.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-300'
              : 'bg-blue-50 text-blue-800 border-blue-300'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle size={20} className="flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
            )}
            <p className="text-sm font-medium flex-1">{message.text}</p>
          </div>
        )}

        {lastBackupTime && (
          <div className="bg-white border-2 border-slate-200 rounded-lg p-4 mb-4 flex items-center gap-3">
            <Clock className="text-slate-500" size={20} />
            <p className="text-sm text-slate-700">
              Last backup: <span className="font-semibold">{lastBackupTime}</span>
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download size={20} className="text-white" />
            {exporting ? 'Exporting Database...' : 'Export Database Backup'}
          </button>

          <label className="flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700 transition-all shadow-lg hover:shadow-xl font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
            <Upload size={20} className="text-white" />
            {importing ? 'Restoring Database...' : 'Restore Database Backup'}
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              disabled={importing}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-300 rounded-xl p-6">
        <h4 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Clock className="text-slate-600" size={24} />
          Scheduled Daily Backups
        </h4>

        <div className="space-y-4">
          <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-4">
            <p className="text-sm text-slate-700 mb-3">
              <strong>Note:</strong> Supabase Edge Functions don't support built-in cron scheduling.
              To enable automated daily backups at 12:00 AM EST, you have two options:
            </p>
          </div>

          <div className="space-y-3">
            <div className="border-2 border-slate-200 rounded-lg p-4">
              <h5 className="font-semibold text-slate-900 mb-2">Option 1: External Cron Service</h5>
              <p className="text-sm text-slate-600 mb-2">
                Use a service like GitHub Actions, Render Cron, or EasyCron to call the backup endpoint daily.
              </p>
              <div className="bg-slate-50 border border-slate-300 rounded p-3 font-mono text-xs overflow-x-auto">
                <div className="text-slate-700">
                  Endpoint: {import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-backup?action=export
                  <br />
                  Method: GET
                  <br />
                  Headers: Authorization: Bearer [YOUR_TOKEN]
                </div>
              </div>
            </div>

            <div className="border-2 border-slate-200 rounded-lg p-4">
              <h5 className="font-semibold text-slate-900 mb-2">Option 2: Supabase pg_cron Extension</h5>
              <p className="text-sm text-slate-600 mb-2">
                Create a PostgreSQL function using pg_cron that runs daily. This requires direct database access.
              </p>
              <p className="text-xs text-slate-500">
                Contact your database administrator for assistance with pg_cron setup.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border-2 border-slate-300 rounded-xl p-6">
        <h4 className="text-lg font-bold text-slate-900 mb-3">Current Admin</h4>
        <div className="flex items-center gap-3 text-sm">
          <Shield className="text-blue-600" size={20} />
          <span className="text-slate-700">
            Logged in as: <span className="font-semibold">{user?.email}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
