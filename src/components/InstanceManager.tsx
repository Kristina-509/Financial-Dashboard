import { useState, useEffect, useRef } from 'react';
import { X, Edit2, Save, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import type { IncomeInstance, ExpenseInstance } from '../lib/supabase';

interface InstanceManagerProps {
  instances: (IncomeInstance | ExpenseInstance)[];
  type: 'income' | 'expense';
  title: string;
  month: number;
  year: number;
  onClose: () => void;
  onUpdate: (id: string, amount: number, notes: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onMonthChange?: (month: number, year: number) => void;
}

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function InstanceManager({
  instances,
  type,
  title,
  month,
  year,
  onClose,
  onUpdate,
  onDelete,
  onMonthChange
}: InstanceManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [sortedInstances, setSortedInstances] = useState<(IncomeInstance | ExpenseInstance)[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const editingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sorted = [...instances].sort((a, b) =>
      // Compare date strings directly to avoid timezone issues
      a.instance_date.localeCompare(b.instance_date)
    );
    setSortedInstances(sorted);
  }, [instances]);

  const startEdit = (instance: IncomeInstance | ExpenseInstance) => {
    setEditingId(instance.id);
    setEditAmount(instance.amount.toString());
    setEditNotes(instance.notes || '');
    setTimeout(() => {
      editingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditAmount('');
    setEditNotes('');
  };

  const saveEdit = async (id: string) => {
    try {
      await onUpdate(id, parseFloat(editAmount), editNotes);
      cancelEdit();
    } catch (error: any) {
      console.error('Error updating instance:', error);
      alert(`Error updating instance: ${error?.message || 'Please try again'}`);
    }
  };

  const handleDeleteClick = (id: string) => {
    setDeleteConfirmId(id);
  };

  const confirmDelete = async () => {
    if (!deleteConfirmId || !onDelete) return;
    try {
      await onDelete(deleteConfirmId);
      setDeleteConfirmId(null);
    } catch (error: any) {
      console.error('Error deleting instance:', error);
      alert(`Error deleting instance: ${error?.message || 'Please try again'}`);
      setDeleteConfirmId(null);
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmId(null);
  };

  const totalAmount = sortedInstances.reduce((sum, inst) => sum + Number(inst.amount), 0);
  const customizedCount = sortedInstances.filter(inst => !inst.is_generated).length;

  const handlePreviousMonth = () => {
    if (onMonthChange) {
      const newMonth = month === 0 ? 11 : month - 1;
      const newYear = month === 0 ? year - 1 : year;
      onMonthChange(newMonth, newYear);
    }
  };

  const handleNextMonth = () => {
    if (onMonthChange) {
      const newMonth = month === 11 ? 0 : month + 1;
      const newYear = month === 11 ? year + 1 : year;
      onMonthChange(newMonth, newYear);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center p-6 border-b">
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
            <div className="flex items-center gap-3 mt-2">
              {onMonthChange && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePreviousMonth}
                    className="p-1 hover:bg-slate-100 rounded transition-colors"
                    title="Previous Month"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <span className="text-sm font-medium text-slate-600 min-w-[120px] text-center">
                    {months[month]} {year}
                  </span>
                  <button
                    onClick={handleNextMonth}
                    className="p-1 hover:bg-slate-100 rounded transition-colors"
                    title="Next Month"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
              <p className="text-sm text-slate-600">
                {sortedInstances.length} instance(s)
                {customizedCount > 0 && ` (${customizedCount} customized)`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-slate-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {sortedInstances.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              No instances found for this period.
            </div>
          ) : (
            <div className="space-y-3">
              {sortedInstances.map((instance) => {
                const isEditing = editingId === instance.id;
                // Parse date correctly to avoid timezone issues
                const [year, month, day] = instance.instance_date.split('-').map(Number);
                const instanceDate = new Date(year, month - 1, day);
                const dateStr = instanceDate.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric'
                });

                return (
                  <div
                    key={instance.id}
                    className={`border rounded-lg p-4 ${
                      instance.is_generated
                        ? 'bg-slate-50 border-slate-200'
                        : 'bg-blue-50 border-blue-300'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-semibold text-slate-900">{dateStr}</span>
                          {!instance.is_generated && (
                            <span className="text-xs bg-blue-600 text-slate-900 px-2 py-0.5 rounded">
                              Customized
                            </span>
                          )}
                          {type === 'expense' && 'paid' in instance && instance.paid === 1 && (
                            <span className="text-xs bg-green-600 text-slate-900 px-2 py-0.5 rounded">
                              Paid
                            </span>
                          )}
                        </div>

                        {isEditing ? (
                          <div ref={editingRef} className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-slate-600 mb-1">
                                Amount
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                value={editAmount}
                                onChange={(e) => setEditAmount(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                autoFocus
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-600 mb-1">
                                Notes
                              </label>
                              <textarea
                                value={editNotes}
                                onChange={(e) => setEditNotes(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none overflow-y-auto"
                                rows={2}
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => saveEdit(instance.id)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-slate-900 rounded hover:bg-blue-700 text-sm"
                              >
                                <Save size={14} />
                                Save
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="px-3 py-1.5 bg-gray-200 text-slate-600 rounded hover:bg-gray-300 text-sm"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-lg font-bold text-slate-900">
                              {formatCurrency(instance.amount)}
                            </p>
                            {instance.notes && (
                              <p className="text-sm text-slate-600 mt-1">{instance.notes}</p>
                            )}
                            {type === 'expense' && 'date_paid' in instance && instance.date_paid && (
                              <p className="text-xs text-slate-500 mt-1">
                                Paid: {instance.date_paid}
                                {instance.amount_paid && ` (${formatCurrency(instance.amount_paid)})`}
                              </p>
                            )}
                          </>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => startEdit(instance)}
                            className="text-blue-600 hover:text-blue-700 p-2"
                            title="Edit instance"
                          >
                            <Edit2 size={18} />
                          </button>
                          {onDelete && (
                            <button
                              onClick={() => handleDeleteClick(instance.id)}
                              className="text-red-600 hover:text-red-700 p-2"
                              title="Delete instance"
                            >
                              <X size={18} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t p-6 bg-slate-50">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-slate-600">Total for {months[month]}</p>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalAmount)}</p>
            </div>
            <button
              onClick={onClose}
              className="px-6 py-2 bg-blue-600 text-slate-900 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Delete this instance?</h3>
            <p className="text-slate-600 mb-6">
              This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={cancelDelete}
                className="px-4 py-2 bg-gray-200 text-slate-600 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 text-slate-900 rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
