import { useState } from 'react';
import { Download, Upload, Database, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export function BackupRestore() {
  const { user } = useAuth();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const exportData = async () => {
    if (!user) return;
    setIsExporting(true);
    setMessage(null);

    try {
      const tables = [
        'income',
        'expenses',
        'payments',
        'savings_goals',
        'transactions',
        'expense_categories',
        'expense_owners',
        'income_instances',
        'expense_instances',
        'profiles'
      ];

      const backup: Record<string, any[]> = {};

      for (const table of tables) {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .eq('user_id', user.id);

        if (error) {
          console.error(`Error fetching ${table}:`, error);
          backup[table] = [];
        } else {
          backup[table] = data || [];
        }
      }

      const backupData = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        userId: user.id,
        userEmail: user.email,
        tables: backup,
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `financial-dashboard-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setMessage({ type: 'success', text: 'Backup exported successfully!' });
    } catch (error) {
      console.error('Error exporting data:', error);
      setMessage({ type: 'error', text: 'Failed to export backup. Please try again.' });
    } finally {
      setIsExporting(false);
    }
  };

  const importData = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    setIsImporting(true);
    setMessage(null);

    try {
      const text = await file.text();
      const backupData = JSON.parse(text);

      if (!backupData.version || !backupData.tables) {
        throw new Error('Invalid backup file format');
      }

      if (backupData.userId !== user.id) {
        const confirm = window.confirm(
          'This backup was created by a different user. Are you sure you want to import it?'
        );
        if (!confirm) {
          setIsImporting(false);
          return;
        }
      }

      let importedCount = 0;
      const errors: string[] = [];

      for (const [tableName, records] of Object.entries(backupData.tables)) {
        if (!Array.isArray(records) || records.length === 0) continue;

        const recordsToInsert = records.map((record: any) => {
          const { id, created_at, updated_at, ...rest } = record;
          return {
            ...rest,
            user_id: user.id,
          };
        });

        const { error } = await supabase
          .from(tableName)
          .upsert(recordsToInsert, {
            onConflict: 'id',
            ignoreDuplicates: false
          });

        if (error) {
          console.error(`Error importing ${tableName}:`, error);
          errors.push(`${tableName}: ${error.message}`);
        } else {
          importedCount += recordsToInsert.length;
        }
      }

      if (errors.length > 0) {
        setMessage({
          type: 'error',
          text: `Imported ${importedCount} records with errors: ${errors.join(', ')}`,
        });
      } else {
        setMessage({
          type: 'success',
          text: `Successfully imported ${importedCount} records! Please refresh the page.`,
        });
      }
    } catch (error) {
      console.error('Error importing data:', error);
      setMessage({
        type: 'error',
        text: 'Failed to import backup. Please check the file format.',
      });
    } finally {
      setIsImporting(false);
      event.target.value = '';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-6 space-y-6">
      <div className="flex items-center gap-3 mb-4">
        <Database className="text-blue-600" size={24} />
        <div>
          <h3 className="text-lg font-bold text-slate-900">Backup & Restore</h3>
          <p className="text-sm text-slate-600">Export and import your financial data</p>
        </div>
      </div>

      <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-4 flex gap-3">
        <AlertTriangle className="text-amber-600 flex-shrink-0" size={20} />
        <div className="text-sm text-amber-800">
          <p className="font-semibold mb-1">Important Information</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Regular backups protect your data from accidental loss</li>
            <li>Download backups before making major changes</li>
            <li>Store backup files in a safe location</li>
            <li>Backups include all your financial data</li>
          </ul>
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-lg border-2 flex items-center gap-3 ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-red-50 border-red-200'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="text-emerald-600 flex-shrink-0" size={20} />
          ) : (
            <AlertTriangle className="text-red-600 flex-shrink-0" size={20} />
          )}
          <p
            className={`text-sm font-medium ${
              message.type === 'success' ? 'text-emerald-800' : 'text-red-800'
            }`}
          >
            {message.text}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={exportData}
          disabled={isExporting}
          className="flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
        >
          <Download size={20} />
          {isExporting ? 'Exporting...' : 'Export Backup'}
        </button>

        <label className="flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-lg font-semibold hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-50 cursor-pointer transition-all shadow-lg hover:shadow-xl">
          <Upload size={20} />
          {isImporting ? 'Importing...' : 'Import Backup'}
          <input
            type="file"
            accept=".json"
            onChange={importData}
            disabled={isImporting}
            className="hidden"
          />
        </label>
      </div>

      <div className="border-t border-slate-200 pt-4 mt-4">
        <h4 className="font-semibold text-slate-900 mb-2 text-sm">Recovery Instructions</h4>
        <ol className="list-decimal list-inside space-y-1 text-sm text-slate-600">
          <li>Click "Export Backup" to download your data regularly</li>
          <li>If data is lost, click "Import Backup" and select your backup file</li>
          <li>Refresh the page after importing to see restored data</li>
          <li>Keep multiple backup versions for safety</li>
        </ol>
      </div>
    </div>
  );
}
