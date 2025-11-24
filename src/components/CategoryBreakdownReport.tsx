import { useState, useMemo } from 'react';
import { Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { getExpenseOccurrencesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

export function CategoryBreakdownReport() {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { expenses } = useExpenses();

  const categoryData = useMemo(() => {
    const categoryTotals: { [key: string]: number } = {};

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      const startDate = expense.start_date ? new Date(expense.start_date + 'T00:00:00') : null;
      const endDate = expense.end_date ? new Date(expense.end_date + 'T00:00:00') : null;
      const monthStart = new Date(selectedYear, selectedMonth, 1);
      const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);

      let amount = 0;

      if (frequency === 'monthly') {
        if (startDate && startDate > monthEnd) return;
        if (endDate && endDate < monthStart) return;
        amount = Number(expense.amount);
      } else if (frequency === 'yearly') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === selectedMonth) {
          if (endDate && selectedYear > endDate.getFullYear()) return;
          if (selectedYear >= dueDate.getFullYear()) {
            amount = Number(expense.amount);
          }
        }
      } else if (frequency === 'weekly') {
        const occurrences = getExpenseOccurrencesForMonth(expense, selectedYear, selectedMonth);
        amount = Number(expense.amount) * occurrences.length;
      } else if (frequency === 'one-time') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === selectedMonth && dueDate.getFullYear() === selectedYear) {
          amount = Number(expense.amount);
        }
      }

      if (amount > 0) {
        const category = expense.category || 'Uncategorized';
        categoryTotals[category] = (categoryTotals[category] || 0) + amount;
      }
    });

    const total = Object.values(categoryTotals).reduce((sum, val) => sum + val, 0);

    return Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: total > 0 ? (amount / total) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses, selectedMonth, selectedYear]);

  const totalExpenses = categoryData.reduce((sum, cat) => sum + cat.amount, 0);

  const colors = [
    'bg-blue-500',
    'bg-green-500',
    'bg-yellow-500',
    'bg-red-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-teal-500',
    'bg-orange-500',
    'bg-cyan-500',
  ];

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
          <h3 className="text-xl font-bold text-slate-900">Category Breakdown</h3>
          <p className="text-sm text-slate-600 mt-1">
            Visual breakdown showing percentage of budget per category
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

      {categoryData.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 rounded-lg p-12 text-center">
          <p className="text-slate-500">No expenses found for the selected period</p>
        </div>
      ) : (
        <>
          <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
            <div className="flex items-center justify-center mb-6">
              <div className="relative" style={{ width: '300px', height: '300px' }}>
                <svg viewBox="0 0 200 200" className="transform -rotate-90">
                  {(() => {
                    let currentAngle = 0;
                    return categoryData.map((cat, index) => {
                      const percentage = cat.percentage;
                      const angle = (percentage / 100) * 360;
                      const startAngle = currentAngle;
                      currentAngle += angle;

                      const startRad = (startAngle * Math.PI) / 180;
                      const endRad = (currentAngle * Math.PI) / 180;

                      const x1 = 100 + 90 * Math.cos(startRad);
                      const y1 = 100 + 90 * Math.sin(startRad);
                      const x2 = 100 + 90 * Math.cos(endRad);
                      const y2 = 100 + 90 * Math.sin(endRad);

                      const largeArc = angle > 180 ? 1 : 0;

                      const pathData = `M 100 100 L ${x1} ${y1} A 90 90 0 ${largeArc} 1 ${x2} ${y2} Z`;

                      return (
                        <path
                          key={index}
                          d={pathData}
                          className={colors[index % colors.length]}
                          fill="currentColor"
                        />
                      );
                    });
                  })()}
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-slate-900">
                      {formatCurrency(totalExpenses)}
                    </div>
                    <div className="text-sm text-slate-600">Total</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {categoryData.map((cat, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className={`w-4 h-4 rounded ${colors[index % colors.length]}`}></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">{cat.category}</div>
                    <div className="text-xs text-slate-600">{cat.percentage.toFixed(1)}%</div>
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {formatCurrency(cat.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
            <h4 className="text-lg font-semibold text-slate-900 mb-4">Category Details</h4>
            <div className="overflow-x-auto print:overflow-visible print:overflow-visible">
              <table className="min-w-full">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Category</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Amount</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Percentage</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Visual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {categoryData.map((cat, index) => (
                    <tr key={index} className="hover:bg-slate-100">
                      <td className="px-4 py-3 text-sm text-slate-900 font-medium flex items-center gap-2">
                        <div className={`w-3 h-3 rounded ${colors[index % colors.length]}`}></div>
                        {cat.category}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right font-medium">
                        {formatCurrency(cat.amount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right">
                        {cat.percentage.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${colors[index % colors.length]}`}
                            style={{ width: `${cat.percentage}%` }}
                          ></div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100 font-bold">
                  <tr>
                    <td className="px-4 py-3 text-sm text-slate-900">Total</td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">
                      {formatCurrency(totalExpenses)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">100.0%</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
