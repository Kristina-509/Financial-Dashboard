import { useState, useMemo } from 'react';
import { ArrowLeft, TrendingUp, TrendingDown, Printer } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { getPaymentDatesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

interface SurplusDeficitTimelineProps {
  onBack?: () => void;
}

export function SurplusDeficitTimeline({ onBack }: SurplusDeficitTimelineProps) {
  const currentDate = new Date();
  const [monthsToShow, setMonthsToShow] = useState(12);
  const [startMonth, setStartMonth] = useState(currentDate.getMonth() - 11);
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
    let runningBalance = 0;

    for (let i = 0; i < monthsToShow; i++) {
      const income = calculateMonthlyIncome(currentYear, currentMonth);
      const expenses = calculateMonthlyExpenses(currentYear, currentMonth);
      const netAmount = income - expenses;
      runningBalance += netAmount;

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthName = `${monthNames[currentMonth]} ${currentYear}`;

      data.push({
        monthName,
        income,
        expenses,
        netAmount,
        runningBalance,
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

  const totalSurplus = monthlyData.filter(d => d.netAmount > 0).reduce((sum, d) => sum + d.netAmount, 0);
  const totalDeficit = monthlyData.filter(d => d.netAmount < 0).reduce((sum, d) => sum + Math.abs(d.netAmount), 0);
  const monthsInSurplus = monthlyData.filter(d => d.netAmount > 0).length;
  const monthsInDeficit = monthlyData.filter(d => d.netAmount < 0).length;
  const finalBalance = monthlyData.length > 0 ? monthlyData[monthlyData.length - 1].runningBalance : 0;

  const handlePrint = () => {
    window.print();
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const chartHeight = 300;
  const maxAbsValue = Math.max(...monthlyData.map(d => Math.abs(d.netAmount)), 1);

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Surplus/Deficit Timeline</h1>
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
              <h3 className="text-xl font-bold text-slate-900">Surplus/Deficit Timeline</h3>
              <p className="text-sm text-gray-300 mt-1">
                Track your monthly surplus or deficit over time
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
                <option value={6}>6 Months</option>
                <option value={12}>12 Months</option>
                <option value={24}>24 Months</option>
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
        <div className="bg-white border-2 border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="text-green-600" size={20} />
            <div className="text-sm text-slate-600">Total Surplus</div>
          </div>
          <div className="text-2xl font-bold text-green-600">{formatCurrency(totalSurplus)}</div>
          <div className="text-xs text-slate-500 mt-1">{monthsInSurplus} months</div>
        </div>
        <div className="bg-white border-2 border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="text-red-600" size={20} />
            <div className="text-sm text-slate-600">Total Deficit</div>
          </div>
          <div className="text-2xl font-bold text-red-600">{formatCurrency(totalDeficit)}</div>
          <div className="text-xs text-slate-500 mt-1">{monthsInDeficit} months</div>
        </div>
        <div className="bg-white border-2 border-blue-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Net Position</div>
          <div className={`text-2xl font-bold ${
            totalSurplus - totalDeficit >= 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            {formatCurrency(totalSurplus - totalDeficit)}
          </div>
        </div>
        <div className={`bg-white border-2 rounded-lg p-4 ${
          finalBalance >= 0 ? 'border-green-200' : 'border-red-200'
        }`}>
          <div className="text-sm text-slate-600 mb-1">Running Balance</div>
          <div className={`text-2xl font-bold ${
            finalBalance >= 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            {formatCurrency(finalBalance)}
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Monthly Surplus/Deficit Chart</h4>

        <div className="print:hidden mb-6 relative" style={{ height: chartHeight }}>
          <div className="absolute inset-0 flex items-center">
            <div className="w-full h-px bg-gray-300"></div>
          </div>
          <div className="absolute inset-0 flex items-center justify-between gap-1">
            {monthlyData.map((data, index) => {
              const isPositive = data.netAmount >= 0;
              const barHeight = (Math.abs(data.netAmount) / maxAbsValue) * (chartHeight / 2);

              return (
                <div key={index} className="flex-1 flex flex-col items-center justify-center gap-2 relative">
                  <div className={`w-full ${isPositive ? 'order-2' : 'order-1'}`} style={{ height: chartHeight / 2 }}>
                    <div className="w-full h-full flex items-end justify-center">
                      {!isPositive && (
                        <div
                          className="w-full bg-red-500 hover:bg-red-600 transition-colors relative group cursor-pointer"
                          style={{ height: `${barHeight}px`, minHeight: data.netAmount !== 0 ? '2px' : '0' }}
                        >
                          <div className="absolute top-full mt-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-slate-900 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                            {formatCurrency(data.netAmount)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className={`w-full ${isPositive ? 'order-1' : 'order-2'}`} style={{ height: chartHeight / 2 }}>
                    <div className="w-full h-full flex items-start justify-center">
                      {isPositive && (
                        <div
                          className="w-full bg-green-500 hover:bg-green-600 transition-colors rounded-t relative group cursor-pointer"
                          style={{ height: `${barHeight}px`, minHeight: data.netAmount !== 0 ? '2px' : '0' }}
                        >
                          <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-slate-900 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                            {formatCurrency(data.netAmount)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 text-center font-medium absolute" style={{ top: '50%', transform: 'translateY(-50%)' }}>
                    <div className="bg-white px-1">{data.monthName}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="print:hidden flex items-center justify-center gap-6 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span className="text-sm text-slate-600">Surplus</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded"></div>
            <span className="text-sm text-slate-600">Deficit</span>
          </div>
        </div>

        <h5 className="print:block hidden font-bold text-slate-900 mb-3">Monthly Data</h5>

        <div className="overflow-x-auto print:overflow-visible">
          <table className="min-w-full">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Month</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Income</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Expenses</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Net Amount</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Running Balance</th>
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
                    data.netAmount >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formatCurrency(data.netAmount)}
                  </td>
                  <td className={`px-4 py-3 text-sm text-right font-bold ${
                    data.runningBalance >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formatCurrency(data.runningBalance)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
                      data.netAmount >= 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {data.netAmount >= 0 ? 'Surplus' : 'Deficit'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
          <h5 className="font-semibold text-blue-900 mb-2">Understanding Your Financial Position</h5>
          <div className="space-y-1 text-sm text-blue-800">
            <p><strong className="text-green-700">Surplus:</strong> Your income exceeded expenses - great for building savings!</p>
            <p><strong className="text-red-700">Deficit:</strong> Your expenses exceeded income - review spending or increase income</p>
            <p><strong>Running Balance:</strong> Shows your cumulative financial position over time</p>
          </div>
        </div>
      </div>
    </div>
  );
}
