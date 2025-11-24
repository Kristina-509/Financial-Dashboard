import { useState, useMemo } from 'react';
import { ArrowLeft, TrendingUp, Printer } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { getPaymentDatesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

interface SavingsRateTrackerProps {
  onBack?: () => void;
}

export function SavingsRateTracker({ onBack }: SavingsRateTrackerProps) {
  const currentDate = new Date();
  const [monthsToShow, setMonthsToShow] = useState(6);
  const [startMonth, setStartMonth] = useState(currentDate.getMonth() - 5);
  const [startYear, setStartYear] = useState(currentDate.getFullYear());

  const { incomeSources } = useIncomeSources();
  const { expenses } = useExpenses();

  const calculateMonthlyIncome = (year: number, month: number): number => {
    let total = 0;

    incomeSources.forEach(income => {
      const frequency = income.frequency?.toLowerCase();

      if (frequency === 'monthly') {
        const paymentDates = getPaymentDatesForMonth(income, year, month);
        total += paymentDates.length * Number(income.amount);
      } else if (frequency === 'bi-weekly') {
        const paymentDates = getPaymentDatesForMonth(income, year, month);
        total += paymentDates.length * Number(income.amount);
      } else if (frequency === 'weekly') {
        const paymentDates = getPaymentDatesForMonth(income, year, month);
        total += paymentDates.length * Number(income.amount);
      } else if (frequency === 'yearly') {
        if (income.payment_date) {
          const paymentDate = new Date(income.payment_date);
          if (paymentDate.getMonth() === month && paymentDate.getFullYear() === year) {
            total += Number(income.amount);
          }
        }
      } else if (frequency === 'one-time') {
        if (income.payment_date) {
          const paymentDate = new Date(income.payment_date);
          if (paymentDate.getMonth() === month && paymentDate.getFullYear() === year) {
            total += Number(income.amount);
          }
        }
      }
    });

    return total;
  };

  const calculateMonthlyExpenses = (year: number, month: number): number => {
    let total = 0;
    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month + 1, 0);

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      const startDate = expense.start_date ? new Date(expense.start_date) : null;
      const endDate = expense.end_date ? new Date(expense.end_date) : null;

      if (frequency === 'monthly') {
        if (startDate && startDate <= monthEnd) {
          if (!endDate || endDate >= monthStart) {
            total += Number(expense.amount);
          }
        }
      } else if (frequency === 'weekly') {
        if (startDate && startDate <= monthEnd) {
          if (!endDate || endDate >= monthStart) {
            const weeksInMonth = 4.33;
            total += Number(expense.amount) * weeksInMonth;
          }
        }
      } else if (frequency === 'yearly') {
        if (expense.due_date) {
          const dueDate = new Date(expense.due_date);
          if (dueDate.getMonth() === month && year >= dueDate.getFullYear()) {
            if (!endDate || year <= endDate.getFullYear()) {
              total += Number(expense.amount);
            }
          }
        }
      } else if (frequency === 'one-time') {
        if (expense.due_date) {
          const dueDate = new Date(expense.due_date);
          if (dueDate.getMonth() === month && dueDate.getFullYear() === year) {
            total += Number(expense.amount);
          }
        }
      }
    });

    return total;
  };

  const monthlyData = useMemo(() => {
    const data = [];
    let currentMonth = startMonth;
    let currentYear = startYear;

    for (let i = 0; i < monthsToShow; i++) {
      const income = calculateMonthlyIncome(currentYear, currentMonth);
      const expenses = calculateMonthlyExpenses(currentYear, currentMonth);
      const savings = income - expenses;
      const savingsRate = income > 0 ? (savings / income) * 100 : 0;

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthName = `${monthNames[currentMonth]} ${currentYear}`;

      data.push({
        monthName,
        income,
        expenses,
        savings,
        savingsRate,
        year: currentYear,
        month: currentMonth
      });

      currentMonth++;
      if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
      }
    }

    return data;
  }, [startMonth, startYear, monthsToShow, incomeSources, expenses]);

  const avgSavingsRate = monthlyData.reduce((sum, d) => sum + d.savingsRate, 0) / monthlyData.length;
  const totalSavings = monthlyData.reduce((sum, d) => sum + d.savings, 0);
  const totalIncome = monthlyData.reduce((sum, d) => sum + d.income, 0);
  const overallRate = totalIncome > 0 ? (totalSavings / totalIncome) * 100 : 0;

  const handlePrint = () => {
    window.print();
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Savings Rate Tracker</h1>
        <p className="text-lg text-slate-600 mt-2">Showing {monthsToShow} months</p>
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
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp size={24} />
                Savings Rate Tracker
              </h3>
              <p className="text-sm text-gray-300 mt-1">
                Track your actual savings as a percentage of income each month
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div>
              <label className="text-sm font-medium text-slate-900 mr-2">Months to Show:</label>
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
              className="flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Printer size={20} />
              Print Report
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border-2 border-blue-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Average Savings Rate</div>
          <div className={`text-2xl font-bold ${avgSavingsRate >= 20 ? 'text-green-600' : avgSavingsRate >= 10 ? 'text-yellow-600' : 'text-red-600'}`}>
            {avgSavingsRate.toFixed(1)}%
          </div>
        </div>
        <div className="bg-white border-2 border-green-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Total Savings</div>
          <div className={`text-2xl font-bold ${totalSavings >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatCurrency(totalSavings)}
          </div>
        </div>
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Total Income</div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(totalIncome)}</div>
        </div>
        <div className="bg-white border-2 border-purple-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Overall Rate</div>
          <div className={`text-2xl font-bold ${overallRate >= 20 ? 'text-green-600' : overallRate >= 10 ? 'text-yellow-600' : 'text-red-600'}`}>
            {overallRate.toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Monthly Savings Rate</h4>

        <div className="print:block hidden mb-4">
          <p className="text-sm text-slate-600">
            <strong>Healthy Savings Rate:</strong> 20%+ is excellent, 10-20% is good, below 10% needs improvement
          </p>
        </div>

        <div className="overflow-x-auto print:overflow-visible">
          <table className="min-w-full">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Month</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Income</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Expenses</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Savings</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Savings Rate</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {monthlyData.map((data, index) => (
                <tr key={index} className="hover:bg-slate-100">
                  <td className="px-4 py-3 text-sm text-slate-900 font-medium">{data.monthName}</td>
                  <td className="px-4 py-3 text-sm text-green-600 text-right font-medium">
                    {formatCurrency(data.income)}
                  </td>
                  <td className="px-4 py-3 text-sm text-red-600 text-right font-medium">
                    {formatCurrency(data.expenses)}
                  </td>
                  <td className={`px-4 py-3 text-sm text-right font-bold ${
                    data.savings >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formatCurrency(data.savings)}
                  </td>
                  <td className={`px-4 py-3 text-sm text-right font-bold ${
                    data.savingsRate >= 20 ? 'text-green-600' :
                    data.savingsRate >= 10 ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {data.savingsRate.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
                      data.savingsRate >= 20 ? 'bg-green-100 text-green-800' :
                      data.savingsRate >= 10 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {data.savingsRate >= 20 ? 'Excellent' :
                       data.savingsRate >= 10 ? 'Good' :
                       'Needs Improvement'}
                    </span>
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td className="px-4 py-3 text-sm text-slate-900">TOTAL</td>
                <td className="px-4 py-3 text-sm text-green-600 text-right">
                  {formatCurrency(totalIncome)}
                </td>
                <td className="px-4 py-3 text-sm text-red-600 text-right">
                  {formatCurrency(monthlyData.reduce((sum, d) => sum + d.expenses, 0))}
                </td>
                <td className={`px-4 py-3 text-sm text-right ${
                  totalSavings >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {formatCurrency(totalSavings)}
                </td>
                <td className={`px-4 py-3 text-sm text-right ${
                  overallRate >= 20 ? 'text-green-600' :
                  overallRate >= 10 ? 'text-yellow-600' :
                  'text-red-600'
                }`}>
                  {overallRate.toFixed(1)}%
                </td>
                <td className="px-4 py-3"></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
          <h5 className="font-semibold text-blue-900 mb-2">Savings Rate Guidelines</h5>
          <div className="space-y-1 text-sm text-blue-800">
            <p><strong className="text-green-700">20%+ Excellent:</strong> You're building wealth rapidly</p>
            <p><strong className="text-yellow-700">10-20% Good:</strong> You're on the right track</p>
            <p><strong className="text-red-700">Below 10%:</strong> Consider reducing expenses or increasing income</p>
          </div>
        </div>
      </div>
    </div>
  );
}
