import { useState, useMemo } from 'react';
import { Plus, Edit2, Trash2, X, PiggyBank, TrendingUp, Calendar, Wallet, Target, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSavingsGoals } from '../hooks/useSavingsGoals';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { formatCurrency, convertToMonthly } from '../lib/utils';
import { getPaymentDatesForMonth } from '../lib/dateUtils';
import { PageHeader } from './PageHeader';
import type { SavingsGoal, Income } from '../lib/supabase';

export function SavingsCalculator() {
  const { savingsGoals, loading, addSavingsGoal, updateSavingsGoal, deleteSavingsGoal } = useSavingsGoals();
  const { incomeSources } = useIncomeSources();
  const { expenses, addExpense } = useExpenses();
  const [activeTab, setActiveTab] = useState<'paycheck' | 'schedule' | 'goals' | 'breakdown'>('paycheck');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [formData, setFormData] = useState({
    goal_name: '',
    target_percentage: '',
    date_added: new Date().toISOString().split('T')[0],
  });

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 2 + i);

  const handlePreviousMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const monthlyIncome = incomeSources
    .reduce((sum, s) => sum + convertToMonthly(s.amount, s.frequency.toLowerCase()), 0);

  const monthlyExpenses = expenses
    .reduce((sum, e) => sum + e.amount, 0);

  const netMonthly = monthlyIncome - monthlyExpenses;

  const paychecksForMonth = useMemo(() => {
    const monthStart = new Date(selectedYear, selectedMonth, 1);
    const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);

    const paychecks: Array<{ date: Date; amount: number; source: Income }> = [];

    incomeSources.forEach(income => {
      if (!income.start_date) return;

      const startDate = new Date(income.start_date);
      if (startDate > monthEnd) return;

      if (income.end_date) {
        const endDate = new Date(income.end_date);
        if (endDate < monthStart) return;
      }

      const paymentDates = getPaymentDatesForMonth(income, selectedYear, selectedMonth);

      paymentDates.forEach(date => {
        paychecks.push({
          date,
          amount: Number(income.amount),
          source: income,
        });
      });
    });

    return paychecks.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [incomeSources, selectedMonth, selectedYear]);

  const actualMonthlyIncome = paychecksForMonth.reduce((sum, p) => sum + p.amount, 0);

  const totalSavingsPercentage = savingsGoals
    .reduce((sum, g) => sum + g.target_percentage, 0);

  const totalMonthlySavings = (actualMonthlyIncome * totalSavingsPercentage) / 100;
  const afterSavings = actualMonthlyIncome - totalMonthlySavings - monthlyExpenses;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateSavingsGoal(editingId, {
          ...formData,
          target_percentage: parseFloat(formData.target_percentage),
        });
      } else {
        await addSavingsGoal({
          ...formData,
          target_percentage: parseFloat(formData.target_percentage),
        });
      }
      resetForm();
    } catch (error) {
      console.error('Error saving savings goal:', error);
    }
  };

  const handleEdit = (goal: SavingsGoal) => {
    setEditingId(goal.id);
    setFormData({
      goal_name: goal.goal_name,
      target_percentage: goal.target_percentage.toString(),
      date_added: goal.date_added,
    });
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this savings goal?')) {
      await deleteSavingsGoal(id);
    }
  };

  const resetForm = () => {
    setFormData({
      goal_name: '',
      target_percentage: '',
      date_added: new Date().toISOString().split('T')[0],
    });
    setEditingId(null);
    setIsFormOpen(false);
  };

  const handleCreateExpense = async (goal: SavingsGoal, paycheckDate: Date) => {
    const monthlyAmount = (actualMonthlyIncome * goal.target_percentage) / 100;
    const avgMonthlyAmount = (monthlyIncome * goal.target_percentage) / 100;

    const dateStr = paycheckDate.toISOString().split('T')[0];

    try {
      await addExpense({
        description: `${goal.goal_name} - Savings (${goal.target_percentage}% of income)`,
        category: 'Savings',
        amount: avgMonthlyAmount,
        frequency: 'Monthly',
        due_date: paycheckDate.getDate().toString(),
        start_date: dateStr,
        end_date: null,
        variable: 1,
        auto_pay: 0,
        notes: `${goal.target_percentage}% of each paycheck. This is an average monthly amount - actual amount varies with income.`,
        date_added: new Date().toISOString().split('T')[0],
      });
      alert(`Expense created for ${goal.goal_name}. Note: This shows the average monthly amount. Actual savings will be ${goal.target_percentage}% of each paycheck.`);
    } catch (error) {
      console.error('Error creating expense:', error);
      alert('Failed to create expense');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Savings Calculator"
        description="Plan your savings goals based on your total income"
        icon={PiggyBank}
      />
      <div className="flex justify-end items-center">
        <div className="flex items-center gap-4">
          <button
            onClick={handlePreviousMonth}
            className="p-2 rounded-lg border-2 border-black bg-slate-100 text-slate-900 hover:bg-slate-200 transition-colors shadow-lg hover:shadow-xl"
          >
            <ChevronLeft size={24} />
          </button>

          <div className="flex gap-4 items-start">
            <div className="flex flex-col">
              <label className="text-sm font-medium text-slate-900 mb-1">Month</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="px-4 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]"
              >
                {months.map((month, index) => (
                  <option key={month} value={index}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col">
              <label className="text-sm font-medium text-slate-900 mb-1">Year</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-4 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]"
              >
                {years.map(year => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleNextMonth}
            className="p-2 rounded-lg border-2 border-black bg-slate-100 text-slate-900 hover:bg-slate-200 transition-colors shadow-lg hover:shadow-xl"
          >
            <ChevronRight size={24} />
          </button>
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-4 py-2 rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all shadow-lg hover:shadow-xl border-2 border-black transform hover:scale-105"
          >
            <Plus size={20} />
            Add Goal
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <div className="bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-700 rounded-lg p-6 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-green-700">Income This Month</span>
            <TrendingUp className="text-green-600" size={20} />
          </div>
          <p className="text-base font-bold text-green-900 truncate">{formatCurrency(actualMonthlyIncome)}</p>
          <p className="text-xs text-green-600 mt-1 truncate">Avg: {formatCurrency(monthlyIncome)}/mo</p>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-700 rounded-lg p-6 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-700">Savings Percentage</span>
            <PiggyBank className="text-blue-600" size={20} />
          </div>
          <p className="text-base font-bold text-blue-900">{totalSavingsPercentage.toFixed(1)}%</p>
          <p className="text-xs text-blue-600 mt-1">of net income</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-700 rounded-lg p-6 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-purple-700">Savings This Month</span>
            <PiggyBank className="text-purple-600" size={20} />
          </div>
          <p className="text-base font-bold text-purple-900 truncate">{formatCurrency(totalMonthlySavings)}</p>
          <p className="text-xs text-purple-600 mt-1 truncate">Avg: {formatCurrency((monthlyIncome * totalSavingsPercentage) / 100)}/mo</p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-700 rounded-lg p-6 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-orange-700">After Savings</span>
            <TrendingUp className="text-orange-600" size={20} />
          </div>
          <p className="text-base font-bold text-orange-900 truncate">{formatCurrency(afterSavings)}</p>
          <p className="text-xs text-orange-600 mt-1">Net after all expenses</p>
        </div>

        <div className="bg-gradient-to-br from-teal-50 to-teal-100 border-2 border-teal-700 rounded-lg p-6 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-teal-700">Paychecks This Month</span>
            <Calendar className="text-teal-600" size={20} />
          </div>
          <p className="text-base font-bold text-teal-900">{paychecksForMonth.length}</p>
          <p className="text-xs text-teal-600 mt-1">{months[selectedMonth]} {selectedYear}</p>
        </div>
      </div>

      {isFormOpen && (
        <div className="bg-white border-2 border-slate-200 rounded-lg p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">{editingId ? 'Edit' : 'Add'} Savings Goal</h3>
            <button onClick={resetForm} className="text-gray-400 hover:text-slate-600">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Goal Name</label>
                <input
                  type="text"
                  required
                  value={formData.goal_name}
                  onChange={(e) => setFormData({ ...formData, goal_name: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Emergency Fund, Vacation"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Target Percentage (%)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  min="0"
                  max="100"
                  value={formData.target_percentage}
                  onChange={(e) => setFormData({ ...formData, target_percentage: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="10.0"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-900 px-4 py-2 rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all shadow-md"
              >
                {editingId ? 'Update' : 'Add'} Goal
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

      <div className="bg-white rounded-xl shadow-2xl border-2 border-black overflow-hidden hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
        <div className="flex gap-2 p-3 bg-slate-50 border-b border-slate-200">
          <button
            onClick={() => setActiveTab('paycheck')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold transition-all duration-200 rounded-lg ${
              activeTab === 'paycheck'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-900 shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Wallet size={20} />
            Savings Per Paycheck
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold transition-all duration-200 rounded-lg ${
              activeTab === 'schedule'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-900 shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Calendar size={20} />
            Paycheck Schedule
          </button>
          <button
            onClick={() => setActiveTab('goals')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold transition-all duration-200 rounded-lg ${
              activeTab === 'goals'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-900 shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Target size={20} />
            Savings Goals
          </button>
          <button
            onClick={() => setActiveTab('breakdown')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold transition-all duration-200 rounded-lg ${
              activeTab === 'breakdown'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-900 shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <PiggyBank size={20} />
            Savings Breakdown
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'paycheck' && (
            <>
              {paychecksForMonth.length > 0 && savingsGoals.length > 0 ? (
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Savings Per Paycheck</h3>
                  <p className="text-sm text-slate-600 mb-4">Savings are proportional to each paycheck amount ({totalSavingsPercentage.toFixed(1)}% of each check)</p>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-blue-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Paycheck Date</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Check Amount</th>
                          {savingsGoals.map((goal) => (
                            <th key={goal.id} className="px-4 py-3 text-right text-sm font-semibold text-slate-600">
                              {goal.goal_name}
                              <span className="ml-1 text-xs">({goal.target_percentage.toFixed(1)}%)</span>
                            </th>
                          ))}
                          <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Total Savings</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {paychecksForMonth.map((paycheck, index) => {
                          const totalSavingsFromCheck = (paycheck.amount * totalSavingsPercentage) / 100;

                          return (
                            <tr key={index} className="hover:bg-slate-100">
                              <td className="px-4 py-3 text-sm text-slate-900 font-medium">
                                {paycheck.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                <div className="text-xs text-slate-500">{paycheck.source.source}</div>
                              </td>
                              <td className="px-4 py-3 text-sm text-right font-semibold text-green-600">
                                {formatCurrency(paycheck.amount)}
                              </td>
                              {savingsGoals.map((goal) => {
                                const savingsAmount = (paycheck.amount * goal.target_percentage) / 100;
                                return (
                                  <td key={goal.id} className="px-4 py-3 text-sm text-right text-slate-900">
                                    {formatCurrency(savingsAmount)}
                                  </td>
                                );
                              })}
                              <td className="px-4 py-3 text-sm text-right font-bold text-purple-600">
                                {formatCurrency(totalSavingsFromCheck)}
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-50 font-semibold">
                          <td className="px-4 py-3 text-sm text-slate-900" colSpan={2}>Monthly Totals</td>
                          {savingsGoals.map((goal) => {
                            const monthlyAmount = (actualMonthlyIncome * goal.target_percentage) / 100;
                            return (
                              <td key={goal.id} className="px-4 py-3 text-sm text-right text-purple-600">
                                {formatCurrency(monthlyAmount)}
                              </td>
                            );
                          })}
                          <td className="px-4 py-3 text-sm text-right text-purple-600">
                            {formatCurrency(totalMonthlySavings)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  {savingsGoals.length === 0
                    ? 'Add savings goals to see paycheck breakdown'
                    : 'No paychecks scheduled for this month'}
                </div>
              )}
            </>
          )}

          {activeTab === 'schedule' && (
            <>
              {paychecksForMonth.length > 0 ? (
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Paycheck Schedule - {months[selectedMonth]} {selectedYear}</h3>
                  <div className="space-y-3">
                    {paychecksForMonth.map((paycheck, index) => {
                      const totalSavingsFromCheck = (paycheck.amount * totalSavingsPercentage) / 100;
                      const afterSavingsAmount = paycheck.amount - totalSavingsFromCheck;

                      return (
                        <div key={index} className="border-2 border-slate-200 rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold text-slate-900">
                                {paycheck.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </p>
                              <p className="text-sm text-slate-600">{paycheck.source.source}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-bold text-green-600">{formatCurrency(paycheck.amount)}</p>
                              {savingsGoals.length > 0 && (
                                <>
                                  <p className="text-sm text-purple-600">
                                    Save: {formatCurrency(totalSavingsFromCheck)}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    Keep: {formatCurrency(afterSavingsAmount)}
                                  </p>
                                </>
                              )}
                            </div>
                          </div>
                          {savingsGoals.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-gray-300">
                              <div className="flex flex-wrap gap-2">
                                {savingsGoals.map((goal) => {
                                  const savingsAmount = (paycheck.amount * goal.target_percentage) / 100;
                                  return (
                                    <div key={goal.id} className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded">
                                      {goal.goal_name}: {formatCurrency(savingsAmount)}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  No paychecks scheduled for {months[selectedMonth]} {selectedYear}
                </div>
              )}
            </>
          )}

          {activeTab === 'goals' && (
            <div>
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Your Savings Goals</h3>
              {savingsGoals.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  No savings goals yet. Click "Add Goal" to create one.
                </div>
              ) : (
                <div className="space-y-4">
                  {savingsGoals.map((goal) => {
                    const monthlyAmount = (actualMonthlyIncome * goal.target_percentage) / 100;
                    const yearlyAmount = (monthlyIncome * goal.target_percentage) / 100 * 12;

                    return (
                      <div
                        key={goal.id}
                        className="bg-white border-2 border-black rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02]"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <PiggyBank className="text-purple-600" size={20} />
                              <h4 className="text-lg font-semibold text-slate-900">{goal.goal_name}</h4>
                              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                                {goal.target_percentage.toFixed(1)}%
                              </span>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-3">
                              <div>
                                <p className="text-xs text-slate-500">% Per Paycheck</p>
                                <p className="text-lg font-semibold text-blue-600">
                                  {goal.target_percentage.toFixed(1)}%
                                </p>
                                <p className="text-xs text-slate-500 mt-1">of each check</p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">This Month</p>
                                <p className="text-lg font-semibold text-purple-600">
                                  {formatCurrency(monthlyAmount)}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Yearly (Avg)</p>
                                <p className="text-lg font-semibold text-purple-600">
                                  {formatCurrency(yearlyAmount)}
                                </p>
                              </div>
                            </div>
                            <div className="mt-3">
                              <button
                                onClick={() => paychecksForMonth.length > 0 && handleCreateExpense(goal, paychecksForMonth[0].date)}
                                disabled={paychecksForMonth.length === 0}
                                className="text-xs bg-green-600 text-slate-900 px-3 py-2 rounded hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                title={`Create a variable expense tracking ${goal.target_percentage}% savings from each paycheck`}
                              >
                                <Plus size={14} className="inline mr-1" />
                                Create Expense
                              </button>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEdit(goal)}
                              className="text-blue-600 hover:text-blue-700 p-2"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => handleDelete(goal.id)}
                              className="text-red-600 hover:text-red-700 p-2"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'breakdown' && (
            <>
              {actualMonthlyIncome > 0 && savingsGoals.length > 0 ? (
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Savings Breakdown for {months[selectedMonth]}</h3>
                  <div className="space-y-3">
                    {savingsGoals.map((goal) => {
                      const monthlyAmount = (actualMonthlyIncome * goal.target_percentage) / 100;
                      const percentage = (monthlyAmount / actualMonthlyIncome) * 100;

                      return (
                        <div key={goal.id}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-slate-600">{goal.goal_name}</span>
                            <span className="font-semibold text-slate-900">{formatCurrency(monthlyAmount)}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-purple-600 h-2 rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                    <div className="pt-3 border-t border-slate-200">
                      <div className="flex justify-between text-sm font-semibold">
                        <span className="text-slate-900">Total Savings</span>
                        <span className="text-purple-600">{formatCurrency(totalMonthlySavings)}</span>
                      </div>
                      <div className="flex justify-between text-sm mt-2">
                        <span className="text-slate-600">Remaining After Savings</span>
                        <span className="font-semibold text-blue-600">{formatCurrency(afterSavings)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  {savingsGoals.length === 0
                    ? 'Add savings goals to see breakdown'
                    : 'No income data available for this month'}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
