import { useState, useMemo } from 'react';
import { ArrowLeft, TrendingUp, Calendar, Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { usePayments } from '../hooks/usePayments';

interface PaymentSuccessRateReportProps {
  onBack?: () => void;
}

export function PaymentSuccessRateReport({ onBack }: PaymentSuccessRateReportProps) {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { expenses } = useExpenses();

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrint = () => {
    window.print();
  };

  const monthlyData = useMemo(() => {
    return months.map((monthName, monthIndex) => {
      const { payments } = usePayments(monthIndex + 1, selectedYear);

      const monthStart = new Date(selectedYear, monthIndex, 1);
      const monthEnd = new Date(selectedYear, monthIndex + 1, 0);

      let totalDue = 0;
      let totalPaid = 0;
      let paidOnTime = 0;

      expenses.forEach(expense => {
        const frequency = expense.frequency?.toLowerCase();
        let dueDate: Date | null = null;
        let isInMonth = false;

        if (frequency === 'monthly') {
          if (!expense.start_date) return;
          const startDate = new Date(expense.start_date);
          if (startDate > monthEnd) return;
          if (expense.end_date) {
            const endDate = new Date(expense.end_date);
            if (endDate < monthStart) return;
          }
          isInMonth = true;
          if (expense.due_date) {
            const day = parseInt(expense.due_date);
            dueDate = new Date(selectedYear, monthIndex, day);
          }
        } else if (frequency === 'yearly') {
          if (!expense.due_date) return;
          const expenseDueDate = new Date(expense.due_date);
          if (expenseDueDate.getMonth() !== monthIndex) return;
          if (expense.end_date) {
            const endDate = new Date(expense.end_date);
            if (selectedYear > endDate.getFullYear()) return;
          }
          if (selectedYear >= expenseDueDate.getFullYear()) {
            isInMonth = true;
            dueDate = new Date(selectedYear, monthIndex, expenseDueDate.getDate());
          }
        } else if (frequency === 'one-time') {
          if (!expense.due_date) return;
          const expenseDueDate = new Date(expense.due_date);
          if (expenseDueDate.getMonth() === monthIndex && expenseDueDate.getFullYear() === selectedYear) {
            isInMonth = true;
            dueDate = expenseDueDate;
          }
        }

        if (isInMonth) {
          totalDue++;
          const payment = payments.find(p => p.expense_id === expense.id);
          if (payment) {
            totalPaid++;
            if (dueDate && payment.payment_date) {
              const paidDate = new Date(payment.payment_date);
              if (paidDate <= dueDate) {
                paidOnTime++;
              }
            }
          }
        }
      });

      const successRate = totalDue > 0 ? (paidOnTime / totalDue) * 100 : 0;
      const paymentRate = totalDue > 0 ? (totalPaid / totalDue) * 100 : 0;

      return {
        month: monthName,
        monthIndex,
        totalDue,
        totalPaid,
        paidOnTime,
        unpaid: totalDue - totalPaid,
        paidLate: totalPaid - paidOnTime,
        successRate,
        paymentRate
      };
    });
  }, [expenses, selectedYear, months]);

  const yearlyStats = useMemo(() => {
    const totalDue = monthlyData.reduce((sum, m) => sum + m.totalDue, 0);
    const totalPaid = monthlyData.reduce((sum, m) => sum + m.totalPaid, 0);
    const totalOnTime = monthlyData.reduce((sum, m) => sum + m.paidOnTime, 0);

    return {
      totalDue,
      totalPaid,
      totalOnTime,
      totalLate: totalPaid - totalOnTime,
      totalUnpaid: totalDue - totalPaid,
      overallSuccessRate: totalDue > 0 ? (totalOnTime / totalDue) * 100 : 0,
      overallPaymentRate: totalDue > 0 ? (totalPaid / totalDue) * 100 : 0
    };
  }, [monthlyData]);

  const currentMonth = currentDate.getMonth();
  const completedMonths = monthlyData.filter((_, index) => index <= currentMonth);

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Payment Success Rate Report</h1>
        <p className="text-lg text-slate-600 mt-2">{selectedYear}</p>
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

      <div className="print:hidden bg-black rounded-lg p-6 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Payment Success Rate Report</h3>
            <p className="text-sm text-gray-300 mt-1">
              Track the percentage of bills paid on time each month
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Printer size={20} />
              Print Report
            </button>
            <div>
              <label className="text-sm font-medium text-slate-900 mr-2">Year:</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                {[selectedYear - 2, selectedYear - 1, selectedYear, selectedYear + 1].map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-green-100 text-sm font-medium mb-2">On-Time Rate</div>
          <div className="text-2xl font-bold">{yearlyStats.overallSuccessRate.toFixed(1)}%</div>
          <div className="text-green-100 text-xs mt-1">{yearlyStats.totalOnTime} of {yearlyStats.totalDue} bills</div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-blue-100 text-sm font-medium mb-2">Payment Rate</div>
          <div className="text-2xl font-bold">{yearlyStats.overallPaymentRate.toFixed(1)}%</div>
          <div className="text-blue-100 text-xs mt-1">{yearlyStats.totalPaid} of {yearlyStats.totalDue} paid</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-orange-100 text-sm font-medium mb-2">Late Payments</div>
          <div className="text-2xl font-bold">{yearlyStats.totalLate}</div>
          <div className="text-orange-100 text-xs mt-1">paid after due date</div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-red-100 text-sm font-medium mb-2">Unpaid Bills</div>
          <div className="text-2xl font-bold">{yearlyStats.totalUnpaid}</div>
          <div className="text-red-100 text-xs mt-1">not yet paid</div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg shadow-sm">
        <div className="bg-blue-100 border-b-2 border-blue-200 px-6 py-4">
          <h4 className="text-lg font-bold text-blue-900 flex items-center gap-2">
            <Calendar size={20} className="text-blue-600" />
            Monthly Breakdown - {selectedYear}
          </h4>
        </div>
        <div className="p-6">
          <div className="overflow-x-auto print:overflow-visible print:overflow-visible">
            <table className="w-full">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Month</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Total Due</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Paid On Time</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Paid Late</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Unpaid</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Success Rate</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {monthlyData.map((data, index) => {
                  const isFuture = index > currentMonth;
                  const prevMonth = index > 0 ? monthlyData[index - 1] : null;
                  const trend = prevMonth
                    ? data.successRate - prevMonth.successRate
                    : 0;

                  return (
                    <tr
                      key={data.month}
                      className={`${isFuture ? 'opacity-50' : 'hover:bg-slate-100'} ${index === currentMonth ? 'bg-blue-50' : ''}`}
                    >
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">
                        {data.month}
                        {index === currentMonth && (
                          <span className="ml-2 text-xs bg-blue-600 text-slate-900 px-2 py-0.5 rounded">Current</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-center text-slate-900 font-semibold">
                        {data.totalDue}
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="inline-flex px-3 py-1 rounded-full bg-green-100 text-green-700 font-semibold">
                          {data.paidOnTime}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="inline-flex px-3 py-1 rounded-full bg-orange-100 text-orange-700 font-semibold">
                          {data.paidLate}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="inline-flex px-3 py-1 rounded-full bg-red-100 text-red-700 font-semibold">
                          {data.unpaid}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className={`inline-flex px-3 py-1 rounded-full font-bold ${
                          data.successRate >= 90 ? 'bg-green-100 text-green-700' :
                          data.successRate >= 75 ? 'bg-yellow-100 text-yellow-700' :
                          data.successRate >= 50 ? 'bg-orange-100 text-orange-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {data.successRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        {!isFuture && prevMonth && (
                          <span className={`inline-flex items-center gap-1 ${
                            trend > 0 ? 'text-green-600' :
                            trend < 0 ? 'text-red-600' :
                            'text-gray-400'
                          }`}>
                            {trend > 0 ? (
                              <>
                                <TrendingUp size={16} />
                                <span className="font-semibold">+{trend.toFixed(1)}%</span>
                              </>
                            ) : trend < 0 ? (
                              <>
                                <TrendingUp size={16} className="rotate-180" />
                                <span className="font-semibold">{trend.toFixed(1)}%</span>
                              </>
                            ) : (
                              <span className="font-semibold">—</span>
                            )}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-100 border-t-2 border-gray-300">
                <tr>
                  <td className="px-4 py-3 text-sm font-bold text-slate-900">Year Total</td>
                  <td className="px-4 py-3 text-sm text-center font-bold text-slate-900">{yearlyStats.totalDue}</td>
                  <td className="px-4 py-3 text-sm text-center font-bold text-green-700">{yearlyStats.totalOnTime}</td>
                  <td className="px-4 py-3 text-sm text-center font-bold text-orange-700">{yearlyStats.totalLate}</td>
                  <td className="px-4 py-3 text-sm text-center font-bold text-red-700">{yearlyStats.totalUnpaid}</td>
                  <td className="px-4 py-3 text-sm text-center font-bold text-blue-900">{yearlyStats.overallSuccessRate.toFixed(1)}%</td>
                  <td className="px-4 py-3"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
