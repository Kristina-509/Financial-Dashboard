import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Calendar, Eye, Wallet } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useIncomeInstances } from '../hooks/useIncomeInstances';
import { formatCurrency, convertToMonthly } from '../lib/utils';
import { formatPaymentSchedule, getPaymentDatesForMonth } from '../lib/dateUtils';
import { generateIncomeInstances } from '../lib/instanceUtils';
import { InstanceManager } from './InstanceManager';
import { ConfirmDialog } from './ConfirmDialog';
import { PageHeader } from './PageHeader';
import type { Income } from '../lib/supabase';

export function IncomeSourcesManager() {
  const { incomeSources, loading, addIncomeSource, updateIncomeSource, deleteIncomeSource } = useIncomeSources();

  useState(() => {
    const loadOwners = async () => {
      try {
        const { supabase } = await import('../lib/supabase');
        const { data } = await supabase
          .from('income_owners')
          .select('*')
          .order('name');
        setIncomeOwners(data || []);
      } catch (error) {
        console.error('Error loading income owners:', error);
      }
    };
    loadOwners();
  });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    source: '',
    amount: '',
    frequency: 'Monthly',
    notes: '',
    start_date: '',
    end_date: '',
    date_added: new Date().toISOString().split('T')[0],
    recurrence_pattern: 'monthly',
    day_of_week: null as number | null,
    week_of_month: null as number | null,
    day_of_month: null as number | null,
    monthly_type: 'specific_date' as string | null,
    owner: '' as string,
  });
  const [incomeOwners, setIncomeOwners] = useState<Array<{ id: string; name: string }>>([]);
  const [showInstanceModal, setShowInstanceModal] = useState(false);
  const [selectedIncomeForInstances, setSelectedIncomeForInstances] = useState<Income | null>(null);
  const [instanceMonth, setInstanceMonth] = useState(new Date().getMonth());
  const [instanceYear, setInstanceYear] = useState(new Date().getFullYear());
  const { addInstance, instances, updateInstance, deleteInstance, refetch } = useIncomeInstances(selectedIncomeForInstances?.id, instanceMonth, instanceYear);
  const [showInstanceViewer, setShowInstanceViewer] = useState(false);
  const [viewingIncome, setViewingIncome] = useState<Income | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState({ created: 0, existed: 0 });
  const [allInstances, setAllInstances] = useState<Record<string, number>>({});
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [displayMonth, setDisplayMonth] = useState(new Date().getMonth());
  const [displayYear, setDisplayYear] = useState(new Date().getFullYear());
  const [duplicateWarning, setDuplicateWarning] = useState<{ isOpen: boolean; pendingData: any }>({ isOpen: false, pendingData: null });
  const currentDate = new Date();
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const years = Array.from({ length: 10 }, (_, i) => currentDate.getFullYear() - 2 + i);

  const checkForDuplicates = () => {
    if (editingId) return false;

    const possibleDuplicate = incomeSources.find(source =>
      source.source.toLowerCase() === formData.source.toLowerCase() &&
      source.owner === formData.owner &&
      source.day_of_month === formData.day_of_month &&
      source.day_of_week === formData.day_of_week
    );

    return !!possibleDuplicate;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (checkForDuplicates()) {
      setDuplicateWarning({
        isOpen: true,
        pendingData: {
          ...formData,
          amount: parseFloat(formData.amount)
        }
      });
      return;
    }

    try {
      if (editingId) {
        await updateIncomeSource(editingId, {
          ...formData,
          amount: parseFloat(formData.amount),
        });
      } else {
        await addIncomeSource({
          ...formData,
          amount: parseFloat(formData.amount),
        });
      }
      resetForm();
    } catch (error) {
      console.error('Error saving income source:', error);
    }
  };

  const confirmDuplicate = async () => {
    if (duplicateWarning.pendingData) {
      try {
        await addIncomeSource(duplicateWarning.pendingData);
        resetForm();
      } catch (error) {
        console.error('Error saving income source:', error);
      }
    }
    setDuplicateWarning({ isOpen: false, pendingData: null });
  };

  const handleEdit = (income: Income) => {
    setEditingId(income.id);
    setFormData({
      source: income.source,
      amount: income.amount.toString(),
      frequency: income.frequency,
      notes: income.notes || '',
      start_date: income.start_date || '',
      end_date: income.end_date || '',
      date_added: income.date_added,
      recurrence_pattern: income.recurrence_pattern || 'monthly',
      day_of_week: income.day_of_week,
      week_of_month: income.week_of_month,
      day_of_month: income.day_of_month,
      monthly_type: income.monthly_type || 'specific_date',
      owner: (income as any).owner || '',
    });
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this income source?')) {
      await deleteIncomeSource(id);
    }
  };

  const handleGenerateInstances = (income: Income) => {
    setSelectedIncomeForInstances(income);
    setInstanceMonth(displayMonth);
    setInstanceYear(displayYear);
    setShowInstanceModal(true);
  };

  const handleCreateInstances = async () => {
    if (!selectedIncomeForInstances) return;

    try {
      const instancesToCreate = generateIncomeInstances(
        selectedIncomeForInstances,
        instanceMonth,
        instanceYear
      );

      if (instancesToCreate.length === 0) {
        alert('No instances to create for this period. Check the income source dates and recurrence pattern.');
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

  const refetchAllInstances = async () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const handleViewInstances = (income: Income) => {
    setViewingIncome(income);
    setSelectedIncomeForInstances(income);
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

  const resetForm = () => {
    setFormData({
      source: '',
      amount: '',
      frequency: 'Monthly',
      notes: '',
      start_date: '',
      end_date: '',
      date_added: new Date().toISOString().split('T')[0],
      recurrence_pattern: 'monthly',
      day_of_week: null,
      week_of_month: null,
      day_of_month: null,
      monthly_type: 'specific_date',
      owner: '',
    });
    setEditingId(null);
    setIsFormOpen(false);
  };

  useEffect(() => {
    const fetchAllInstances = async () => {
      const startDate = new Date(displayYear, displayMonth, 1).toISOString().split('T')[0];
      const endDate = new Date(displayYear, displayMonth + 1, 0).toISOString().split('T')[0];

      try {
        const { supabase } = await import('../lib/supabase');
        const { data, error } = await supabase
          .from('income_instances')
          .select('income_id, amount')
          .gte('instance_date', startDate)
          .lte('instance_date', endDate);

        if (error) throw error;

        const instancesByIncome: Record<string, number> = {};
        data?.forEach(instance => {
          if (!instancesByIncome[instance.income_id]) {
            instancesByIncome[instance.income_id] = 0;
          }
          instancesByIncome[instance.income_id] += Number(instance.amount);
        });

        setAllInstances(instancesByIncome);
      } catch (error) {
        console.error('Error fetching all instances:', error);
      }
    };

    if (incomeSources.length > 0) {
      fetchAllInstances();
    }
  }, [incomeSources, refreshTrigger, displayMonth, displayYear]);

  const isIncomeActiveForMonth = (income: Income, month: number, year: number) => {
    const displayDate = new Date(year, month, 1);

    if (income.start_date) {
      const startDate = new Date(income.start_date);
      if (displayDate < new Date(startDate.getFullYear(), startDate.getMonth(), 1)) {
        return false;
      }
    }

    if (income.end_date) {
      const endDate = new Date(income.end_date);
      if (displayDate > new Date(endDate.getFullYear(), endDate.getMonth(), 1)) {
        return false;
      }
    }

    return true;
  };

  const activeIncomeSources = incomeSources.filter(source =>
    isIncomeActiveForMonth(source, displayMonth, displayYear)
  );

  const projectedIncome = activeIncomeSources
    .reduce((sum, source) => {
      const frequency = source.frequency.toLowerCase();
      if (frequency === 'weekly') {
        const paymentDates = getPaymentDatesForMonth(source, displayYear, displayMonth);
        return sum + (source.amount * paymentDates.length);
      }
      return sum + convertToMonthly(source.amount, frequency);
    }, 0);

  const actualIncome = activeIncomeSources
    .reduce((sum, source) => {
      const isMonthly = source.frequency.toLowerCase() === 'monthly';
      if (isMonthly) {
        return sum + source.amount;
      }
      if (allInstances[source.id] !== undefined) {
        return sum + allInstances[source.id];
      }
      return sum + convertToMonthly(source.amount, source.frequency.toLowerCase());
    }, 0);

  const hasAnyInstances = Object.keys(allInstances).length > 0;

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Income Manager"
        description="Manage your income sources and payment schedules"
        icon={Wallet}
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

          <div className="mt-3 space-y-1">
            <p className="text-slate-600">
              Monthly Projected: <span className="font-bold text-blue-600">{formatCurrency(projectedIncome)}</span>
            </p>
            {hasAnyInstances && (
              <p className="text-slate-600">
                Monthly Actual: <span className="font-bold text-emerald-600">{formatCurrency(actualIncome)}</span>
              </p>
            )}
          </div>
        </div>
        <button
          onClick={() => setIsFormOpen(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-4 py-2 rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all shadow-lg hover:shadow-xl border-2 border-black transform hover:scale-105"
        >
          <Plus size={20} />
          Add Income
        </button>
      </div>

      {isFormOpen && (
        <div className="bg-white border-2 border-slate-200 rounded-lg p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">{editingId ? 'Edit' : 'Add'} Income Source</h3>
            <button onClick={resetForm} className="text-gray-400 hover:text-slate-600">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Source</label>
                <input
                  type="text"
                  required
                  value={formData.source}
                  onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Primary Job"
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
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Owner</label>
                <select
                  value={formData.owner}
                  onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Owner</option>
                  {incomeOwners.map((owner) => (
                    <option key={owner.id} value={owner.name}>{owner.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Start Date</label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  min="1900-01-01"
                  max="2100-12-31"
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">End Date</label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  min="1900-01-01"
                  max="2100-12-31"
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Payment Schedule</label>
                <select
                  value={formData.recurrence_pattern}
                  onChange={(e) => setFormData({ ...formData, recurrence_pattern: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              {formData.recurrence_pattern === 'monthly' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Monthly Schedule Type</label>
                    <div className="space-y-2">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          value="specific_date"
                          checked={formData.monthly_type === 'specific_date'}
                          onChange={(e) => setFormData({ ...formData, monthly_type: e.target.value })}
                          className="mr-2"
                        />
                        <span className="text-sm text-slate-600">Specific date (e.g., 15th of each month)</span>
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          value="nth_weekday"
                          checked={formData.monthly_type === 'nth_weekday'}
                          onChange={(e) => setFormData({ ...formData, monthly_type: e.target.value })}
                          className="mr-2"
                        />
                        <span className="text-sm text-slate-600">Nth weekday (e.g., 2nd Wednesday)</span>
                      </label>
                    </div>
                  </div>
                  {formData.monthly_type === 'specific_date' && (
                    <div>
                      <label className="block text-sm font-medium text-slate-600 mb-1">Day of Month</label>
                      <select
                        value={formData.day_of_month ?? ''}
                        onChange={(e) => setFormData({ ...formData, day_of_month: e.target.value ? parseInt(e.target.value) : null })}
                        className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select day</option>
                        {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                          <option key={day} value={day}>{day}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {formData.monthly_type === 'nth_weekday' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Week of Month</label>
                        <select
                          value={formData.week_of_month ?? ''}
                          onChange={(e) => setFormData({ ...formData, week_of_month: e.target.value ? parseInt(e.target.value) : null })}
                          className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Select week</option>
                          <option value="1">1st</option>
                          <option value="2">2nd</option>
                          <option value="3">3rd</option>
                          <option value="4">4th</option>
                          <option value="5">5th</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Day of Week</label>
                        <select
                          value={formData.day_of_week ?? ''}
                          onChange={(e) => setFormData({ ...formData, day_of_week: e.target.value ? parseInt(e.target.value) : null })}
                          className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Select day</option>
                          <option value="0">Sunday</option>
                          <option value="1">Monday</option>
                          <option value="2">Tuesday</option>
                          <option value="3">Wednesday</option>
                          <option value="4">Thursday</option>
                          <option value="5">Friday</option>
                          <option value="6">Saturday</option>
                        </select>
                      </div>
                    </>
                  )}
                </>
              )}
              {formData.recurrence_pattern === 'weekly' && (
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Day of Week</label>
                  <select
                    value={formData.day_of_week ?? ''}
                    onChange={(e) => setFormData({ ...formData, day_of_week: e.target.value ? parseInt(e.target.value) : null })}
                    className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select day</option>
                    <option value="0">Sunday</option>
                    <option value="1">Monday</option>
                    <option value="2">Tuesday</option>
                    <option value="3">Wednesday</option>
                    <option value="4">Thursday</option>
                    <option value="5">Friday</option>
                    <option value="6">Saturday</option>
                  </select>
                </div>
              )}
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
                {editingId ? 'Update' : 'Add'} Income Source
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
        {activeIncomeSources.map((income) => (
          <div
            key={income.id}
            className="bg-white border-2 border-black rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-slate-900">{income.source}</h3>
                </div>
                <div className="mt-2 space-y-1">
                  <p className="text-sm text-slate-600">
                    Amount: <span className="font-semibold text-green-600">{formatCurrency(income.amount)}</span>
                    <span className="text-slate-500"> / {income.frequency}</span>
                  </p>
                  <p className="text-sm text-slate-600">
                    Monthly Projected: <span className="font-semibold text-blue-600">{formatCurrency(
                      income.frequency.toLowerCase() === 'weekly'
                        ? income.amount * getPaymentDatesForMonth(income, displayYear, displayMonth).length
                        : convertToMonthly(income.amount, income.frequency.toLowerCase())
                    )}</span>
                  </p>
                  {allInstances[income.id] !== undefined ? (
                    <p className="text-sm text-slate-600">
                      Monthly Actual: <span className="font-semibold text-emerald-600">{formatCurrency(allInstances[income.id])}</span>
                    </p>
                  ) : (
                    <p className="text-sm text-slate-600">
                      Monthly Actual: <span className="font-semibold text-emerald-600">{formatCurrency(
                        income.frequency.toLowerCase() === 'weekly'
                          ? income.amount * getPaymentDatesForMonth(income, displayYear, displayMonth).length
                          : convertToMonthly(income.amount, income.frequency.toLowerCase())
                      )}</span>
                    </p>
                  )}
                  <p className="text-sm text-slate-600">
                    Schedule: <span className="font-semibold text-blue-600">{formatPaymentSchedule(income)}</span>
                  </p>
                  {(income as any).owner && (
                    <p className="text-sm text-slate-600">
                      Owner: <span className="font-semibold">{(income as any).owner}</span>
                    </p>
                  )}
                  {(income.start_date || income.end_date) && (
                    <p className="text-sm text-slate-600">
                      {income.start_date && `Start: ${income.start_date}`}
                      {income.start_date && income.end_date && ' | '}
                      {income.end_date && `End: ${income.end_date}`}
                    </p>
                  )}
                  {income.notes && <p className="text-sm text-slate-500">{income.notes}</p>}
                </div>
              </div>
              <div className="flex gap-2">
                {income.recurrence_pattern === 'weekly' && (
                  <>
                    <button
                      onClick={() => handleGenerateInstances(income)}
                      className="text-purple-600 hover:text-purple-700 p-2"
                      title="Generate Weekly Instances"
                    >
                      <Calendar size={18} />
                    </button>
                    <button
                      onClick={() => handleViewInstances(income)}
                      className="text-green-600 hover:text-green-700 p-2"
                      title="View/Edit Instances"
                    >
                      <Eye size={18} />
                    </button>
                  </>
                )}
                <button
                  onClick={() => handleEdit(income)}
                  className="text-blue-600 hover:text-blue-700 p-2"
                >
                  <Edit2 size={18} />
                </button>
                <button
                  onClick={() => handleDelete(income.id)}
                  className="text-red-600 hover:text-red-700 p-2"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
        {incomeSources.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            No income sources yet. Click "Add Income" to get started.
          </div>
        )}
      </div>

      {showInstanceModal && selectedIncomeForInstances && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Generate Weekly Income Instances</h3>
            <p className="text-sm text-slate-600 mb-4">
              Generate individual weekly entries for <strong>{selectedIncomeForInstances.source}</strong>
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
                  setSelectedIncomeForInstances(null);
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

      {showInstanceViewer && viewingIncome && (
        <InstanceManager
          instances={instances}
          type="income"
          title={`${viewingIncome.source} Instances`}
          month={instanceMonth}
          year={instanceYear}
          onClose={() => {
            setShowInstanceViewer(false);
            setViewingIncome(null);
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

      <ConfirmDialog
        isOpen={duplicateWarning.isOpen}
        title="Possible Duplicate Income Source"
        message="Are you sure this is a valid income source? It appears to be a duplicate entry based on the source name, owner, and payment date."
        confirmLabel="Yes, Valid Entry"
        cancelLabel="No, Cancel"
        variant="warning"
        onConfirm={confirmDuplicate}
        onCancel={() => setDuplicateWarning({ isOpen: false, pendingData: null })}
      />
    </div>
  );
}
