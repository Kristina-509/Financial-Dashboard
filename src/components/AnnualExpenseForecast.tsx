import { useState, useMemo } from 'react';
import { ArrowLeft, TrendingUp, Printer, Calendar } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatCurrency } from '../lib/utils';

interface AnnualExpenseForecastProps {
  onBack?: () => void;
}

export function AnnualExpenseForecast({ onBack }: AnnualExpenseForecastProps) {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const { expenses } = useExpenses();

  const forecastData = useMemo(() => {
    const yearStart = new Date(selectedYear, 0, 1);
    const yearEnd = new Date(selectedYear, 11, 31);

    const categoryTotals: { [category: string]: number } = {};
    const frequencyTotals: { [frequency: string]: number } = {};
    const monthlyBreakdown: { [month: number]: number } = {};

    for (let i = 0; i < 12; i++) {
      monthlyBreakdown[i] = 0;
    }

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      const category = expense.category || 'Uncategorized';
      const amount = Number(expense.amount);

      if (!frequency) return;

      if (frequency === 'monthly') {
        if (!expense.start_date) return;

        const startDate = new Date(expense.start_date);
        let monthsActive = 12;

        if (startDate.getFullYear() === selectedYear && startDate.getMonth() > 0) {
          monthsActive = 12 - startDate.getMonth();
        } else if (startDate.getFullYear() > selectedYear) {
          return;
        }

        if (expense.end_date) {
          const endDate = new Date(expense.end_date);
          if (endDate.getFullYear() < selectedYear) {
            return;
          }
          if (endDate.getFullYear() === selectedYear) {
            monthsActive = Math.min(monthsActive, endDate.getMonth() + 1);
          }
        }

        const annualAmount = amount * monthsActive;
        categoryTotals[category] = (categoryTotals[category] || 0) + annualAmount;
        frequencyTotals['Monthly'] = (frequencyTotals['Monthly'] || 0) + annualAmount;

        for (let month = 0; month < 12; month++) {
          const monthDate = new Date(selectedYear, month, 1);
          if (startDate <= monthDate) {
            if (!expense.end_date || new Date(expense.end_date) >= monthDate) {
              monthlyBreakdown[month] += amount;
            }
          }
        }
      } else if (frequency === 'weekly') {
        if (!expense.start_date) return;

        const startDate = new Date(expense.start_date);
        if (startDate.getFullYear() > selectedYear) return;

        const weeksPerYear = 52;
        let weeksActive = weeksPerYear;

        if (startDate.getFullYear() === selectedYear) {
          const dayOfYear = Math.floor((startDate.getTime() - new Date(selectedYear, 0, 1).getTime()) / (1000 * 60 * 60 * 24));
          weeksActive = Math.ceil((365 - dayOfYear) / 7);
        }

        if (expense.end_date) {
          const endDate = new Date(expense.end_date);
          if (endDate.getFullYear() < selectedYear) return;
          if (endDate.getFullYear() === selectedYear) {
            const dayOfYear = Math.floor((endDate.getTime() - new Date(selectedYear, 0, 1).getTime()) / (1000 * 60 * 60 * 24));
            weeksActive = Math.min(weeksActive, Math.ceil(dayOfYear / 7));
          }
        }

        const annualAmount = amount * weeksActive;
        categoryTotals[category] = (categoryTotals[category] || 0) + annualAmount;
        frequencyTotals['Weekly'] = (frequencyTotals['Weekly'] || 0) + annualAmount;

        for (let month = 0; month < 12; month++) {
          const monthDate = new Date(selectedYear, month, 1);
          if (startDate <= monthDate) {
            if (!expense.end_date || new Date(expense.end_date) >= monthDate) {
              monthlyBreakdown[month] += amount * 4.33;
            }
          }
        }
      } else if (frequency === 'yearly') {
        if (!expense.due_date) return;

        const dueDate = new Date(expense.due_date);
        const dueMonth = dueDate.getMonth();

        if (expense.end_date) {
          const endDate = new Date(expense.end_date);
          if (endDate.getFullYear() < selectedYear) return;
        }

        if (dueDate.getFullYear() <= selectedYear) {
          categoryTotals[category] = (categoryTotals[category] || 0) + amount;
          frequencyTotals['Yearly'] = (frequencyTotals['Yearly'] || 0) + amount;
          monthlyBreakdown[dueMonth] += amount;
        }
      } else if (frequency === 'one-time') {
        if (!expense.due_date) return;

        const dueDate = new Date(expense.due_date);

        if (dueDate.getFullYear() === selectedYear) {
          categoryTotals[category] = (categoryTotals[category] || 0) + amount;
          frequencyTotals['One-time'] = (frequencyTotals['One-time'] || 0) + amount;
          monthlyBreakdown[dueDate.getMonth()] += amount;
        }
      }
    });

    const categories = Object.keys(categoryTotals)
      .map(category => ({
        category,
        amount: categoryTotals[category],
        percentage: 0
      }))
      .sort((a, b) => b.amount - a.amount);

    const totalAnnual = categories.reduce((sum, c) => sum + c.amount, 0);
    categories.forEach(c => {
      c.percentage = totalAnnual > 0 ? (c.amount / totalAnnual) * 100 : 0;
    });

    const frequencies = Object.keys(frequencyTotals)
      .map(frequency => ({
        frequency,
        amount: frequencyTotals[frequency],
        percentage: totalAnnual > 0 ? (frequencyTotals[frequency] / totalAnnual) * 100 : 0
      }))
      .sort((a, b) => b.amount - a.amount);

    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const monthlyData = months.map((month, index) => ({
      month,
      amount: monthlyBreakdown[index] || 0
    }));

    const avgMonthly = totalAnnual / 12;
    const highestMonth = monthlyData.reduce((max, m) => m.amount > max.amount ? m : max, monthlyData[0]);
    const lowestMonth = monthlyData.reduce((min, m) => m.amount < min.amount ? m : min, monthlyData[0]);

    return {
      categories,
      frequencies,
      monthlyData,
      totalAnnual,
      avgMonthly,
      highestMonth,
      lowestMonth
    };
  }, [expenses, selectedYear]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Annual Expense Forecast</h1>
        <p className="text-lg text-slate-600 mt-2">{selectedYear}</p>
      </div>

      <div className="print:hidden bg-black rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {onBack && (
              <button
                onClick={onBack}
                className="flex items-center gap-2 text-slate-900 hover:text-gray-300 transition-colors"
              >
                <ArrowLeft size={20} />
                <span className="font-medium">Back to Analysis</span>
              </button>
            )}
            <div>
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp size={24} />
                Annual Expense Forecast
              </h3>
              <p className="text-sm text-gray-300 mt-1">
                Project total yearly costs based on current spending patterns
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div>
              <label className="text-sm font-medium text-slate-900 mr-2">Year:</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                {[selectedYear - 1, selectedYear, selectedYear + 1, selectedYear + 2].map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Printer size={20} />
              Print
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border-2 border-blue-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Total Annual Forecast</div>
          <div className="text-2xl font-bold text-blue-600">{formatCurrency(forecastData.totalAnnual)}</div>
        </div>
        <div className="bg-white border-2 border-green-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Average Monthly</div>
          <div className="text-2xl font-bold text-green-600">{formatCurrency(forecastData.avgMonthly)}</div>
        </div>
        <div className="bg-white border-2 border-red-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Highest Month</div>
          <div className="text-2xl font-bold text-red-600">{formatCurrency(forecastData.highestMonth.amount)}</div>
          <div className="text-xs text-slate-500 mt-1">{forecastData.highestMonth.month}</div>
        </div>
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Lowest Month</div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(forecastData.lowestMonth.amount)}</div>
          <div className="text-xs text-slate-500 mt-1">{forecastData.lowestMonth.month}</div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Forecast by Category</h4>

        {forecastData.categories.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            No expense data available for {selectedYear}
          </div>
        ) : (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="min-w-full">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Category</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Annual Total</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Monthly Average</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">% of Total</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Distribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {forecastData.categories.map((category, index) => (
                  <tr key={index} className="hover:bg-slate-100">
                    <td className="px-4 py-3 text-sm text-slate-900 font-medium">{category.category}</td>
                    <td className="px-4 py-3 text-sm text-blue-600 text-right font-bold">
                      {formatCurrency(category.amount)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">
                      {formatCurrency(category.amount / 12)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right font-semibold">
                      {category.percentage.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full"
                          style={{ width: `${category.percentage}%` }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td className="px-4 py-3 text-sm text-slate-900">TOTAL</td>
                  <td className="px-4 py-3 text-sm text-blue-600 text-right">
                    {formatCurrency(forecastData.totalAnnual)}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-900 text-right">
                    {formatCurrency(forecastData.avgMonthly)}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-900 text-right">100.0%</td>
                  <td className="px-4 py-3"></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Forecast by Frequency</h4>

        <div className="overflow-x-auto print:overflow-visible">
          <table className="min-w-full">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Frequency</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Annual Total</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">% of Total</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Distribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {forecastData.frequencies.map((freq, index) => (
                <tr key={index} className="hover:bg-slate-100">
                  <td className="px-4 py-3 text-sm text-slate-900 font-medium">{freq.frequency}</td>
                  <td className="px-4 py-3 text-sm text-green-600 text-right font-bold">
                    {formatCurrency(freq.amount)}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-900 text-right font-semibold">
                    {freq.percentage.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full"
                        style={{ width: `${freq.percentage}%` }}
                      ></div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Monthly Breakdown</h4>

        <div className="overflow-x-auto print:overflow-visible">
          <table className="min-w-full">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Month</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Projected Expenses</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">vs Average</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Distribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {forecastData.monthlyData.map((month, index) => {
                const variance = month.amount - forecastData.avgMonthly;
                const percentOfAvg = forecastData.avgMonthly > 0 ? (month.amount / forecastData.avgMonthly) * 100 : 0;

                return (
                  <tr key={index} className="hover:bg-slate-100">
                    <td className="px-4 py-3 text-sm text-slate-900 font-medium">{month.month}</td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right font-bold">
                      {formatCurrency(month.amount)}
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-semibold ${
                      variance > 0 ? 'text-red-600' : variance < 0 ? 'text-green-600' : 'text-slate-600'
                    }`}>
                      {variance > 0 ? '+' : ''}{formatCurrency(variance)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            month.amount > forecastData.avgMonthly ? 'bg-red-500' : 'bg-blue-500'
                          }`}
                          style={{ width: `${Math.min(percentOfAvg, 100)}%` }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
        <h5 className="font-semibold text-blue-900 mb-2">Forecast Notes</h5>
        <div className="space-y-1 text-sm text-blue-800">
          <p>This forecast is based on your current recurring expenses and known one-time expenses for {selectedYear}.</p>
          <p>Actual expenses may vary based on changes to your budget, new expenses, or cancelled subscriptions.</p>
          <p>Review this forecast quarterly to ensure accuracy and adjust your budget as needed.</p>
        </div>
      </div>
    </div>
  );
}
