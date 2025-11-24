import { useState, useMemo } from 'react';
import { Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { getExpenseOccurrencesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

export function VariableVsFixedReport() {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { expenses } = useExpenses();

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

  const { fixedTotal, variableTotal, fixedExpenses, variableExpenses } = useMemo(() => {
    let fixedTotal = 0;
    let variableTotal = 0;
    const fixedExpenses: Array<{ name: string; amount: number; category: string }> = [];
    const variableExpenses: Array<{ name: string; amount: number; category: string }> = [];

    expenses.forEach(expense => {
      const amount = calculateExpenseAmount(expense, selectedYear, selectedMonth);
      if (amount > 0) {
        const expenseData = {
          name: expense.name,
          amount,
          category: expense.category || 'Uncategorized',
        };

        if (expense.variable) {
          variableTotal += amount;
          variableExpenses.push(expenseData);
        } else {
          fixedTotal += amount;
          fixedExpenses.push(expenseData);
        }
      }
    });

    fixedExpenses.sort((a, b) => b.amount - a.amount);
    variableExpenses.sort((a, b) => b.amount - a.amount);

    return { fixedTotal, variableTotal, fixedExpenses, variableExpenses };
  }, [expenses, selectedMonth, selectedYear]);

  const totalExpenses = fixedTotal + variableTotal;
  const fixedPercentage = totalExpenses > 0 ? (fixedTotal / totalExpenses) * 100 : 0;
  const variablePercentage = totalExpenses > 0 ? (variableTotal / totalExpenses) * 100 : 0;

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
          <h3 className="text-xl font-bold text-slate-900">Variable vs Fixed Expenses</h3>
          <p className="text-sm text-slate-600 mt-1">
            Compare predictable fixed costs with variable spending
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border-2 border-blue-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Fixed Expenses</div>
          <div className="text-2xl font-bold text-blue-600">{formatCurrency(fixedTotal)}</div>
          <div className="text-sm text-slate-600 mt-1">{fixedPercentage.toFixed(1)}% of total</div>
        </div>
        <div className="bg-white border-2 border-orange-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Variable Expenses</div>
          <div className="text-2xl font-bold text-orange-600">{formatCurrency(variableTotal)}</div>
          <div className="text-sm text-slate-600 mt-1">{variablePercentage.toFixed(1)}% of total</div>
        </div>
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Total Expenses</div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(totalExpenses)}</div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Visual Comparison</h4>

        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-blue-600">Fixed</span>
              <span className="text-sm font-bold text-blue-600">{formatCurrency(fixedTotal)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-8">
              <div
                className="bg-blue-500 h-8 rounded-full flex items-center justify-end pr-3"
                style={{ width: `${fixedPercentage}%` }}
              >
                <span className="text-slate-900 text-sm font-bold">{fixedPercentage.toFixed(0)}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-orange-600">Variable</span>
              <span className="text-sm font-bold text-orange-600">{formatCurrency(variableTotal)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-8">
              <div
                className="bg-orange-500 h-8 rounded-full flex items-center justify-end pr-3"
                style={{ width: `${variablePercentage}%` }}
              >
                <span className="text-slate-900 text-sm font-bold">{variablePercentage.toFixed(0)}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <div>
            <h5 className="font-semibold text-blue-600 mb-3 flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded"></div>
              Fixed Expenses ({fixedExpenses.length})
            </h5>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {fixedExpenses.length === 0 ? (
                <p className="text-sm text-slate-500 italic">No fixed expenses</p>
              ) : (
                fixedExpenses.map((expense, index) => (
                  <div key={index} className="flex justify-between items-center p-2 bg-blue-50 rounded">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{expense.name}</div>
                      <div className="text-xs text-slate-600">{expense.category}</div>
                    </div>
                    <div className="text-sm font-bold text-blue-600 ml-2">
                      {formatCurrency(expense.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
            {fixedExpenses.length > 0 && (
              <div className="mt-3 pt-3 border-t border-blue-200">
                <div className="flex justify-between items-center font-bold">
                  <span className="text-sm text-blue-600">Subtotal</span>
                  <span className="text-blue-600">{formatCurrency(fixedTotal)}</span>
                </div>
              </div>
            )}
          </div>

          <div>
            <h5 className="font-semibold text-orange-600 mb-3 flex items-center gap-2">
              <div className="w-3 h-3 bg-orange-500 rounded"></div>
              Variable Expenses ({variableExpenses.length})
            </h5>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {variableExpenses.length === 0 ? (
                <p className="text-sm text-slate-500 italic">No variable expenses</p>
              ) : (
                variableExpenses.map((expense, index) => (
                  <div key={index} className="flex justify-between items-center p-2 bg-orange-50 rounded">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{expense.name}</div>
                      <div className="text-xs text-slate-600">{expense.category}</div>
                    </div>
                    <div className="text-sm font-bold text-orange-600 ml-2">
                      {formatCurrency(expense.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
            {variableExpenses.length > 0 && (
              <div className="mt-3 pt-3 border-t border-orange-200">
                <div className="flex justify-between items-center font-bold">
                  <span className="text-sm text-orange-600">Subtotal</span>
                  <span className="text-orange-600">{formatCurrency(variableTotal)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Insights</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
            <h5 className="font-semibold text-blue-900 mb-2">Fixed Expenses</h5>
            <p className="text-sm text-slate-600 mb-2">
              Predictable costs that remain consistent each month. These are your baseline expenses.
            </p>
            <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
              <li>Total: {formatCurrency(fixedTotal)}</li>
              <li>Count: {fixedExpenses.length} expense{fixedExpenses.length !== 1 ? 's' : ''}</li>
              <li>Average: {fixedExpenses.length > 0 ? formatCurrency(fixedTotal / fixedExpenses.length) : '$0.00'}</li>
            </ul>
          </div>
          <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-4">
            <h5 className="font-semibold text-orange-900 mb-2">Variable Expenses</h5>
            <p className="text-sm text-slate-600 mb-2">
              Costs that fluctuate month to month. These are your best opportunities for savings.
            </p>
            <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
              <li>Total: {formatCurrency(variableTotal)}</li>
              <li>Count: {variableExpenses.length} expense{variableExpenses.length !== 1 ? 's' : ''}</li>
              <li>Average: {variableExpenses.length > 0 ? formatCurrency(variableTotal / variableExpenses.length) : '$0.00'}</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
