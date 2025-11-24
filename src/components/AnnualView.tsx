import { useState, useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { getPaymentDatesForMonth } from '../lib/dateUtils';
import { PageHeader } from './PageHeader';

export function AnnualView() {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { incomeSources } = useIncomeSources();
  const { expenses } = useExpenses();

  const years = Array.from({ length: 10 }, (_, i) => currentDate.getFullYear() - 2 + i);

  const handlePreviousYear = () => {
    setSelectedYear(selectedYear - 1);
  };

  const handleNextYear = () => {
    setSelectedYear(selectedYear + 1);
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const calculateMonthlyData = useMemo(() => {
    const monthlyData = months.map((month, monthIndex) => {
      const monthDate = new Date(selectedYear, monthIndex, 1);

      const monthIncome = incomeSources
        .filter(income => {
          if (!income.start_date) return false;

          const startDate = new Date(income.start_date);
          const monthStart = new Date(selectedYear, monthIndex, 1);
          const monthEnd = new Date(selectedYear, monthIndex + 1, 0);

          if (startDate > monthEnd) return false;

          if (income.end_date) {
            const endDate = new Date(income.end_date);
            if (endDate < monthStart) return false;
          }

          return true;
        })
        .reduce((sum, income) => {
          const paymentDates = getPaymentDatesForMonth(income, selectedYear, monthIndex);
          const amount = Number(income.amount);
          return sum + (amount * paymentDates.length);
        }, 0);

      const monthExpenses = expenses
        .filter(expense => {
          const frequency = expense.frequency?.toLowerCase();

          if (frequency === 'yearly') {
            if (!expense.due_date) return false;

            const dueDate = new Date(expense.due_date);
            const expenseMonth = dueDate.getMonth();
            const expenseYear = dueDate.getFullYear();

            if (expenseMonth !== monthIndex) return false;

            if (expense.end_date) {
              const endDate = new Date(expense.end_date);
              if (selectedYear > endDate.getFullYear()) return false;
            }

            return selectedYear >= expenseYear;
          }

          if (frequency === 'monthly') {
            if (!expense.start_date) return false;

            const startDate = new Date(expense.start_date);
            const monthStart = new Date(selectedYear, monthIndex, 1);
            const monthEnd = new Date(selectedYear, monthIndex + 1, 0);

            if (startDate > monthEnd) return false;

            if (expense.end_date) {
              const endDate = new Date(expense.end_date);
              if (endDate < monthStart) return false;
            }

            return true;
          }

          if (frequency === 'one-time') {
            if (!expense.due_date) return false;

            const dueDate = new Date(expense.due_date);
            return dueDate.getMonth() === monthIndex && dueDate.getFullYear() === selectedYear;
          }

          return false;
        })
        .reduce((sum, expense) => sum + Number(expense.amount), 0);

      return {
        month,
        income: monthIncome,
        expenses: monthExpenses,
        net: monthIncome - monthExpenses
      };
    });

    const totalIncome = monthlyData.reduce((sum, m) => sum + m.income, 0);
    const totalExpenses = monthlyData.reduce((sum, m) => sum + m.expenses, 0);
    const totalNet = totalIncome - totalExpenses;

    return { monthlyData, totalIncome, totalExpenses, totalNet };
  }, [incomeSources, expenses, selectedYear]);

  const { monthlyData, totalIncome, totalExpenses, totalNet } = calculateMonthlyData;

  return (
    <div className="space-y-6">
      <div className="flex gap-4 items-center bg-white p-4 rounded-xl shadow-2xl border-2 border-black hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
        <button
          onClick={handlePreviousYear}
          className="p-2 rounded-lg border-2 border-black bg-slate-100 text-slate-900 hover:bg-slate-200 transition-colors shadow-lg hover:shadow-xl"
        >
          <ChevronLeft size={24} />
        </button>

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

        <button
          onClick={handleNextYear}
          className="p-2 rounded-lg border-2 border-black bg-slate-100 text-slate-900 hover:bg-slate-200 transition-colors shadow-lg hover:shadow-xl"
        >
          <ChevronRight size={24} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-2xl border-2 border-black p-6 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <div className="text-white/90 text-sm font-medium mb-2">Total Annual Income</div>
          <div className="text-3xl font-bold">${totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-2xl border-2 border-black p-6 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <div className="text-white/90 text-sm font-medium mb-2">Total Annual Expenses</div>
          <div className="text-3xl font-bold">${totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>

        <div className={`bg-gradient-to-br ${totalNet >= 0 ? 'from-blue-600 to-blue-700' : 'from-red-500 to-red-600'} rounded-xl shadow-2xl border-2 border-black p-6 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200`}>
          <div className="text-white/90 text-sm font-medium mb-2">Net Annual</div>
          <div className="text-3xl font-bold">${totalNet.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
        <h3 className="text-xl font-bold text-slate-900 mb-4">Monthly Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-blue-600 rounded-t-lg shadow-lg border-2 border-black">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-white">Month</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-white">Income</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-white">Expenses</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-white">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {monthlyData.map((data, index) => (
                <tr key={index} className="hover:bg-slate-100">
                  <td className="px-6 py-4 text-sm text-slate-900 font-medium">{data.month}</td>
                  <td className="px-6 py-4 text-sm text-slate-900">${data.income.toFixed(2)}</td>
                  <td className="px-6 py-4 text-sm text-slate-900">${data.expenses.toFixed(2)}</td>
                  <td className={`px-6 py-4 text-sm font-medium ${data.net >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    ${data.net.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
