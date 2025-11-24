import { useState, useMemo } from 'react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { getPaymentDatesForMonth, getExpenseOccurrencesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';
import { Printer } from 'lucide-react';
import type { Income, Expense } from '../lib/supabase';

export function CashFlowReport() {
  const currentDate = new Date();
  const [monthsToShow, setMonthsToShow] = useState(6);
  const [startMonth, setStartMonth] = useState(currentDate.getMonth() - 5);
  const [startYear, setStartYear] = useState(currentDate.getFullYear());

  const { incomeSources } = useIncomeSources();
  const { expenses } = useExpenses();

  const calculateMonthlyIncome = (year: number, month: number): number => {
    let total = 0;

    incomeSources.forEach(income => {
      const startDate = income.start_date ? new Date(income.start_date + 'T00:00:00') : null;
      const endDate = income.end_date ? new Date(income.end_date + 'T00:00:00') : null;
      const monthStart = new Date(year, month, 1);
      const monthEnd = new Date(year, month + 1, 0);

      if (startDate && startDate > monthEnd) return;
      if (endDate && endDate < monthStart) return;

      const paymentDates = getPaymentDatesForMonth(income, year, month);
      if (paymentDates.length > 0) {
        total += Number(income.amount) * paymentDates.length;
      }
    });

    return total;
  };

  const calculateMonthlyExpenses = (year: number, month: number): number => {
    let total = 0;

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      const startDate = expense.start_date ? new Date(expense.start_date + 'T00:00:00') : null;
      const endDate = expense.end_date ? new Date(expense.end_date + 'T00:00:00') : null;
      const monthStart = new Date(year, month, 1);
      const monthEnd = new Date(year, month + 1, 0);

      if (frequency === 'monthly') {
        if (startDate && startDate > monthEnd) return;
        if (endDate && endDate < monthStart) return;
        total += Number(expense.amount);
      } else if (frequency === 'yearly') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === month) {
          if (endDate && year > endDate.getFullYear()) return;
          if (year >= dueDate.getFullYear()) {
            total += Number(expense.amount);
          }
        }
      } else if (frequency === 'weekly') {
        const occurrences = getExpenseOccurrencesForMonth(expense, year, month);
        total += Number(expense.amount) * occurrences.length;
      } else if (frequency === 'one-time') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === month && dueDate.getFullYear() === year) {
          total += Number(expense.amount);
        }
      }
    });

    return total;
  };

  const monthlyData = useMemo(() => {
    const data = [];
    let year = startYear;
    let month = startMonth;

    for (let i = 0; i < monthsToShow; i++) {
      if (month < 0) {
        month = 11;
        year--;
      } else if (month > 11) {
        month = 0;
        year++;
      }

      const income = calculateMonthlyIncome(year, month);
      const expenses = calculateMonthlyExpenses(year, month);
      const netAmount = income - expenses;

      data.push({
        year,
        month,
        monthName: new Date(year, month, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        income,
        expenses,
        netAmount,
      });

      month++;
      if (month > 11) {
        month = 0;
        year++;
      }
    }

    return data;
  }, [incomeSources, expenses, monthsToShow, startMonth, startYear]);

  const maxValue = Math.max(...monthlyData.map(d => Math.max(d.income, d.expenses)));
  const chartHeight = 300;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Monthly Cash Flow Comparison</h3>
          <p className="text-sm text-slate-600 mt-1">
            Track income vs expenses over time to identify trends
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div>
            <label className="text-sm font-medium text-slate-600 mr-2">Months to Show:</label>
            <select
              value={monthsToShow}
              onChange={(e) => setMonthsToShow(Number(e.target.value))}
              className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value={3}>3 Months</option>
              <option value={6}>6 Months</option>
              <option value={12}>12 Months</option>
            </select>
          </div>
          <button
            onClick={handlePrint}
            className="print:hidden flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Printer size={20} />
            Print Report
          </button>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <div className="print:hidden mb-6 relative" style={{ height: chartHeight }}>
          <div className="absolute inset-0 flex items-end justify-between gap-4">
            {monthlyData.map((data, index) => {
              const incomeHeight = (data.income / maxValue) * chartHeight;
              const expenseHeight = (data.expenses / maxValue) * chartHeight;

              return (
                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full flex justify-center gap-1 items-end">
                    <div
                      className="bg-green-500 hover:bg-green-600 transition-colors rounded-t relative group cursor-pointer"
                      style={{ width: '45%', height: `${incomeHeight}px`, minHeight: data.income > 0 ? '2px' : '0' }}
                    >
                      <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-slate-900 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        Income: {formatCurrency(data.income)}
                      </div>
                    </div>
                    <div
                      className="bg-red-500 hover:bg-red-600 transition-colors rounded-t relative group cursor-pointer"
                      style={{ width: '45%', height: `${expenseHeight}px`, minHeight: data.expenses > 0 ? '2px' : '0' }}
                    >
                      <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-slate-900 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        Expenses: {formatCurrency(data.expenses)}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 text-center font-medium">{data.monthName}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="print:hidden flex items-center justify-center gap-6 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span className="text-sm text-slate-600">Income</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded"></div>
            <span className="text-sm text-slate-600">Expenses</span>
          </div>
        </div>

        <h4 className="print:block hidden text-lg font-bold text-slate-900 mb-4">Monthly Cash Flow Data</h4>

        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Month</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Income</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Expenses</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Net Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {monthlyData.map((data, index) => (
                <tr key={index} className="hover:bg-slate-100">
                  <td className="px-4 py-3 text-sm text-slate-900">{data.monthName}</td>
                  <td className="px-4 py-3 text-sm text-green-600 text-right font-medium">
                    {formatCurrency(data.income)}
                  </td>
                  <td className="px-4 py-3 text-sm text-red-600 text-right font-medium">
                    {formatCurrency(data.expenses)}
                  </td>
                  <td className={`px-4 py-3 text-sm text-right font-bold ${
                    data.netAmount >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formatCurrency(data.netAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-bold">
              <tr>
                <td className="px-4 py-3 text-sm text-slate-900">Total</td>
                <td className="px-4 py-3 text-sm text-green-600 text-right">
                  {formatCurrency(monthlyData.reduce((sum, d) => sum + d.income, 0))}
                </td>
                <td className="px-4 py-3 text-sm text-red-600 text-right">
                  {formatCurrency(monthlyData.reduce((sum, d) => sum + d.expenses, 0))}
                </td>
                <td className={`px-4 py-3 text-sm text-right ${
                  monthlyData.reduce((sum, d) => sum + d.netAmount, 0) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {formatCurrency(monthlyData.reduce((sum, d) => sum + d.netAmount, 0))}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
