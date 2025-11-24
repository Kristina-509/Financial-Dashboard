import { useState, useMemo } from 'react';
import { Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { useCategories } from '../hooks/useCategories';
import { getExpenseOccurrencesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

export function ExpenseTrendsReport() {
  const currentDate = new Date();
  const [monthsToShow, setMonthsToShow] = useState(6);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [startMonth, setStartMonth] = useState(currentDate.getMonth() - 5);
  const [startYear, setStartYear] = useState(currentDate.getFullYear());

  const { expenses } = useExpenses();
  const { categories: billCategories } = useCategories('bill');
  const { categories: livingCategories } = useCategories('living');

  const allCategories = useMemo(() => {
    const cats = new Set<string>();
    [...billCategories, ...livingCategories].forEach(c => cats.add(c.name));
    expenses.forEach(e => {
      if (e.category) cats.add(e.category);
    });
    return Array.from(cats).sort();
  }, [billCategories, livingCategories, expenses]);

  const calculateCategoryExpense = (category: string, year: number, month: number): number => {
    let total = 0;

    const filteredExpenses = category === 'all'
      ? expenses
      : expenses.filter(e => e.category === category);

    filteredExpenses.forEach(expense => {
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

      const amount = calculateCategoryExpense(selectedCategory, year, month);

      data.push({
        year,
        month,
        monthName: new Date(year, month, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        amount,
      });

      month++;
      if (month > 11) {
        month = 0;
        year++;
      }
    }

    return data;
  }, [expenses, monthsToShow, startMonth, startYear, selectedCategory]);

  const maxValue = Math.max(...monthlyData.map(d => d.amount), 1);
  const minValue = Math.min(...monthlyData.map(d => d.amount));
  const avgValue = monthlyData.reduce((sum, d) => sum + d.amount, 0) / monthlyData.length;
  const chartHeight = 300;

  const percentageChange = monthlyData.length >= 2
    ? ((monthlyData[monthlyData.length - 1].amount - monthlyData[0].amount) / monthlyData[0].amount) * 100
    : 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Expense Trend Analysis</h3>
          <p className="text-sm text-slate-600 mt-1">
            Track how spending changes over time by category
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div>
            <label className="text-sm font-medium text-slate-600 mr-2">Category:</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="all">All Categories</option>
              {allCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-600 mr-2">Months:</label>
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

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Average</div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(avgValue)}</div>
        </div>
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Highest</div>
          <div className="text-2xl font-bold text-red-600">{formatCurrency(maxValue)}</div>
        </div>
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Lowest</div>
          <div className="text-2xl font-bold text-green-600">{formatCurrency(minValue)}</div>
        </div>
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Trend</div>
          <div className={`text-2xl font-bold ${percentageChange >= 0 ? 'text-red-600' : 'text-green-600'}`}>
            {percentageChange >= 0 ? '+' : ''}{percentageChange.toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="print:block hidden text-lg font-bold text-slate-900 mb-4">Expense Trend Data</h4>
        <div className="print:hidden mb-6 relative" style={{ height: chartHeight }}>
          <div className="absolute inset-0 flex items-end justify-between gap-2">
            {monthlyData.map((data, index) => {
              const barHeight = (data.amount / maxValue) * chartHeight;

              return (
                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    className="w-full bg-blue-500 hover:bg-blue-600 transition-colors rounded-t relative group cursor-pointer"
                    style={{ height: `${barHeight}px`, minHeight: data.amount > 0 ? '2px' : '0' }}
                  >
                    <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-slate-900 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                      {formatCurrency(data.amount)}
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 text-center font-medium">{data.monthName}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto print:overflow-visible mt-6">
          <table className="min-w-full">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Month</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Amount</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Change from Previous</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {monthlyData.map((data, index) => {
                const prevAmount = index > 0 ? monthlyData[index - 1].amount : data.amount;
                const change = data.amount - prevAmount;
                const changePercent = prevAmount > 0 ? (change / prevAmount) * 100 : 0;

                return (
                  <tr key={index} className="hover:bg-slate-100">
                    <td className="px-4 py-3 text-sm text-slate-900">{data.monthName}</td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right font-medium">
                      {formatCurrency(data.amount)}
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-medium ${
                      index === 0 ? 'text-gray-400' : change > 0 ? 'text-red-600' : change < 0 ? 'text-green-600' : 'text-slate-600'
                    }`}>
                      {index === 0 ? '-' : `${change >= 0 ? '+' : ''}${formatCurrency(change)} (${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(1)}%)`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
