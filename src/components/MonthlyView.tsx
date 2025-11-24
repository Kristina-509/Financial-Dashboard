import { useState, useMemo } from 'react';
import { Check, X, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { usePayments } from '../hooks/usePayments';
import { useExpenseInstances } from '../hooks/useExpenseInstances';
import { type Income, type Expense } from '../lib/supabase';
import { getPaymentDatesForMonth, formatDateList, getExpenseOccurrencesForMonth } from '../lib/dateUtils';
import { PageHeader } from './PageHeader';

export function MonthlyView() {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [sortBy, setSortBy] = useState<string>('none');

  const { incomeSources } = useIncomeSources();
  const { expenses } = useExpenses();
  const { getPaymentForExpense } = usePayments(selectedMonth + 1, selectedYear);
  const { instances: expenseInstances } = useExpenseInstances(undefined, selectedMonth, selectedYear);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 10 }, (_, i) => currentDate.getFullYear() - 2 + i);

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

  const isDateInRange = (date: Date, startDate: string | null, endDate: string | null) => {
    if (!startDate) return false;

    const start = new Date(startDate + 'T00:00:00');
    const selectedMonthStart = new Date(date.getFullYear(), date.getMonth(), 1);
    const selectedMonthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    if (start > selectedMonthEnd) return false;

    if (endDate) {
      const end = new Date(endDate + 'T00:00:00');
      if (end < selectedMonthStart) return false;
    }

    return true;
  };

  const calculateMonthlyAmount = (income: Income): number => {
    const amount = Number(income.amount);
    const paymentDates = getPaymentDatesForMonth(income, selectedYear, selectedMonth);

    if (paymentDates.length > 0) {
      return amount * paymentDates.length;
    }

    const frequency = income.frequency?.toLowerCase();
    if (frequency === 'monthly') {
      return amount;
    } else if (frequency === 'bi-weekly') {
      return amount * 2;
    } else if (frequency === 'yearly') {
      return amount / 12;
    }

    return amount;
  };

  const isExpensePaid = (expenseId: string): boolean => {
    if (getPaymentForExpense(expenseId, selectedMonth + 1, selectedYear)) {
      return true;
    }

    const paidInstance = expenseInstances.find(
      instance => instance.expense_id === expenseId && instance.paid === 1
    );
    return paidInstance !== undefined;
  };

  const getPaymentInfo = (expenseId: string): { date_paid: string | null; amount_paid: number | null } | null => {
    const payment = getPaymentForExpense(expenseId, selectedMonth + 1, selectedYear);
    if (payment) {
      return {
        date_paid: payment.payment_date,
        amount_paid: payment.amount_paid
      };
    }

    const paidInstance = expenseInstances.find(
      instance => instance.expense_id === expenseId && instance.paid === 1
    );
    if (paidInstance) {
      return {
        date_paid: paidInstance.date_paid,
        amount_paid: paidInstance.amount_paid
      };
    }

    return null;
  };

  const filteredIncome = useMemo(() => {
    const selectedDate = new Date(selectedYear, selectedMonth, 1);

    return incomeSources.filter(income => {
      return isDateInRange(selectedDate, income.start_date, income.end_date);
    });
  }, [incomeSources, selectedMonth, selectedYear]);

  const filteredExpenses = useMemo(() => {
    const selectedDate = new Date(selectedYear, selectedMonth, 1);

    return expenses.filter(expense => {
      const frequency = expense.frequency?.toLowerCase();

      if (frequency === 'yearly') {
        if (!expense.due_date) return false;

        const dueDate = new Date(expense.due_date + 'T00:00:00');
        const expenseMonth = dueDate.getMonth();
        const expenseYear = dueDate.getFullYear();

        if (expenseMonth !== selectedMonth) return false;

        if (expense.end_date) {
          const endDate = new Date(expense.end_date + 'T00:00:00');
          if (selectedYear > endDate.getFullYear()) return false;
        }

        return selectedYear >= expenseYear;
      }

      if (frequency === 'monthly') {
        if (!expense.start_date) return false;

        const startDate = new Date(expense.start_date + 'T00:00:00');
        if (selectedDate < startDate) return false;

        if (expense.end_date) {
          const endDate = new Date(expense.end_date + 'T00:00:00');
          if (selectedDate > endDate) return false;
        }

        return true;
      }

      if (frequency === 'weekly') {
        const occurrences = getExpenseOccurrencesForMonth(expense, selectedYear, selectedMonth);
        return occurrences.length > 0;
      }

      if (frequency === 'one-time') {
        if (!expense.due_date) return false;

        const dueDate = new Date(expense.due_date + 'T00:00:00');
        return dueDate.getMonth() === selectedMonth && dueDate.getFullYear() === selectedYear;
      }

      return false;
    });
  }, [expenses, selectedMonth, selectedYear]);

  const billExpenses = useMemo(() => {
    return filteredExpenses.filter(expense => (expense as any).expense_type === 'bill');
  }, [filteredExpenses]);

  const livingExpenses = useMemo(() => {
    return filteredExpenses.filter(expense => (expense as any).expense_type === 'living');
  }, [filteredExpenses]);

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

      if (sortBy === 'paid') {
        const aPaid = isExpensePaid(a.id) ? 1 : 0;
        const bPaid = isExpensePaid(b.id) ? 1 : 0;
        return aPaid - bPaid;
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

    if (sortBy !== 'category' && sortBy !== 'owner' && sortBy !== 'paid') {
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
      } else if (sortBy === 'owner') {
        groupKey = expense.owner || 'No Owner';
      } else {
        const isPaid = isExpensePaid(expense.id);
        groupKey = isPaid ? 'Paid' : 'Unpaid';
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
      const frequency = expense.frequency?.toLowerCase();
      if (frequency === 'weekly') {
        const occurrences = getExpenseOccurrencesForMonth(expense, selectedYear, selectedMonth);
        groupTotal += Number(expense.amount) * occurrences.length;
      } else {
        groupTotal += Number(expense.amount);
      }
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

  const sortedBillExpenses = useMemo(() => createExpensesWithSubtotals(billExpenses), [billExpenses, sortBy]);
  const sortedLivingExpenses = useMemo(() => createExpensesWithSubtotals(livingExpenses), [livingExpenses, sortBy]);

  const totalIncome = filteredIncome.reduce((sum, income) => sum + calculateMonthlyAmount(income), 0);
  const totalExpenses = filteredExpenses.reduce((sum, expense) => {
    const frequency = expense.frequency?.toLowerCase();
    if (frequency === 'weekly') {
      const occurrences = getExpenseOccurrencesForMonth(expense, selectedYear, selectedMonth);
      return sum + Number(expense.amount) * occurrences.length;
    }
    return sum + Number(expense.amount);
  }, 0);
  const paidExpenses = filteredExpenses.filter(expense => isExpensePaid(expense.id)).length;
  const netAmount = totalIncome - totalExpenses;

  const renderExpenseTable = (expenseList: any[], title: string, headerColor: string) => (
    <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-shadow duration-200">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-slate-900">{title} <span className="text-gray-500 font-normal">({months[selectedMonth]} {selectedYear})</span></h3>
        <div className="flex items-center gap-2 ml-auto">
          <label className="text-sm font-medium text-slate-900">Sort by:</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]"
          >
            <option value="none">None</option>
            <option value="dueDate">Due Date</option>
            <option value="category">Category</option>
            <option value="owner">Owner</option>
            <option value="amount">Amount</option>
            <option value="description">Description</option>
            <option value="paid">Paid Status</option>
            <option value="variable">Variable</option>
            <option value="autoPay">Auto Pay</option>
          </select>
        </div>
      </div>
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full">
          <thead className={`${headerColor} border-2 border-black shadow-[0_4px_6px_-1px_rgba(0,0,0,0.3)]`}>
            <tr>
              <th className="w-28 px-2 py-3 text-left text-xs font-semibold text-white break-words">Category</th>
              <th className="w-40 px-2 py-3 text-left text-xs font-semibold text-white break-words">Description</th>
              <th className="w-20 px-2 py-3 text-left text-xs font-semibold text-white break-words">Owner</th>
              <th className="w-20 px-2 py-3 text-left text-xs font-semibold text-white break-words">Amount</th>
              <th className="w-20 px-2 py-3 text-left text-xs font-semibold text-white break-words">Due Date</th>
              <th className="w-16 px-2 py-3 text-left text-xs font-semibold text-white break-words">Paid</th>
              <th className="w-24 px-2 py-3 text-left text-xs font-semibold text-white break-words">Date Paid</th>
              <th className="w-24 px-2 py-3 text-left text-xs font-semibold text-white break-words">Amount Paid</th>
              <th className="w-32 px-2 py-3 text-left text-xs font-semibold text-white break-words">Notes</th>
              <th className="w-20 px-2 py-3 text-left text-xs font-semibold text-white break-words">Variable</th>
              <th className="w-20 px-2 py-3 text-left text-xs font-semibold text-white break-words">Auto Pay</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {expenseList.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-8 text-center text-slate-500">
                  No expenses for this month
                </td>
              </tr>
            ) : (
              expenseList.map((item, index) => {
                if ('isSubtotal' in item) {
                  return (
                    <tr key={`subtotal-${index}`} className="bg-blue-100 font-bold">
                      <td colSpan={3} className="px-2 py-3 text-xs text-blue-900">{item.label} ({item.count} items)</td>
                      <td className="px-2 py-3 text-xs text-blue-900">${item.total.toFixed(2)}</td>
                      <td colSpan={7}></td>
                    </tr>
                  );
                }

                const expense = item as Expense;
                const payment = getPaymentForExpense(expense.id, selectedMonth + 1, selectedYear);
                const isPaid = isExpensePaid(expense.id);
                const paymentInfo = getPaymentInfo(expense.id);
                const isMonthly = expense.frequency?.toLowerCase() === 'monthly';
                const today = new Date();
                const currentDay = today.getDate();
                const isOverdue = !isPaid && isMonthly && expense.due_date &&
                  selectedMonth === today.getMonth() &&
                  selectedYear === today.getFullYear() &&
                  currentDay > parseInt(expense.due_date);

                return (
                  <tr key={expense.id} className="hover:bg-slate-100">
                    <td className="w-28 px-2 py-3 text-xs text-slate-900 break-words">{expense.category}</td>
                    <td className={`w-40 px-2 py-3 text-xs break-words ${isOverdue ? 'text-red-600 font-semibold' : 'text-slate-900'}`}>{expense.description}</td>
                    <td className="w-20 px-2 py-3 text-xs text-slate-600 break-words">{expense.owner || ''}</td>
                    <td className="w-20 px-2 py-3 text-xs text-slate-900 break-words">
                      ${Number(expense.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      {expense.frequency?.toLowerCase() === 'weekly' && (
                        <div className="text-xs text-slate-500 mt-1">
                          ({getExpenseOccurrencesForMonth(expense, selectedYear, selectedMonth).length}x = ${(Number(expense.amount) * getExpenseOccurrencesForMonth(expense, selectedYear, selectedMonth).length).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                        </div>
                      )}
                    </td>
                    <td className="w-20 px-2 py-3 text-xs text-slate-600 break-words">
                      {expense.frequency?.toLowerCase() === 'weekly'
                        ? formatDateList(getExpenseOccurrencesForMonth(expense, selectedYear, selectedMonth))
                        : expense.due_date || ''}
                    </td>
                    <td className="w-16 px-2 py-3 text-xs">
                      {isPaid ? (
                        <span className="inline-flex items-center gap-1 px-1 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                          <Check size={12} />
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-1 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-medium">
                          <X size={12} />
                        </span>
                      )}
                    </td>
                    <td className="w-24 px-2 py-3 text-xs text-slate-600 break-words">
                      {paymentInfo?.date_paid || ''}
                    </td>
                    <td className="w-24 px-2 py-3 text-xs text-slate-600 break-words">
                      {paymentInfo?.amount_paid ? `$${Number(paymentInfo.amount_paid).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : ''}
                    </td>
                    <td className="w-32 px-2 py-3 text-xs text-slate-600 break-words">
                      {payment?.notes || expense.notes || ''}
                    </td>
                    <td className="w-20 px-2 py-3 text-xs text-center break-words">
                      {expense.variable === 1 ? (
                        <Check size={14} className="text-green-600 inline" />
                      ) : (
                        <X size={14} className="text-gray-300 inline" />
                      )}
                    </td>
                    <td className="w-20 px-2 py-3 text-xs text-center break-words">
                      {expense.auto_pay === 1 ? (
                        <Check size={14} className="text-green-600 inline" />
                      ) : (
                        <X size={14} className="text-gray-300 inline" />
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex gap-4 items-center bg-white p-4 rounded-xl shadow-2xl border-2 border-black hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-2xl border-2 border-black p-6 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <div className="text-white/90 text-sm font-medium mb-2">Income This Month</div>
          <div className="text-3xl font-bold">${totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-2xl border-2 border-black p-6 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <div className="text-white/90 text-sm font-medium mb-2">Expenses This Month</div>
          <div className="text-3xl font-bold">${totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div className="text-white/90 text-xs mt-1">{paidExpenses} of {filteredExpenses.length} paid</div>
        </div>

        <div className={`bg-gradient-to-br ${netAmount >= 0 ? 'from-teal-500 to-teal-600' : 'from-red-500 to-red-600'} rounded-xl shadow-2xl border-2 border-black p-6 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200`}>
          <div className="text-white/90 text-sm font-medium mb-2">Net This Month</div>
          <div className="text-3xl font-bold">${netAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-shadow duration-200">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Income This Month <span className="text-gray-500 font-normal">({months[selectedMonth]} {selectedYear})</span></h3>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full">
            <thead className="bg-blue-600 border-2 border-black shadow-[0_4px_6px_-1px_rgba(0,0,0,0.3)]">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-white">Source</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-white">Amount</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-white">Payment Dates</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-white">Start Date</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-white">End Date</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-white">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredIncome.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No income sources for this month
                  </td>
                </tr>
              ) : (
                filteredIncome.map(income => {
                  const paymentDates = getPaymentDatesForMonth(income, selectedYear, selectedMonth);
                  return (
                    <tr key={income.id} className="hover:bg-slate-100">
                      <td className="px-4 py-3 text-sm text-slate-900">{income.source}</td>
                      <td className="px-4 py-3 text-sm text-slate-900">${calculateMonthlyAmount(income).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3 text-sm text-blue-600 font-medium">
                        {formatDateList(paymentDates)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {income.start_date ? new Date(income.start_date).toLocaleDateString() : ''}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {income.end_date ? new Date(income.end_date).toLocaleDateString() : ''}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">{income.notes}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {renderExpenseTable(sortedBillExpenses, 'Bill Expenses', 'bg-purple-600')}
      {renderExpenseTable(sortedLivingExpenses, 'Living Expenses', 'bg-green-600')}
    </div>
  );
}
