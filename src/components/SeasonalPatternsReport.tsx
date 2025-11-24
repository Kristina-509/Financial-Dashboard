import { useMemo } from 'react';
import { Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { getExpenseOccurrencesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

export function SeasonalPatternsReport() {
  const currentYear = new Date().getFullYear();
  const { expenses } = useExpenses();

  const calculateMonthlyExpenses = (month: number): number => {
    let total = 0;

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      const startDate = expense.start_date ? new Date(expense.start_date + 'T00:00:00') : null;
      const endDate = expense.end_date ? new Date(expense.end_date + 'T00:00:00') : null;
      const monthStart = new Date(currentYear, month, 1);
      const monthEnd = new Date(currentYear, month + 1, 0);

      if (frequency === 'monthly') {
        if (startDate && startDate > monthEnd) return;
        if (endDate && endDate < monthStart) return;
        total += Number(expense.amount);
      } else if (frequency === 'yearly') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === month) {
          if (endDate && currentYear > endDate.getFullYear()) return;
          if (currentYear >= dueDate.getFullYear()) {
            total += Number(expense.amount);
          }
        }
      } else if (frequency === 'weekly') {
        const occurrences = getExpenseOccurrencesForMonth(expense, currentYear, month);
        total += Number(expense.amount) * occurrences.length;
      } else if (frequency === 'one-time') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === month && dueDate.getFullYear() === currentYear) {
          total += Number(expense.amount);
        }
      }
    });

    return total;
  };

  const monthlyData = useMemo(() => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    return months.map((name, index) => ({
      month: name,
      monthIndex: index,
      amount: calculateMonthlyExpenses(index),
    }));
  }, [expenses, currentYear]);

  const maxValue = Math.max(...monthlyData.map(d => d.amount), 1);
  const minValue = Math.min(...monthlyData.map(d => d.amount));
  const avgValue = monthlyData.reduce((sum, d) => sum + d.amount, 0) / 12;
  const totalYear = monthlyData.reduce((sum, d) => sum + d.amount, 0);

  const chartHeight = 300;

  const seasons = [
    {
      name: 'Winter (Dec-Feb)',
      months: [11, 0, 1],
      color: 'bg-blue-100 border-blue-300',
      textColor: 'text-blue-900',
    },
    {
      name: 'Spring (Mar-May)',
      months: [2, 3, 4],
      color: 'bg-green-100 border-green-300',
      textColor: 'text-green-900',
    },
    {
      name: 'Summer (Jun-Aug)',
      months: [5, 6, 7],
      color: 'bg-yellow-100 border-yellow-300',
      textColor: 'text-yellow-900',
    },
    {
      name: 'Fall (Sep-Nov)',
      months: [8, 9, 10],
      color: 'bg-orange-100 border-orange-300',
      textColor: 'text-orange-900',
    },
  ];

  const seasonalData = seasons.map(season => {
    const total = season.months.reduce((sum, monthIndex) => {
      return sum + monthlyData[monthIndex].amount;
    }, 0);
    const average = total / season.months.length;

    return {
      ...season,
      total,
      average,
    };
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Seasonal Spending Patterns</h3>
          <p className="text-sm text-slate-600 mt-1">
            Identify which months and seasons typically have higher or lower expenses
          </p>
        </div>
        <button
          onClick={handlePrint}
          className="print:hidden flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Printer size={20} />
          Print Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Monthly Average</div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(avgValue)}</div>
        </div>
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Highest Month</div>
          <div className="text-2xl font-bold text-red-600">{formatCurrency(maxValue)}</div>
          <div className="text-xs text-slate-500 mt-1">
            {monthlyData.find(d => d.amount === maxValue)?.month}
          </div>
        </div>
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Lowest Month</div>
          <div className="text-2xl font-bold text-green-600">{formatCurrency(minValue)}</div>
          <div className="text-xs text-slate-500 mt-1">
            {monthlyData.find(d => d.amount === minValue)?.month}
          </div>
        </div>
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Annual Total</div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(totalYear)}</div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Monthly Breakdown</h4>
        <div className="print:hidden mb-6 relative" style={{ height: chartHeight }}>
          <div className="absolute inset-0 flex items-end justify-between gap-1">
            {monthlyData.map((data, index) => {
              const barHeight = (data.amount / maxValue) * chartHeight;
              const isAboveAvg = data.amount > avgValue;

              return (
                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    className={`w-full ${
                      isAboveAvg ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-500 hover:bg-blue-600'
                    } transition-colors rounded-t relative group cursor-pointer`}
                    style={{ height: `${barHeight}px`, minHeight: data.amount > 0 ? '2px' : '0' }}
                  >
                    <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-slate-900 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                      {data.month}: {formatCurrency(data.amount)}
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 text-center font-medium">
                    {data.month.substring(0, 3)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="print:hidden flex items-center justify-center gap-6 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded"></div>
            <span className="text-sm text-slate-600">Below Average</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded"></div>
            <span className="text-sm text-slate-600">Above Average</span>
          </div>
        </div>

        <div className="print:block hidden">
          <h5 className="font-bold text-slate-900 mb-3">Monthly Data</h5>
          <table className="w-full">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-2 py-2 text-left text-xs font-semibold text-slate-600">Month</th>
                <th className="px-2 py-2 text-right text-xs font-semibold text-slate-600">Amount</th>
                <th className="px-2 py-2 text-right text-xs font-semibold text-slate-600">vs Average</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {monthlyData.map((data, index) => (
                <tr key={index}>
                  <td className="px-2 py-2 text-xs text-slate-900">{data.month}</td>
                  <td className="px-2 py-2 text-xs text-slate-900 text-right font-medium">
                    {formatCurrency(data.amount)}
                  </td>
                  <td className={`px-2 py-2 text-xs text-right font-semibold ${
                    data.amount > avgValue ? 'text-red-600' : 'text-blue-600'
                  }`}>
                    {data.amount > avgValue ? '+' : ''}
                    {formatCurrency(data.amount - avgValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Seasonal Analysis</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {seasonalData.map((season, index) => (
            <div
              key={index}
              className={`border-2 rounded-lg p-4 ${season.color}`}
            >
              <h5 className={`font-semibold mb-2 ${season.textColor}`}>{season.name}</h5>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Total:</span>
                  <span className={`text-sm font-bold ${season.textColor}`}>
                    {formatCurrency(season.total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Average:</span>
                  <span className={`text-sm font-bold ${season.textColor}`}>
                    {formatCurrency(season.average)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">vs Overall Avg:</span>
                  <span className={`text-sm font-bold ${
                    season.average > avgValue ? 'text-red-600' : 'text-green-600'
                  }`}>
                    {season.average > avgValue ? '+' : ''}
                    {formatCurrency(season.average - avgValue)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Monthly Details</h4>
        <div className="overflow-x-auto print:overflow-visible print:overflow-visible">
          <table className="min-w-full">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Month</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Amount</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">vs Average</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">% of Annual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {monthlyData.map((data, index) => {
                const vsAverage = data.amount - avgValue;
                const percentOfAnnual = (data.amount / totalYear) * 100;

                return (
                  <tr key={index} className="hover:bg-slate-100">
                    <td className="px-4 py-3 text-sm text-slate-900 font-medium">{data.month}</td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">
                      {formatCurrency(data.amount)}
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-medium ${
                      vsAverage > 0 ? 'text-red-600' : vsAverage < 0 ? 'text-green-600' : 'text-slate-600'
                    }`}>
                      {vsAverage >= 0 ? '+' : ''}{formatCurrency(vsAverage)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">
                      {percentOfAnnual.toFixed(1)}%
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
