import { useState, useMemo } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { useOwners } from '../hooks/useOwners';
import { getExpenseOccurrencesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

interface SpendingByOwnerReportProps {
  onBack?: () => void;
}

export function SpendingByOwnerReport({ onBack }: SpendingByOwnerReportProps) {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { expenses } = useExpenses();
  const { owners: billOwners } = useOwners('bill');
  const { owners: livingOwners } = useOwners('living');
  const { owners: needsWantsOwners } = useOwners('needs_wants');

  const allOwners = useMemo(() => {
    const ownerSet = new Set<string>();
    [...billOwners, ...livingOwners, ...needsWantsOwners].forEach(o => ownerSet.add(o.name));
    return Array.from(ownerSet).sort();
  }, [billOwners, livingOwners, needsWantsOwners]);

  const handlePrint = () => {
    window.print();
  };

  const calculateExpenseAmount = (expense: any, year: number, month: number): number => {
    const frequency = expense.frequency?.toLowerCase();
    const startDate = expense.start_date ? new Date(expense.start_date + 'T00:00:00') : null;
    const endDate = expense.end_date ? new Date(expense.end_date + 'T00:00:00') : null;
    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month + 1, 0);

    if (frequency === 'monthly') {
      if (startDate && startDate > monthEnd) return 0;
      if (endDate && endDate < monthStart) return 0;
      return Number(expense.amount);
    } else if (frequency === 'yearly') {
      if (!expense.due_date) return 0;
      const dueDate = new Date(expense.due_date + 'T00:00:00');
      if (dueDate.getMonth() === month) {
        if (endDate && year > endDate.getFullYear()) return 0;
        if (year >= dueDate.getFullYear()) {
          return Number(expense.amount);
        }
      }
    } else if (frequency === 'weekly') {
      const occurrences = getExpenseOccurrencesForMonth(expense, year, month);
      return Number(expense.amount) * occurrences.length;
    } else if (frequency === 'one-time') {
      if (!expense.due_date) return 0;
      const dueDate = new Date(expense.due_date + 'T00:00:00');
      if (dueDate.getMonth() === month && dueDate.getFullYear() === year) {
        return Number(expense.amount);
      }
    }
    return 0;
  };

  const ownerData = useMemo(() => {
    const ownerTotals: { [key: string]: { total: number; expenses: Array<{ name: string; amount: number; category: string }> } } = {};

    allOwners.forEach(owner => {
      ownerTotals[owner] = { total: 0, expenses: [] };
    });

    ownerTotals['Unassigned'] = { total: 0, expenses: [] };

    expenses.forEach(expense => {
      const amount = calculateExpenseAmount(expense, selectedYear, selectedMonth);
      if (amount > 0) {
        const owner = expense.owner || 'Unassigned';
        if (!ownerTotals[owner]) {
          ownerTotals[owner] = { total: 0, expenses: [] };
        }
        ownerTotals[owner].total += amount;
        ownerTotals[owner].expenses.push({
          name: expense.name,
          amount,
          category: expense.category || 'Uncategorized',
        });
      }
    });

    return Object.entries(ownerTotals)
      .map(([owner, data]) => ({
        owner,
        total: data.total,
        expenses: data.expenses.sort((a, b) => b.amount - a.amount),
        count: data.expenses.length,
      }))
      .filter(data => data.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [expenses, allOwners, selectedMonth, selectedYear]);

  const totalSpending = ownerData.reduce((sum, data) => sum + data.total, 0);

  const colors = [
    'bg-blue-500',
    'bg-green-500',
    'bg-purple-500',
    'bg-orange-500',
    'bg-pink-500',
    'bg-teal-500',
    'bg-red-500',
    'bg-yellow-500',
  ];

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const chartHeight = 300;
  const maxAmount = ownerData.length > 0 ? ownerData[0].total : 1;

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Spending by Owner Report</h1>
        <p className="text-lg text-slate-600 mt-2">{months[selectedMonth]} {selectedYear}</p>
      </div>
      {onBack && (
        <div className="print:hidden">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-900 hover:text-gray-300 transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="font-medium">Back to Reports</span>
          </button>
        </div>
      )}
      <div className="print:hidden flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Spending by Owner</h3>
          <p className="text-sm text-gray-300 mt-1">
            Track expenses by household member for shared finances
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div>
            <label className="text-sm font-medium text-slate-900 mr-2">Month:</label>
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
            <label className="text-sm font-medium text-slate-900 mr-2">Year:</label>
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
            className="flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Printer size={20} />
            Print Report
          </button>
        </div>
      </div>

      {ownerData.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 rounded-lg p-12 text-center">
          <p className="text-slate-500">No expenses found for the selected period</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
              <div className="text-sm text-slate-600 mb-1">Total Spending</div>
              <div className="text-2xl font-bold text-slate-900">{formatCurrency(totalSpending)}</div>
            </div>
            <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
              <div className="text-sm text-slate-600 mb-1">Number of Owners</div>
              <div className="text-2xl font-bold text-slate-900">{ownerData.length}</div>
            </div>
            <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
              <div className="text-sm text-slate-600 mb-1">Average per Owner</div>
              <div className="text-2xl font-bold text-slate-900">
                {formatCurrency(totalSpending / ownerData.length)}
              </div>
            </div>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
            <h4 className="text-lg font-semibold text-slate-900 mb-6">Spending by Owner</h4>
            <div className="print:hidden mb-6 relative" style={{ height: chartHeight }}>
              <div className="absolute inset-0 flex items-end justify-between gap-4">
                {ownerData.map((data, index) => {
                  const barHeight = (data.total / maxAmount) * chartHeight;
                  const percentage = (data.total / totalSpending) * 100;

                  return (
                    <div key={index} className="flex-1 flex flex-col items-center gap-2">
                      <div
                        className={`w-full ${colors[index % colors.length]} hover:opacity-80 transition-opacity rounded-t relative group cursor-pointer`}
                        style={{ height: `${barHeight}px`, minHeight: data.total > 0 ? '2px' : '0' }}
                      >
                        <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-slate-900 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                          {formatCurrency(data.total)} ({percentage.toFixed(1)}%)
                        </div>
                      </div>
                      <div className="text-xs text-slate-600 text-center font-medium max-w-full truncate px-1">
                        {data.owner}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ownerData.map((data, index) => (
              <div key={index} className="bg-white border-2 border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded ${colors[index % colors.length]}`}></div>
                    <h5 className="font-semibold text-slate-900 text-lg">{data.owner}</h5>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-slate-900">{formatCurrency(data.total)}</div>
                    <div className="text-sm text-slate-600">
                      {((data.total / totalSpending) * 100).toFixed(1)}% of total
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full ${colors[index % colors.length]}`}
                      style={{ width: `${(data.total / totalSpending) * 100}%` }}
                    ></div>
                  </div>
                </div>

                <div className="space-y-2 print:max-h-none print:overflow-visible max-h-64 overflow-y-auto">
                  <div className="text-sm font-medium text-slate-600 mb-2">
                    Expenses ({data.count})
                  </div>
                  {data.expenses.map((expense, expIndex) => (
                    <div key={expIndex} className="flex justify-between items-center p-2 bg-slate-50 rounded text-sm">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-slate-900 truncate">{expense.name}</div>
                        <div className="text-xs text-slate-600">{expense.category}</div>
                      </div>
                      <div className="font-bold text-slate-900 ml-2">
                        {formatCurrency(expense.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
            <h4 className="text-lg font-semibold text-slate-900 mb-4">Summary Table</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Owner</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Total Spending</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">% of Total</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Expense Count</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Average per Expense</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {ownerData.map((data, index) => (
                    <tr key={index} className="hover:bg-slate-100">
                      <td className="px-4 py-3 text-sm text-slate-900 font-medium flex items-center gap-2">
                        <div className={`w-3 h-3 rounded ${colors[index % colors.length]}`}></div>
                        {data.owner}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right font-medium">
                        {formatCurrency(data.total)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right">
                        {((data.total / totalSpending) * 100).toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right">
                        {data.count}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right">
                        {formatCurrency(data.total / data.count)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100 font-bold">
                  <tr>
                    <td className="px-4 py-3 text-sm text-slate-900">Total</td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">
                      {formatCurrency(totalSpending)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">100.0%</td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">
                      {ownerData.reduce((sum, d) => sum + d.count, 0)}
                    </td>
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
