import { useState, useMemo, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, CheckCircle, Circle, ArrowRight, Calendar, Eye, Receipt } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { useCategories } from '../hooks/useCategories';
import { useOwners } from '../hooks/useOwners';
import { useExpenseInstances } from '../hooks/useExpenseInstances';
import { formatCurrency } from '../lib/utils';
import { generateExpenseInstances } from '../lib/instanceUtils';
import { InstanceManager } from './InstanceManager';
import { PageHeader } from './PageHeader';
import type { Expense } from '../lib/supabase';

interface ExpensesManagerProps {
  type: 'bill' | 'living' | 'needs_wants';
}

export function ExpensesManager({ type }: ExpensesManagerProps) {
  const { expenses: allExpenses, loading, addExpense, updateExpense, deleteExpense } = useExpenses();
  const { categories: dbCategories, loading: categoriesLoading } = useCategories(type);
  const { owners, loading: ownersLoading } = useOwners(type);

  const expenses = useMemo(() => {
    return allExpenses.filter(e => (e as any).expense_type === type);
  }, [allExpenses, type]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('none');
  const [showInstanceModal, setShowInstanceModal] = useState(false);
  const [selectedExpenseForInstances, setSelectedExpenseForInstances] = useState<Expense | null>(null);
  const [instanceMonth, setInstanceMonth] = useState(new Date().getMonth());
  const [instanceYear, setInstanceYear] = useState(new Date().getFullYear());
  const { addInstance, instances, updateInstance, deleteInstance, refetch } = useExpenseInstances(selectedExpenseForInstances?.id, instanceMonth, instanceYear);
  const [showInstanceViewer, setShowInstanceViewer] = useState(false);
  const [viewingExpense, setViewingExpense] = useState<Expense | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState({ created: 0, existed: 0 });
  const [allInstances, setAllInstances] = useState<Record<string, number>>({});
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [displayMonth, setDisplayMonth] = useState(new Date().getMonth());
  const [displayYear, setDisplayYear] = useState(new Date().getFullYear());
  const currentDate = new Date();
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const years = Array.from({ length: 10 }, (_, i) => currentDate.getFullYear() - 2 + i);
  const [formData, setFormData] = useState({
    category: 'General',
    description: '',
    amount: '',
    frequency: 'Monthly',
    recurrence_type: 'monthly',
    due_date: '',
    paid: 0,
    date_paid: '',
    notes: '',
    variable: 0,
    auto_pay: 0,
    owner: '',
    date_added: new Date().toISOString().split('T')[0],
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateExpense(editingId, {
          ...formData,
          amount: parseFloat(formData.amount),
          expense_type: type,
        } as any);
      } else {
        await addExpense({
          ...formData,
          amount: parseFloat(formData.amount),
          expense_type: type,
        } as any);
      }
      resetForm();
    } catch (error) {
      console.error('Error saving expense:', error);
    }
  };

  const handleEdit = (expense: Expense) => {
    setEditingId(expense.id);
    setFormData({
      category: expense.category || 'General',
      description: expense.description || '',
      amount: expense.amount?.toString() || '',
      frequency: expense.frequency || 'Monthly',
      recurrence_type: expense.recurrence_type || 'monthly',
      due_date: expense.due_date || '',
      paid: expense.paid || 0,
      date_paid: expense.date_paid || '',
      notes: expense.notes || '',
      variable: expense.variable || 0,
      auto_pay: expense.auto_pay || 0,
      owner: expense.owner || '',
      date_added: expense.date_added || new Date().toISOString().split('T')[0],
      start_date: expense.start_date || new Date().toISOString().split('T')[0],
      end_date: expense.end_date || '',
    });
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this expense?')) {
      await deleteExpense(id);
    }
  };

  const togglePaid = async (expense: Expense) => {
    const newPaidStatus = expense.paid === 1 ? 0 : 1;
    await updateExpense(expense.id, {
      paid: newPaidStatus,
      date_paid: newPaidStatus === 1 ? new Date().toISOString().split('T')[0] : null,
    });
  };

  const handleGenerateInstances = (expense: Expense) => {
    setSelectedExpenseForInstances(expense);
    setShowInstanceModal(true);
  };

  const handleCreateInstances = async () => {
    if (!selectedExpenseForInstances) return;

    try {
      const instancesToCreate = generateExpenseInstances(
        selectedExpenseForInstances,
        instanceMonth,
        instanceYear
      );

      if (instancesToCreate.length === 0) {
        alert('No instances to create for this period. Check the expense dates and frequency.');
        return;
      }

      let successCount = 0;
      let errorCount = 0;

      for (const instance of instancesToCreate) {
        try {
          await addInstance(instance);
          successCount++;
        } catch (err: any) {
          errorCount++;
          console.error('Error creating instance:', err);
        }
      }

      setShowInstanceModal(false);
      setSuccessMessage({ created: successCount, existed: errorCount });
      setShowSuccessModal(true);
      await refetchAllInstances();
    } catch (error: any) {
      console.error('Error creating instances:', error);
      alert(`Error creating instances: ${error?.message || 'Unknown error'}`);
    }
  };

  const handleViewInstances = (expense: Expense) => {
    setViewingExpense(expense);
    setSelectedExpenseForInstances(expense);
    setInstanceMonth(displayMonth);
    setInstanceYear(displayYear);
    setShowInstanceViewer(true);
  };

  const handleUpdateInstance = async (id: string, amount: number, notes: string) => {
    await updateInstance(id, { amount, notes, is_generated: false });
    await refetchAllInstances();
  };

  const handleDeleteInstance = async (id: string) => {
    await deleteInstance(id);
    await refetchAllInstances();
  };

  const handleInstanceMonthChange = (newMonth: number, newYear: number) => {
    setInstanceMonth(newMonth);
    setInstanceYear(newYear);
    refetchAllInstances();
  };

  const handleMoveExpense = async (expense: Expense, targetType: 'bill' | 'living' | 'needs_wants') => {
    if (confirm(`Move "${expense.description}" to ${targetType === 'bill' ? 'Bills' : targetType === 'living' ? 'Living Expenses' : 'Needs/Wants'}?`)) {
      await updateExpense(expense.id, {
        expense_type: targetType,
      } as any);
    }
  };

  const resetForm = () => {
    setFormData({
      category: 'General',
      description: '',
      amount: '',
      frequency: 'Monthly',
      recurrence_type: 'monthly',
      due_date: '',
      paid: 0,
      date_paid: '',
      notes: '',
      variable: 0,
      auto_pay: 0,
      owner: '',
      date_added: new Date().toISOString().split('T')[0],
      start_date: new Date().toISOString().split('T')[0],
      end_date: '',
    });
    setEditingId(null);
    setIsFormOpen(false);
  };

  const sortExpenses = (expenseList: Expense[]) => {
    if (sortBy === 'none') return expenseList;

    return [...expenseList].sort((a, b) => {
      if (sortBy === 'dueDate') {
        const aFreq = a.frequency?.toLowerCase();
        const bFreq = b.frequency?.toLowerCase();

        if (aFreq === 'monthly' && bFreq === 'monthly') {
          if (!a.due_date && !b.due_date) return 0;
          if (!a.due_date) return 1;
          if (!b.due_date) return -1;
          const aDay = parseInt(a.due_date);
          const bDay = parseInt(b.due_date);
          return aDay - bDay;
        }

        if (aFreq === 'monthly' && bFreq !== 'monthly') return -1;
        if (aFreq !== 'monthly' && bFreq === 'monthly') return 1;

        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;

        return a.due_date.localeCompare(b.due_date);
      }

      if (sortBy === 'category') {
        return (a.category || '').localeCompare(b.category || '');
      }

      if (sortBy === 'amount') {
        return Number(b.amount) - Number(a.amount);
      }

      if (sortBy === 'description') {
        return (a.description || '').localeCompare(b.description || '');
      }

      if (sortBy === 'owner') {
        return (a.owner || '').localeCompare(b.owner || '');
      }

      if (sortBy === 'variable') {
        return (b.variable || 0) - (a.variable || 0);
      }

      if (sortBy === 'autoPay') {
        return (b.auto_pay || 0) - (a.auto_pay || 0);
      }

      return 0;
    });
  };

  const createExpensesWithSubtotals = (expenseList: Expense[]) => {
    const sorted = sortExpenses(expenseList);

    if (sortBy !== 'category' && sortBy !== 'owner') {
      return sorted;
    }

    const grouped: Array<Expense | { isSubtotal: true; label: string; total: number; count: number }> = [];
    let currentGroup: string | null = null;
    let groupTotal = 0;
    let groupCount = 0;

    sorted.forEach((expense, index) => {
      let groupKey: string;

      if (sortBy === 'category') {
        groupKey = expense.category || 'No Category';
      } else {
        groupKey = expense.owner || 'No Owner';
      }

      if (currentGroup !== groupKey) {
        if (currentGroup !== null) {
          grouped.push({
            isSubtotal: true,
            label: `${currentGroup} Subtotal`,
            total: groupTotal,
            count: groupCount
          });
        }
        currentGroup = groupKey;
        groupTotal = 0;
        groupCount = 0;
      }

      grouped.push(expense);
      groupTotal += Number(expense.amount);
      groupCount++;

      if (index === sorted.length - 1) {
        grouped.push({
          isSubtotal: true,
          label: `${currentGroup} Subtotal`,
          total: groupTotal,
          count: groupCount
        });
      }
    });

    return grouped;
  };

  useEffect(() => {
    const fetchAllInstances = async () => {
      const startDate = new Date(displayYear, displayMonth, 1).toISOString().split('T')[0];
      const endDate = new Date(displayYear, displayMonth + 1, 0).toISOString().split('T')[0];

      try {
        const { supabase } = await import('../lib/supabase');
        const { data, error } = await supabase
          .from('expense_instances')
          .select('expense_id, amount')
          .gte('instance_date', startDate)
          .lte('instance_date', endDate);

        if (error) throw error;

        const instancesByExpense: Record<string, number> = {};
        data?.forEach(instance => {
          if (!instancesByExpense[instance.expense_id]) {
            instancesByExpense[instance.expense_id] = 0;
          }
          instancesByExpense[instance.expense_id] += Number(instance.amount);
        });

        setAllInstances(instancesByExpense);
      } catch (error) {
        console.error('Error fetching all instances:', error);
      }
    };

    if (expenses.length > 0) {
      fetchAllInstances();
    }
  }, [expenses, refreshTrigger, displayMonth, displayYear]);

  const refetchAllInstances = async () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const sortedExpenses = useMemo(() => createExpensesWithSubtotals(expenses), [expenses, sortBy]);

  const projectedExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  const actualExpenses = expenses
    .reduce((sum, expense) => {
      if (allInstances[expense.id] !== undefined) {
        return sum + allInstances[expense.id];
      }
      return sum;
    }, 0);

  const hasAnyInstances = Object.keys(allInstances).length > 0;

  const totalMonthlyExpenses = hasAnyInstances ? actualExpenses : projectedExpenses;
  const paidExpenses = expenses.filter(e => e.paid === 1).reduce((sum, e) => sum + e.amount, 0);
  const unpaidExpenses = expenses.filter(e => e.paid === 0).reduce((sum, e) => sum + e.amount, 0);

  if (loading || categoriesLoading || ownersLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  const categories = dbCategories.map(c => c.name);
  if (categories.length === 0) {
    categories.push('General');
  }

  const getTitle = () => {
    if (type === 'bill') return 'Bill Expense Manager';
    if (type === 'living') return 'Living Expense Manager';
    return 'Discretionary Expense Manager';
  };

  const getDescription = () => {
    if (type === 'bill') return 'Track and manage your recurring bills and payments';
    if (type === 'living') return 'Monitor your essential living expenses';
    return 'Track discretionary spending and lifestyle choices';
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={getTitle()}
        description={getDescription()}
        icon={Receipt}
      />
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1">

          <div className="flex gap-4 items-start mt-3">
            <div className="flex flex-col">
              <label className="text-sm font-medium text-slate-900 mb-1">Month</label>
              <select
                value={displayMonth}
                onChange={(e) => setDisplayMonth(parseInt(e.target.value))}
                className="px-4 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]"
              >
                {months.map((month, index) => (
                  <option key={index} value={index}>{month}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label className="text-sm font-medium text-slate-900 mb-1">Year</label>
              <select
                value={displayYear}
                onChange={(e) => setDisplayYear(parseInt(e.target.value))}
                className="px-4 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]"
              >
                {years.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-2 space-y-1">
            <p className="text-sm text-slate-900">
              Projected: <span className="font-semibold text-blue-600">{formatCurrency(projectedExpenses)}</span>
              {type === 'needs_wants' && <span className="text-xs text-slate-500 ml-2">(Not included in monthly budget)</span>}
            </p>
            {hasAnyInstances && (
              <p className="text-sm text-slate-900">
                Actual: <span className="font-semibold text-emerald-600">{formatCurrency(actualExpenses)}</span>
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-600">Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="none">None</option>
              <option value="dueDate">Due Date</option>
              <option value="category">Category</option>
              <option value="owner">Owner</option>
              <option value="amount">Amount</option>
              <option value="description">Description</option>
              <option value="variable">Variable</option>
              <option value="autoPay">Auto Pay</option>
            </select>
          </div>
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-4 py-2 rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all shadow-lg hover:shadow-xl border-2 border-black transform hover:scale-105"
          >
            <Plus size={20} />
            Add Expense
          </button>
        </div>
      </div>

      {isFormOpen && (
        <div className="bg-white border-2 border-slate-200 rounded-lg p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">{editingId ? 'Edit' : 'Add'} Expense</h3>
            <button onClick={resetForm} className="text-gray-400 hover:text-slate-600">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">
                  {type === 'bill' ? 'Bill Owner' : type === 'living' ? 'Living Expense Owner' : 'Needs/Wants Owner'}
                </label>
                <select
                  value={formData.owner}
                  onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Owner</option>
                  {owners.map(owner => (
                    <option key={owner.id} value={owner.name}>{owner.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Rent, Electricity"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Frequency</label>
                <select
                  value={formData.frequency}
                  onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Yearly">Yearly</option>
                  <option value="One-Time">One-Time</option>
                </select>
              </div>
              {formData.frequency !== 'Weekly' && (
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    {formData.frequency === 'Monthly'
                      ? 'Due Date (Day of Month)'
                      : formData.frequency === 'Yearly'
                      ? 'Due Date (MM/DD)'
                      : 'Due Date (MM/DD/YYYY)'}
                  </label>
                  {formData.frequency === 'Monthly' ? (
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="1-31"
                    />
                  ) : formData.frequency === 'Yearly' ? (
                    <input
                      type="text"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="MM/DD"
                    />
                  ) : (
                    <input
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      min="1900-01-01"
                      max="2100-12-31"
                      className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  )}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Start Date</label>
                <input
                  type="date"
                  required
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  min="1900-01-01"
                  max="2100-12-31"
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">End Date (Optional)</label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  min="1900-01-01"
                  max="2100-12-31"
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex items-center gap-4 pt-7">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="expense-variable"
                    checked={formData.variable === 1}
                    onChange={(e) => setFormData({ ...formData, variable: e.target.checked ? 1 : 0 })}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="expense-variable" className="ml-2 text-sm font-medium text-slate-600">
                    Variable
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="expense-autopay"
                    checked={formData.auto_pay === 1}
                    onChange={(e) => setFormData({ ...formData, auto_pay: e.target.checked ? 1 : 0 })}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="expense-autopay" className="ml-2 text-sm font-medium text-slate-600">
                    Auto Pay
                  </label>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={2}
                placeholder="Additional notes..."
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-900 px-4 py-2 rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all shadow-md"
              >
                {editingId ? 'Update' : 'Add'} Expense
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-200 text-slate-600 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4">
        {sortedExpenses.map((item, index) => {
          if ('isSubtotal' in item) {
            return (
              <div
                key={`subtotal-${index}`}
                className="bg-blue-100 border-2 border-blue-300 rounded-lg p-4 shadow-sm"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-bold text-blue-900">
                    {item.label} ({item.count} items)
                  </h3>
                  <div className="text-xl font-bold text-blue-900">
                    {formatCurrency(item.total)}
                  </div>
                </div>
              </div>
            );
          }

          const expense = item as Expense;
          return (
          <div
            key={expense.id}
            className="bg-white border-2 border-black rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => togglePaid(expense)}
                    className="text-gray-400 hover:text-blue-600 transition-colors"
                  >
                    {expense.paid === 1 ? (
                      <CheckCircle size={20} className="text-green-600" />
                    ) : (
                      <Circle size={20} />
                    )}
                  </button>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {expense.description}
                  </h3>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                    {expense.category}
                  </span>
                  {expense.owner && (
                    <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                      {expense.owner}
                    </span>
                  )}
                  {expense.variable === 1 && (
                    <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded">
                      Variable
                    </span>
                  )}
                  {expense.auto_pay === 1 && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                      Auto Pay
                    </span>
                  )}
                </div>
                <div className="mt-2 space-y-1">
                  <p className="text-sm text-slate-600">
                    Amount: <span className="font-semibold text-red-600">{formatCurrency(expense.amount)}</span>
                    <span className="text-slate-500"> / {expense.frequency}</span>
                  </p>
                  {expense.start_date && (
                    <p className="text-sm text-slate-600">
                      Start Date: {expense.start_date}
                    </p>
                  )}
                  {expense.end_date && (
                    <p className="text-sm text-slate-600">
                      End Date: {expense.end_date}
                    </p>
                  )}
                  {expense.due_date && (
                    <p className="text-sm text-slate-600">
                      Due: {expense.due_date}
                    </p>
                  )}
                  {expense.notes && <p className="text-sm text-slate-500">{expense.notes}</p>}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  {expense.frequency?.toLowerCase() === 'weekly' && (
                    <>
                      <button
                        onClick={() => handleGenerateInstances(expense)}
                        className="text-purple-600 hover:text-purple-700 p-2"
                        title="Generate Weekly Instances"
                      >
                        <Calendar size={18} />
                      </button>
                      <button
                        onClick={() => handleViewInstances(expense)}
                        className="text-green-600 hover:text-green-700 p-2"
                        title="View/Edit Instances"
                      >
                        <Eye size={18} />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => handleEdit(expense)}
                    className="text-blue-600 hover:text-blue-700 p-2"
                    title="Edit expense"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(expense.id)}
                    className="text-red-600 hover:text-red-700 p-2"
                    title="Delete expense"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <div className="flex gap-1">
                  {type !== 'bill' && (
                    <button
                      onClick={() => handleMoveExpense(expense, 'bill')}
                      className="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded hover:bg-slate-100 transition-colors flex items-center gap-1"
                      title="Move to Bills"
                    >
                      <ArrowRight size={12} />
                      Bills
                    </button>
                  )}
                  {type !== 'living' && (
                    <button
                      onClick={() => handleMoveExpense(expense, 'living')}
                      className="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded hover:bg-slate-100 transition-colors flex items-center gap-1"
                      title="Move to Living"
                    >
                      <ArrowRight size={12} />
                      Living
                    </button>
                  )}
                  {type !== 'needs_wants' && (
                    <button
                      onClick={() => handleMoveExpense(expense, 'needs_wants')}
                      className="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded hover:bg-slate-100 transition-colors flex items-center gap-1"
                      title="Move to Needs/Wants"
                    >
                      <ArrowRight size={12} />
                      Needs
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          );
        })}
        {expenses.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            No expenses yet. Click "Add Expense" to get started.
          </div>
        )}
      </div>

      {showInstanceModal && selectedExpenseForInstances && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Generate Weekly Expense Instances</h3>
            <p className="text-sm text-slate-600 mb-4">
              Generate individual weekly entries for <strong>{selectedExpenseForInstances.description}</strong>
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Month</label>
                <select
                  value={instanceMonth}
                  onChange={(e) => setInstanceMonth(Number(e.target.value))}
                  className="w-full px-4 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {months.map((month, index) => (
                    <option key={month} value={index}>
                      {month}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-2">Year</label>
                <select
                  value={instanceYear}
                  onChange={(e) => setInstanceYear(Number(e.target.value))}
                  className="w-full px-4 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {years.map(year => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
              {instances.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded p-3">
                  <p className="text-sm text-blue-800">
                    Note: {instances.length} instance(s) exist for this period. Generating new instance(s) will not replace existing instance(s).
                  </p>
                </div>
              )}
            </div>
            <div className="flex gap-3 justify-end mt-6">
              <button
                onClick={() => {
                  setShowInstanceModal(false);
                  setSelectedExpenseForInstances(null);
                }}
                className="px-4 py-2 text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateInstances}
                className="px-4 py-2 bg-blue-600 text-slate-900 rounded-lg hover:bg-blue-700"
              >
                Generate Instances
              </button>
            </div>
          </div>
        </div>
      )}

      {showInstanceViewer && viewingExpense && (
        <InstanceManager
          instances={instances}
          type="expense"
          title={`${viewingExpense.description} Instances`}
          month={instanceMonth}
          year={instanceYear}
          onClose={() => {
            setShowInstanceViewer(false);
            setViewingExpense(null);
          }}
          onUpdate={handleUpdateInstance}
          onDelete={handleDeleteInstance}
          onMonthChange={handleInstanceMonthChange}
        />
      )}

      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Instances Generated</h3>
            <div className="space-y-2 mb-6">
              {successMessage.created > 0 && (
                <p className="text-slate-600">
                  <span className="font-semibold text-green-600">{successMessage.created}</span> instance(s) generated successfully.
                </p>
              )}
              {successMessage.existed > 0 && (
                <p className="text-slate-600">
                  <span className="font-semibold text-blue-600">{successMessage.existed}</span> instance(s) already exist and were not recreated.
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowSuccessModal(false)}
                className="px-4 py-2 bg-blue-600 text-slate-900 rounded-lg hover:bg-blue-700 transition-colors"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
