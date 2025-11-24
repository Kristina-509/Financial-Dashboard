import { useState, useMemo } from 'react';
import { ArrowLeft, AlertTriangle, Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { usePayments } from '../hooks/usePayments';
import { formatCurrency } from '../lib/utils';

interface LatePaymentReportProps {
  onBack?: () => void;
}

export function LatePaymentReport({ onBack }: LatePaymentReportProps) {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { expenses } = useExpenses();
  const { payments } = usePayments(selectedMonth + 1, selectedYear);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrint = () => {
    window.print();
  };

  const reportData = useMemo(() => {
    const latePayments: Array<{
      expense: typeof expenses[0];
      payment: typeof payments[0];
      dueDate: Date;
      paidDate: Date;
      daysLate: number;
    }> = [];

    const monthStart = new Date(selectedYear, selectedMonth, 1);
    const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      let dueDate: Date | null = null;

      if (frequency === 'monthly') {
        if (!expense.start_date) return;
        const startDate = new Date(expense.start_date);
        if (startDate > monthEnd) return;
        if (expense.end_date) {
          const endDate = new Date(expense.end_date);
          if (endDate < monthStart) return;
        }

        if (expense.due_date) {
          const day = parseInt(expense.due_date);
          dueDate = new Date(selectedYear, selectedMonth, day);
        }
      } else if (frequency === 'yearly') {
        if (!expense.due_date) return;
        const expenseDueDate = new Date(expense.due_date);
        if (expenseDueDate.getMonth() !== selectedMonth) return;
        if (expense.end_date) {
          const endDate = new Date(expense.end_date);
          if (selectedYear > endDate.getFullYear()) return;
        }
        if (selectedYear >= expenseDueDate.getFullYear()) {
          dueDate = new Date(selectedYear, selectedMonth, expenseDueDate.getDate());
        }
      } else if (frequency === 'one-time') {
        if (!expense.due_date) return;
        const expenseDueDate = new Date(expense.due_date);
        if (expenseDueDate.getMonth() === selectedMonth && expenseDueDate.getFullYear() === selectedYear) {
          dueDate = expenseDueDate;
        }
      }

      if (dueDate) {
        const payment = payments.find(p => p.expense_id === expense.id);
        if (payment && payment.payment_date) {
          const paidDate = new Date(payment.payment_date);
          if (paidDate > dueDate) {
            const daysLate = Math.floor((paidDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
            latePayments.push({
              expense,
              payment,
              dueDate,
              paidDate,
              daysLate
            });
          }
        }
      }
    });

    latePayments.sort((a, b) => b.daysLate - a.daysLate);

    const totalLate = latePayments.reduce((sum, item) => sum + Number(item.expense.amount), 0);
    const avgDaysLate = latePayments.length > 0
      ? latePayments.reduce((sum, item) => sum + item.daysLate, 0) / latePayments.length
      : 0;

    return {
      latePayments,
      totalLate,
      lateCount: latePayments.length,
      avgDaysLate
    };
  }, [expenses, payments, selectedMonth, selectedYear]);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Late Payment Report</h1>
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

      <div className="print:hidden bg-black rounded-lg p-6 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Late Payment Report</h3>
            <p className="text-sm text-gray-300 mt-1">
              Track bills paid after their due date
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
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-red-100 text-sm font-medium mb-2">Late Payments</div>
          <div className="text-2xl font-bold">{reportData.lateCount}</div>
          <div className="text-red-100 text-xs mt-1">bills paid late</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-orange-100 text-sm font-medium mb-2">Total Amount</div>
          <div className="text-2xl font-bold">{formatCurrency(reportData.totalLate)}</div>
          <div className="text-orange-100 text-xs mt-1">paid late</div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-yellow-100 text-sm font-medium mb-2">Avg Days Late</div>
          <div className="text-2xl font-bold">{reportData.avgDaysLate.toFixed(1)}</div>
          <div className="text-yellow-100 text-xs mt-1">days on average</div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg shadow-sm">
        <div className="bg-red-100 border-b-2 border-red-200 px-6 py-4">
          <h4 className="text-lg font-bold text-red-900 flex items-center gap-2">
            <AlertTriangle size={20} className="text-red-600" />
            Late Payment Details
          </h4>
        </div>
        <div className="p-6">
          {reportData.latePayments.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-green-600 text-5xl mb-4">✓</div>
              <p className="text-xl font-semibold text-slate-900">Great Job!</p>
              <p className="text-slate-600 mt-2">No late payments this month</p>
            </div>
          ) : (
            <div className="overflow-x-auto print:overflow-visible print:overflow-visible">
              <table className="w-full">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Bill</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Category</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Amount</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Due Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Paid Date</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Days Late</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {reportData.latePayments.map((item, index) => (
                    <tr key={index} className="hover:bg-red-50">
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">
                        {item.expense.description}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {item.expense.category}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-semibold text-slate-900">
                        {formatCurrency(Number(item.expense.amount))}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {formatDate(item.dueDate)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {formatDate(item.paidDate)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                          <AlertTriangle size={12} />
                          {item.daysLate} days
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
