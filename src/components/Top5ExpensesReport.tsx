import { useState, useMemo } from 'react';
import { Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { getExpenseOccurrencesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

export function Top5ExpensesReport() {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { expenses } = useExpenses();

  const expenseData = useMemo(() => {
    const expenseAmounts: Array<{
      id: number;
      name: string;
      category: string;
      amount: number;
      frequency: string;
      occurrences: number;
    }> = [];

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      const startDate = expense.start_date ? new Date(expense.start_date + 'T00:00:00') : null;
      const endDate = expense.end_date ? new Date(expense.end_date + 'T00:00:00') : null;
      const monthStart = new Date(selectedYear, selectedMonth, 1);
      const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);

      let amount = 0;
      let occurrences = 0;

      if (frequency === 'monthly') {
        if (startDate && startDate > monthEnd) return;
        if (endDate && endDate < monthStart) return;
        amount = Number(expense.amount);
        occurrences = 1;
      } else if (frequency === 'yearly') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === selectedMonth) {
          if (endDate && selectedYear > endDate.getFullYear()) return;
          if (selectedYear >= dueDate.getFullYear()) {
            amount = Number(expense.amount);
            occurrences = 1;
          }
        }
      } else if (frequency === 'weekly') {
        const weeklyOccurrences = getExpenseOccurrencesForMonth(expense, selectedYear, selectedMonth);
        occurrences = weeklyOccurrences.length;
        amount = Number(expense.amount) * occurrences;
      } else if (frequency === 'one-time') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === selectedMonth && dueDate.getFullYear() === selectedYear) {
          amount = Number(expense.amount);
          occurrences = 1;
        }
      }

      if (amount > 0) {
        expenseAmounts.push({
          id: expense.id,
          name: expense.name,
          category: expense.category || 'Uncategorized',
          amount,
          frequency: expense.frequency || 'Unknown',
          occurrences,
        });
      }
    });

    return expenseAmounts.sort((a, b) => b.amount - a.amount);
  }, [expenses, selectedMonth, selectedYear]);

  const top5 = expenseData.slice(0, 5);
  const totalExpenses = expenseData.reduce((sum, exp) => sum + exp.amount, 0);
  const top5Total = top5.reduce((sum, exp) => sum + exp.amount, 0);
  const top5Percentage = totalExpenses > 0 ? (top5Total / totalExpenses) * 100 : 0;

  const maxAmount = top5.length > 0 ? top5[0].amount : 1;

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Top 5 Expenses</h3>
          <p className="text-sm text-slate-600 mt-1">
            Identify your biggest spending areas to find optimization opportunities
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div>
            <label className="text-sm font-medium text-slate-600 mr-2">Month:</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              {months.map((month, index) => (
                <option key={index} value={index}>{month}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-600 mr-2">Year:</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              {[selectedYear - 1, selectedYear, selectedYear + 1].map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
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

      {expenseData.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 rounded-lg p-12 text-center">
          <p className="text-slate-500">No expenses found for the selected period</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
              <div className="text-sm text-slate-600 mb-1">Top 5 Total</div>
              <div className="text-2xl font-bold text-red-600">{formatCurrency(top5Total)}</div>
            </div>
            <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
              <div className="text-sm text-slate-600 mb-1">All Expenses</div>
              <div className="text-2xl font-bold text-slate-900">{formatCurrency(totalExpenses)}</div>
            </div>
            <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
              <div className="text-sm text-slate-600 mb-1">Top 5 of Total</div>
              <div className="text-2xl font-bold text-blue-600">{top5Percentage.toFixed(1)}%</div>
            </div>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
            <h4 className="text-lg font-semibold text-slate-900 mb-6">Top 5 Spending Areas</h4>
            <div className="space-y-4">
              {top5.map((expense, index) => {
                const percentage = (expense.amount / maxAmount) * 100;
                const colors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-blue-500', 'bg-slate-500'];

                return (
                  <div key={expense.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full ${colors[index]} flex items-center justify-center text-slate-900 font-bold text-sm`}>
                          {index + 1}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{expense.name}</div>
                          <div className="text-xs text-slate-600">
                            {expense.category} • {expense.frequency}
                            {expense.occurrences > 1 && ` • ${expense.occurrences}x`}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-slate-900">{formatCurrency(expense.amount)}</div>
                        <div className="text-xs text-slate-600">
                          {((expense.amount / totalExpenses) * 100).toFixed(1)}% of total
                        </div>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${colors[index]} transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
            <h4 className="text-lg font-semibold text-slate-900 mb-4">All Expenses Ranking</h4>
            <div className="overflow-x-auto print:overflow-visible print:overflow-visible">
              <table className="min-w-full">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Rank</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Expense</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Frequency</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Amount</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">% of Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {expenseData.map((expense, index) => (
                    <tr key={expense.id} className={`hover:bg-slate-100 ${index < 5 ? 'bg-yellow-50' : ''}`}>
                      <td className="px-4 py-3 text-sm text-slate-900 font-bold">
                        #{index + 1}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 font-medium">
                        {expense.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {expense.category}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {expense.frequency}
                        {expense.occurrences > 1 && ` (${expense.occurrences}x)`}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right font-medium">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right">
                        {((expense.amount / totalExpenses) * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
