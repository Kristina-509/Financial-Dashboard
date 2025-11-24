import { useState, useMemo } from 'react';
import { ArrowLeft, CheckCircle, AlertCircle, Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatCurrency } from '../lib/utils';

interface BudgetVsActualReportProps {
  onBack?: () => void;
}

export function BudgetVsActualReport({ onBack }: BudgetVsActualReportProps) {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { expenses } = useExpenses();

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const reportData = useMemo(() => {
    const monthStart = new Date(selectedYear, selectedMonth, 1);
    const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);

    const categoryData: {
      [category: string]: {
        budgeted: number;
        actual: number;
        variance: number;
        percentUsed: number;
        expenses: typeof expenses;
      }
    } = {};

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      const startDate = expense.start_date ? new Date(expense.start_date) : null;
      const endDate = expense.end_date ? new Date(expense.end_date) : null;
      const category = expense.category || 'Uncategorized';

      let isInMonth = false;
      let budgetedAmount = 0;

      if (frequency === 'monthly') {
        if (startDate && startDate <= monthEnd) {
          if (!endDate || endDate >= monthStart) {
            isInMonth = true;
            budgetedAmount = Number(expense.amount);
          }
        }
      } else if (frequency === 'weekly') {
        if (startDate && startDate <= monthEnd) {
          if (!endDate || endDate >= monthStart) {
            isInMonth = true;
            const weeksInMonth = 4.33;
            budgetedAmount = Number(expense.amount) * weeksInMonth;
          }
        }
      } else if (frequency === 'yearly') {
        if (expense.due_date) {
          const dueDate = new Date(expense.due_date);
          if (dueDate.getMonth() === selectedMonth && selectedYear >= dueDate.getFullYear()) {
            if (!endDate || selectedYear <= endDate.getFullYear()) {
              isInMonth = true;
              budgetedAmount = Number(expense.amount);
            }
          }
        }
      } else if (frequency === 'one-time') {
        if (expense.due_date) {
          const dueDate = new Date(expense.due_date);
          if (dueDate.getMonth() === selectedMonth && dueDate.getFullYear() === selectedYear) {
            isInMonth = true;
            budgetedAmount = Number(expense.amount);
          }
        }
      }

      if (isInMonth) {
        if (!categoryData[category]) {
          categoryData[category] = {
            budgeted: 0,
            actual: 0,
            variance: 0,
            percentUsed: 0,
            expenses: []
          };
        }

        categoryData[category].budgeted += budgetedAmount;
        categoryData[category].actual += Number(expense.amount_paid || 0);
        categoryData[category].expenses.push(expense);
      }
    });

    const categories = Object.keys(categoryData).map(category => {
      const data = categoryData[category];
      data.variance = data.actual - data.budgeted;
      data.percentUsed = data.budgeted > 0 ? (data.actual / data.budgeted) * 100 : 0;
      return {
        category,
        ...data
      };
    }).sort((a, b) => b.budgeted - a.budgeted);

    const totalBudgeted = categories.reduce((sum, c) => sum + c.budgeted, 0);
    const totalActual = categories.reduce((sum, c) => sum + c.actual, 0);
    const totalVariance = totalActual - totalBudgeted;
    const overallPercent = totalBudgeted > 0 ? (totalActual / totalBudgeted) * 100 : 0;

    return {
      categories,
      totalBudgeted,
      totalActual,
      totalVariance,
      overallPercent
    };
  }, [expenses, selectedMonth, selectedYear]);

  const handlePrint = () => {
    window.print();
  };

  const categoriesOverBudget = reportData.categories.filter(c => c.variance > 0).length;
  const categoriesUnderBudget = reportData.categories.filter(c => c.variance < 0).length;
  const categoriesOnTrack = reportData.categories.filter(c => c.variance === 0).length;

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Budget vs Actual Report</h1>
        <p className="text-lg text-slate-600 mt-2">{months[selectedMonth]} {selectedYear}</p>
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
                <span className="font-medium">Back to Reports</span>
              </button>
            )}
            <div>
              <h3 className="text-xl font-bold text-slate-900">Budget vs Actual Report</h3>
              <p className="text-sm text-gray-300 mt-1">
                Compare your planned budget to actual spending by category
              </p>
            </div>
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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Total Budgeted</div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(reportData.totalBudgeted)}</div>
        </div>
        <div className="bg-white border-2 border-blue-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Total Actual</div>
          <div className="text-2xl font-bold text-blue-600">{formatCurrency(reportData.totalActual)}</div>
        </div>
        <div className={`bg-white border-2 rounded-lg p-4 ${
          reportData.totalVariance > 0 ? 'border-red-200' : 'border-green-200'
        }`}>
          <div className="text-sm text-slate-600 mb-1">Variance</div>
          <div className={`text-2xl font-bold ${
            reportData.totalVariance > 0 ? 'text-red-600' : 'text-green-600'
          }`}>
            {reportData.totalVariance > 0 ? '+' : ''}{formatCurrency(reportData.totalVariance)}
          </div>
        </div>
        <div className="bg-white border-2 border-purple-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Budget Used</div>
          <div className={`text-2xl font-bold ${
            reportData.overallPercent > 100 ? 'text-red-600' :
            reportData.overallPercent > 90 ? 'text-yellow-600' :
            'text-green-600'
          }`}>
            {reportData.overallPercent.toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border-2 border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="text-red-600" size={20} />
            <div className="text-sm text-slate-600">Over Budget</div>
          </div>
          <div className="text-2xl font-bold text-red-600">{categoriesOverBudget}</div>
          <div className="text-xs text-slate-500 mt-1">categories</div>
        </div>
        <div className="bg-white border-2 border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="text-green-600" size={20} />
            <div className="text-sm text-slate-600">Under Budget</div>
          </div>
          <div className="text-2xl font-bold text-green-600">{categoriesUnderBudget}</div>
          <div className="text-xs text-slate-500 mt-1">categories</div>
        </div>
        <div className="bg-white border-2 border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="text-blue-600" size={20} />
            <div className="text-sm text-slate-600">On Track</div>
          </div>
          <div className="text-2xl font-bold text-blue-600">{categoriesOnTrack}</div>
          <div className="text-xs text-slate-500 mt-1">categories</div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Budget vs Actual by Category</h4>

        {reportData.categories.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            No expenses found for the selected period
          </div>
        ) : (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="min-w-full">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Category</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Budgeted</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Actual</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Variance</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">% Used</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {reportData.categories.map((category, index) => (
                  <tr key={index} className="hover:bg-slate-100">
                    <td className="px-4 py-3 text-sm text-slate-900 font-medium">{category.category}</td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">
                      {formatCurrency(category.budgeted)}
                    </td>
                    <td className="px-4 py-3 text-sm text-blue-600 text-right font-medium">
                      {formatCurrency(category.actual)}
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-bold ${
                      category.variance > 0 ? 'text-red-600' :
                      category.variance < 0 ? 'text-green-600' :
                      'text-slate-600'
                    }`}>
                      {category.variance > 0 ? '+' : ''}{formatCurrency(category.variance)}
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-semibold ${
                      category.percentUsed > 100 ? 'text-red-600' :
                      category.percentUsed > 90 ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>
                      {category.percentUsed.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-center">
                      {category.variance > 0 ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                          Over
                        </span>
                      ) : category.variance < 0 ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                          Under
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                          On Track
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td className="px-4 py-3 text-sm text-slate-900">TOTAL</td>
                  <td className="px-4 py-3 text-sm text-slate-900 text-right">
                    {formatCurrency(reportData.totalBudgeted)}
                  </td>
                  <td className="px-4 py-3 text-sm text-blue-600 text-right">
                    {formatCurrency(reportData.totalActual)}
                  </td>
                  <td className={`px-4 py-3 text-sm text-right ${
                    reportData.totalVariance > 0 ? 'text-red-600' : 'text-green-600'
                  }`}>
                    {reportData.totalVariance > 0 ? '+' : ''}{formatCurrency(reportData.totalVariance)}
                  </td>
                  <td className={`px-4 py-3 text-sm text-right ${
                    reportData.overallPercent > 100 ? 'text-red-600' :
                    reportData.overallPercent > 90 ? 'text-yellow-600' :
                    'text-green-600'
                  }`}>
                    {reportData.overallPercent.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3"></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
          <h5 className="font-semibold text-blue-900 mb-2">Understanding Your Budget Performance</h5>
          <div className="space-y-1 text-sm text-blue-800">
            <p><strong>Under Budget:</strong> You spent less than planned - consider reallocating savings</p>
            <p><strong>On Track:</strong> Your actual spending matches your budget</p>
            <p><strong>Over Budget:</strong> You spent more than planned - review expenses in this category</p>
          </div>
        </div>
      </div>
    </div>
  );
}
