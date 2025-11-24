import { useState, useMemo } from 'react';
import { ArrowLeft, Calendar, AlertCircle, DollarSign, Clock, Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { usePayments } from '../hooks/usePayments';
import { formatCurrency } from '../lib/utils';

interface UpcomingBillsDashboardProps {
  onBack?: () => void;
}

interface UpcomingBill {
  expense: any;
  dueDate: Date;
  amount: number;
  isPaid: boolean;
  daysUntilDue: number;
  isOverdue: boolean;
}

export function UpcomingBillsDashboard({ onBack }: UpcomingBillsDashboardProps) {
  const [daysAhead, setDaysAhead] = useState(30);
  const { expenses } = useExpenses();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingBills = useMemo(() => {
    const bills: UpcomingBill[] = [];
    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + daysAhead);

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();

      if (frequency === 'monthly') {
        if (!expense.start_date) return;

        const startDate = new Date(expense.start_date);
        if (expense.end_date) {
          const expenseEndDate = new Date(expense.end_date);
          if (expenseEndDate < today) return;
        }

        const dueDay = expense.due_date ? parseInt(expense.due_date) : 1;

        for (let month = today.getMonth(); month <= today.getMonth() + 2; month++) {
          const year = today.getFullYear() + Math.floor(month / 12);
          const normalizedMonth = month % 12;

          const dueDate = new Date(year, normalizedMonth, Math.min(dueDay, new Date(year, normalizedMonth + 1, 0).getDate()));

          if (dueDate >= today && dueDate <= endDate) {
            if (startDate <= dueDate) {
              const payment = getPaymentForDate(expense.id, dueDate);
              const daysUntilDue = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

              bills.push({
                expense,
                dueDate,
                amount: Number(expense.amount),
                isPaid: payment !== null,
                daysUntilDue,
                isOverdue: dueDate < today
              });
            }
          }
        }
      } else if (frequency === 'yearly') {
        if (!expense.due_date) return;

        const originalDueDate = new Date(expense.due_date);
        const currentYear = today.getFullYear();

        for (let yearOffset = 0; yearOffset <= 1; yearOffset++) {
          const dueDate = new Date(currentYear + yearOffset, originalDueDate.getMonth(), originalDueDate.getDate());

          if (dueDate >= today && dueDate <= endDate) {
            if (expense.end_date) {
              const expenseEndDate = new Date(expense.end_date);
              if (dueDate > expenseEndDate) continue;
            }

            const payment = getPaymentForDate(expense.id, dueDate);
            const daysUntilDue = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

            bills.push({
              expense,
              dueDate,
              amount: Number(expense.amount),
              isPaid: payment !== null,
              daysUntilDue,
              isOverdue: dueDate < today
            });
          }
        }
      } else if (frequency === 'one-time') {
        if (!expense.due_date) return;

        const dueDate = new Date(expense.due_date);

        if (dueDate >= today && dueDate <= endDate) {
          const payment = getPaymentForDate(expense.id, dueDate);
          const daysUntilDue = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

          bills.push({
            expense,
            dueDate,
            amount: Number(expense.amount),
            isPaid: payment !== null,
            daysUntilDue,
            isOverdue: dueDate < today
          });
        }
      } else if (frequency === 'weekly') {
        if (!expense.start_date) return;

        const startDate = new Date(expense.start_date);
        if (expense.end_date) {
          const expenseEndDate = new Date(expense.end_date);
          if (expenseEndDate < today) return;
        }

        let currentDate = new Date(startDate);
        while (currentDate <= today) {
          currentDate.setDate(currentDate.getDate() + 7);
        }

        while (currentDate <= endDate) {
          const payment = getPaymentForDate(expense.id, currentDate);
          const daysUntilDue = Math.floor((currentDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

          bills.push({
            expense,
            dueDate: new Date(currentDate),
            amount: Number(expense.amount),
            isPaid: payment !== null,
            daysUntilDue,
            isOverdue: currentDate < today
          });

          currentDate.setDate(currentDate.getDate() + 7);
        }
      }
    });

    return bills.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  }, [expenses, daysAhead, today]);

  const getPaymentForDate = (expenseId: string, date: Date) => {
    const { getPaymentForExpense } = usePayments(date.getMonth() + 1, date.getFullYear());
    return getPaymentForExpense(expenseId, date.getMonth() + 1, date.getFullYear());
  };

  const totalUpcoming = upcomingBills.reduce((sum, bill) => sum + bill.amount, 0);
  const unpaidTotal = upcomingBills.filter(b => !b.isPaid).reduce((sum, bill) => sum + bill.amount, 0);
  const paidTotal = upcomingBills.filter(b => b.isPaid).reduce((sum, bill) => sum + bill.amount, 0);
  const overdueBills = upcomingBills.filter(b => b.isOverdue && !b.isPaid);
  const dueSoon = upcomingBills.filter(b => b.daysUntilDue <= 7 && b.daysUntilDue >= 0 && !b.isPaid);

  const handlePrint = () => {
    window.print();
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getDayOfWeek = (date: Date) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[date.getDay()];
  };

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Upcoming Bills Dashboard</h1>
        <p className="text-lg text-slate-600 mt-2">Next {daysAhead} days</p>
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
                <Calendar size={24} />
                Upcoming Bills Dashboard
              </h3>
              <p className="text-sm text-gray-300 mt-1">
                Track expenses due in the next {daysAhead} days
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div>
              <label className="text-sm font-medium text-slate-900 mr-2">Days Ahead:</label>
              <select
                value={daysAhead}
                onChange={(e) => setDaysAhead(Number(e.target.value))}
                className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value={7}>7 Days</option>
                <option value={14}>14 Days</option>
                <option value={30}>30 Days</option>
                <option value={60}>60 Days</option>
                <option value={90}>90 Days</option>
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
        <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Total Upcoming</div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(totalUpcoming)}</div>
          <div className="text-xs text-slate-500 mt-1">{upcomingBills.length} bills</div>
        </div>
        <div className="bg-white border-2 border-yellow-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Unpaid</div>
          <div className="text-2xl font-bold text-yellow-600">{formatCurrency(unpaidTotal)}</div>
          <div className="text-xs text-slate-500 mt-1">{upcomingBills.filter(b => !b.isPaid).length} bills</div>
        </div>
        <div className="bg-white border-2 border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-1">
            <AlertCircle className="text-red-600" size={20} />
            <div className="text-sm text-slate-600">Overdue</div>
          </div>
          <div className="text-2xl font-bold text-red-600">
            {formatCurrency(overdueBills.reduce((sum, b) => sum + b.amount, 0))}
          </div>
          <div className="text-xs text-slate-500 mt-1">{overdueBills.length} bills</div>
        </div>
        <div className="bg-white border-2 border-orange-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="text-orange-600" size={20} />
            <div className="text-sm text-slate-600">Due Within 7 Days</div>
          </div>
          <div className="text-2xl font-bold text-orange-600">
            {formatCurrency(dueSoon.reduce((sum, b) => sum + b.amount, 0))}
          </div>
          <div className="text-xs text-slate-500 mt-1">{dueSoon.length} bills</div>
        </div>
      </div>

      {overdueBills.length > 0 && (
        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-6">
          <h4 className="text-lg font-semibold text-red-900 mb-4 flex items-center gap-2">
            <AlertCircle size={20} />
            Overdue Bills - Immediate Action Required
          </h4>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="min-w-full">
              <thead className="bg-red-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-red-900">Due Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-red-900">Description</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-red-900">Category</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-red-900">Amount</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-red-900">Days Overdue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-200">
                {overdueBills.map((bill, index) => (
                  <tr key={index} className="hover:bg-red-100">
                    <td className="px-4 py-3 text-sm text-slate-900 font-medium">{formatDate(bill.dueDate)}</td>
                    <td className="px-4 py-3 text-sm text-slate-900">{bill.expense.description}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{bill.expense.category || 'Uncategorized'}</td>
                    <td className="px-4 py-3 text-sm text-red-700 text-right font-bold">
                      {formatCurrency(bill.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-red-600 text-slate-900">
                        {Math.abs(bill.daysUntilDue)} days
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {dueSoon.length > 0 && (
        <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-6">
          <h4 className="text-lg font-semibold text-orange-900 mb-4 flex items-center gap-2">
            <Clock size={20} />
            Due Within 7 Days
          </h4>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="min-w-full">
              <thead className="bg-orange-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-orange-900">Due Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-orange-900">Day</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-orange-900">Description</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-orange-900">Category</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-orange-900">Amount</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-orange-900">Days Until Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-200">
                {dueSoon.map((bill, index) => (
                  <tr key={index} className="hover:bg-orange-100">
                    <td className="px-4 py-3 text-sm text-slate-900 font-medium">{formatDate(bill.dueDate)}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{getDayOfWeek(bill.dueDate)}</td>
                    <td className="px-4 py-3 text-sm text-slate-900">{bill.expense.description}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{bill.expense.category || 'Uncategorized'}</td>
                    <td className="px-4 py-3 text-sm text-orange-700 text-right font-bold">
                      {formatCurrency(bill.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-orange-600 text-slate-900">
                        {bill.daysUntilDue} days
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">All Upcoming Bills</h4>

        {upcomingBills.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            No bills due in the next {daysAhead} days
          </div>
        ) : (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="min-w-full">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Due Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Day</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Description</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Frequency</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Amount</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600">Status</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600">Days Until Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {upcomingBills.map((bill, index) => (
                  <tr key={index} className={`hover:bg-slate-100 ${
                    bill.isOverdue ? 'bg-red-50' :
                    bill.daysUntilDue <= 7 ? 'bg-orange-50' : ''
                  }`}>
                    <td className="px-4 py-3 text-sm text-slate-900 font-medium">{formatDate(bill.dueDate)}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{getDayOfWeek(bill.dueDate)}</td>
                    <td className="px-4 py-3 text-sm text-slate-900">{bill.expense.description}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{bill.expense.category || 'Uncategorized'}</td>
                    <td className="px-4 py-3 text-sm text-slate-600 capitalize">{bill.expense.frequency}</td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right font-bold">
                      {formatCurrency(bill.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {bill.isPaid ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                          Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                          Unpaid
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
                        bill.isOverdue ? 'bg-red-100 text-red-800' :
                        bill.daysUntilDue <= 7 ? 'bg-orange-100 text-orange-800' :
                        'bg-slate-100 text-slate-900'
                      }`}>
                        {bill.isOverdue ? `${Math.abs(bill.daysUntilDue)} days overdue` :
                         bill.daysUntilDue === 0 ? 'Today' :
                         `${bill.daysUntilDue} days`}
                      </span>
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={5} className="px-4 py-3 text-sm text-slate-900">TOTAL</td>
                  <td className="px-4 py-3 text-sm text-slate-900 text-right">
                    {formatCurrency(totalUpcoming)}
                  </td>
                  <td colSpan={2} className="px-4 py-3"></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
          <h5 className="font-semibold text-blue-900 mb-2">Bill Payment Tips</h5>
          <div className="space-y-1 text-sm text-blue-800">
            <p><strong>Overdue:</strong> Pay immediately to avoid late fees</p>
            <p><strong>Due Within 7 Days:</strong> Schedule payment now to ensure on-time delivery</p>
            <p><strong>Future Bills:</strong> Plan ahead to ensure sufficient funds are available</p>
          </div>
        </div>
      </div>
    </div>
  );
}
