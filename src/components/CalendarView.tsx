import { useState, useMemo } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Check, X, CalendarDays } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { useExpenseInstances } from '../hooks/useExpenseInstances';
import { useIncomeInstances } from '../hooks/useIncomeInstances';
import { usePayments } from '../hooks/usePayments';
import { generateExpenseInstances, generateIncomeInstances } from '../lib/instanceUtils';
import { formatCurrency } from '../lib/utils';
import { PageHeader } from './PageHeader';
import type { Income, Expense, ExpenseInstance, IncomeInstance } from '../lib/supabase';

type CalendarItem = {
  type: 'income' | 'expense';
  description: string;
  amount: number;
  isPaid?: boolean;
  source?: Income;
  expense?: Expense;
  instance?: ExpenseInstance | IncomeInstance;
  amountPaid?: number;
  dueDate: string;
};

export function CalendarView() {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [clickedItem, setClickedItem] = useState<{ item: CalendarItem; x: number; y: number } | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [showUnpaidDialog, setShowUnpaidDialog] = useState(false);

  const { incomeSources } = useIncomeSources();
  const { expenses } = useExpenses();
  const { instances: expenseInstances, updateInstance: updateExpenseInstance, addInstance: addExpenseInstance, refetch: refetchExpenseInstances } = useExpenseInstances(undefined, selectedMonth, selectedYear);
  const { instances: incomeInstances } = useIncomeInstances(undefined, selectedMonth, selectedYear);
  const { payments, getPaymentForExpense } = usePayments(selectedMonth + 1, selectedYear);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 10 }, (_, i) => currentDate.getFullYear() - 2 + i);

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month: number, year: number) => {
    return new Date(year, month, 1).getDay();
  };

  const calendarData = useMemo(() => {
    const data: { [day: number]: CalendarItem[] } = {};

    // Generate and merge income instances
    incomeSources.forEach(income => {
      const generatedInstances = generateIncomeInstances(income, selectedMonth, selectedYear);

      generatedInstances.forEach(generated => {
        // Check if there's a saved instance for this date
        const savedInstance = incomeInstances.find(
          inst => inst.income_id === income.id && inst.instance_date === generated.instance_date
        );

        const instanceToUse = savedInstance || { ...generated, id: '', user_id: '', created_at: '', updated_at: '' };
        // Parse the day directly from the date string to avoid timezone issues
        const day = parseInt(instanceToUse.instance_date.split('-')[2]);

        if (!data[day]) data[day] = [];
        data[day].push({
          type: 'income',
          description: income.source,
          amount: Number(instanceToUse.amount),
          source: income,
          instance: savedInstance,
          dueDate: instanceToUse.instance_date,
        });
      });
    });

    // Generate and merge expense instances
    expenses.forEach(expense => {
      const generatedInstances = generateExpenseInstances(expense, selectedMonth, selectedYear);

      generatedInstances.forEach(generated => {
        // Check if there's a saved instance for this date
        const savedInstance = expenseInstances.find(
          inst => inst.expense_id === expense.id && inst.instance_date === generated.instance_date
        );

        // Also check the old payments table (month is 0-indexed, but payments table uses 1-indexed)
        const payment = getPaymentForExpense(expense.id, selectedMonth + 1, selectedYear);

        const instanceToUse = savedInstance ? savedInstance : { ...generated, id: '', user_id: '', created_at: '', updated_at: '' };
        // Parse the day directly from the date string to avoid timezone issues
        const day = parseInt(instanceToUse.instance_date.split('-')[2]);

        // Determine if paid (check both systems)
        let isPaid = false;
        let amountPaid: number | undefined;

        if (savedInstance && savedInstance.paid === 1) {
          isPaid = true;
          amountPaid = savedInstance.amount_paid ? Number(savedInstance.amount_paid) : undefined;
        } else if (payment && payment.paid === 1) {
          isPaid = true;
          amountPaid = payment.amount_paid ? Number(payment.amount_paid) : undefined;
        }

        if (!data[day]) data[day] = [];
        data[day].push({
          type: 'expense',
          description: expense.description || '',
          amount: Number(instanceToUse.amount),
          isPaid,
          expense,
          instance: savedInstance,
          amountPaid,
          dueDate: instanceToUse.instance_date,
        });
      });
    });

    return data;
  }, [incomeInstances, expenseInstances, incomeSources, expenses, selectedMonth, selectedYear, payments, getPaymentForExpense]);

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
    const firstDay = getFirstDayOfMonth(selectedMonth, selectedYear);
    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(
        <div key={`empty-${i}`} className="bg-slate-50 border border-slate-200 min-h-[120px]" />
      );
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const items = calendarData[day] || [];
      const isToday =
        day === currentDate.getDate() &&
        selectedMonth === currentDate.getMonth() &&
        selectedYear === currentDate.getFullYear();

      days.push(
        <div
          key={day}
          className={`border border-slate-200 min-h-[120px] p-2 ${
            isToday ? 'bg-blue-50 border-blue-400 border-2' : 'bg-white'
          }`}
        >
          <div className={`text-sm font-semibold mb-1 ${isToday ? 'text-blue-600' : 'text-slate-600'}`}>
            {day}
          </div>
          <div className="space-y-1 overflow-y-auto max-h-[90px]">
            {items.map((item, idx) => (
              <div
                key={idx}
                className={`text-xs p-1 rounded flex items-start gap-1 cursor-pointer transition-all shadow-md border-2 ${
                  item.type === 'income'
                    ? 'bg-green-100 text-green-800 hover:bg-green-200 border-green-400'
                    : item.isPaid
                    ? 'bg-blue-100 text-blue-800 hover:bg-blue-200 border-blue-400'
                    : 'bg-orange-100 text-orange-800 hover:bg-orange-200 border-orange-400'
                }`}
                onClick={(e) => {
                  setClickedItem({
                    item,
                    x: 0,
                    y: 0
                  });
                }}
              >
                {item.type === 'expense' && (
                  <span className="flex-shrink-0 mt-0.5">
                    {item.isPaid ? (
                      <Check size={12} className="text-green-600" />
                    ) : (
                      <X size={12} className="text-red-600" />
                    )}
                  </span>
                )}
                {item.type === 'expense' && item.expense?.auto_pay === 1 && (
                  <span className="flex-shrink-0 mt-0.5 font-bold text-blue-900">A</span>
                )}
                <div className="flex-1 min-w-0 overflow-hidden">
                  <div className={`truncate ${item.type === 'income' ? 'font-bold' : 'font-medium'}`}>
                    {item.description}
                  </div>
                  <div className="font-semibold truncate">
                    {item.type === 'expense' && item.isPaid && item.amountPaid !== undefined
                      ? `$${item.amountPaid.toFixed(2)}`
                      : `$${item.amount.toFixed(2)}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return days;
  };

  const handlePreviousMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const totalIncome = Object.values(calendarData)
    .flat()
    .filter(item => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);

  const totalExpenses = Object.values(calendarData)
    .flat()
    .filter(item => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0);

  const paidExpenses = Object.values(calendarData)
    .flat()
    .filter(item => item.type === 'expense' && item.isPaid)
    .reduce((sum, item) => sum + item.amount, 0);

  const unpaidExpenses = Object.values(calendarData)
    .flat()
    .filter(item => item.type === 'expense' && !item.isPaid)
    .reduce((sum, item) => sum + item.amount, 0);

  const handleTogglePayment = async (item: CalendarItem) => {
    if (!item.expense?.id) return;

    if (item.isPaid) {
      // Show unpaid confirmation dialog
      setShowUnpaidDialog(true);
    } else {
      // Show payment dialog to enter date and amount
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setPaymentAmount(item.expense.amount.toString());
      setShowPaymentDialog(true);
    }
  };

  const handleConfirmPayment = async () => {
    if (!clickedItem?.item.expense?.id) return;

    const item = clickedItem.item;
    const amountPaid = parseFloat(paymentAmount);

    if (isNaN(amountPaid) || amountPaid <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    if (!paymentDate) {
      alert('Please enter a payment date');
      return;
    }

    try {
      if (item.instance) {
        // Mark existing instance as paid
        await updateExpenseInstance(item.instance.id, {
          paid: 1,
          date_paid: paymentDate,
          amount_paid: amountPaid,
        });
      } else {
        // Create new instance and mark as paid
        await addExpenseInstance({
          expense_id: item.expense.id,
          instance_date: item.dueDate,
          amount: item.amount,
          notes: '',
          is_generated: false,
          paid: 1,
          date_paid: paymentDate,
          amount_paid: amountPaid,
        });
      }
      await refetchExpenseInstances();
      setShowPaymentDialog(false);
      setClickedItem(null);
    } catch (error) {
      console.error('Error marking as paid:', error);
      alert('Error marking as paid');
    }
  };

  const handleConfirmUnpaid = async () => {
    if (!clickedItem?.item.expense?.id || !clickedItem?.item.instance) return;

    try {
      // Mark existing instance as unpaid and reset to planned amount
      await updateExpenseInstance(clickedItem.item.instance.id, {
        paid: 0,
        date_paid: null,
        amount_paid: null,
        amount: clickedItem.item.expense.amount,
      });
      await refetchExpenseInstances();
      setShowUnpaidDialog(false);
      setClickedItem(null);
    } catch (error) {
      console.error('Error marking as unpaid:', error);
      alert('Error marking as unpaid');
    }
  };


  return (
    <div className="space-y-6 relative">
      {clickedItem && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black bg-opacity-50 overflow-auto"
            onClick={() => setClickedItem(null)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white text-slate-900 rounded-lg shadow-2xl p-4 max-w-sm border-2 border-black">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="font-bold text-base mb-1">{clickedItem.item.description}</div>
                    <div className="text-2xl font-bold text-emerald-600">
                      {formatCurrency(clickedItem.item.isPaid && clickedItem.item.amountPaid !== undefined
                        ? clickedItem.item.amountPaid
                        : clickedItem.item.amount)}
                    </div>
                    {clickedItem.item.isPaid && clickedItem.item.amountPaid !== undefined &&
                     clickedItem.item.amountPaid !== clickedItem.item.amount && (
                      <div className="text-xs text-slate-500 mt-1">
                        Expense Amount: {formatCurrency(clickedItem.item.amount)}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`px-2 py-1 rounded text-xs font-semibold ${
                      clickedItem.item.type === 'income'
                        ? 'bg-emerald-500 text-white'
                        : 'bg-orange-500 text-white'
                    }`}>
                      {clickedItem.item.type === 'income' ? 'Income' : 'Expense'}
                    </div>
                    <button
                      onClick={() => setClickedItem(null)}
                      className="text-slate-500 hover:text-slate-700"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>

                {clickedItem.item.type === 'income' && clickedItem.item.source && (
                  <div className="pt-2 border-t border-slate-200 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Frequency:</span>
                      <span className="font-medium">{clickedItem.item.source.frequency}</span>
                    </div>
                    {clickedItem.item.source.notes && (
                      <div className="pt-2">
                        <span className="text-slate-500 text-xs">Notes:</span>
                        <p className="text-sm mt-1">{clickedItem.item.source.notes}</p>
                      </div>
                    )}
                  </div>
                )}

                {clickedItem.item.type === 'expense' && clickedItem.item.expense && (
                  <div className="pt-2 border-t border-slate-200 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Category:</span>
                      <span className="font-medium">{clickedItem.item.expense.category}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Frequency:</span>
                      <span className="font-medium">{clickedItem.item.expense.frequency}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Status:</span>
                      <span className={`font-semibold ${clickedItem.item.isPaid ? 'text-emerald-600' : 'text-orange-600'}`}>
                        {clickedItem.item.isPaid ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>
                    {clickedItem.item.expense.auto_pay === 1 && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Auto Pay:</span>
                        <span className="font-semibold text-blue-600">Enabled</span>
                      </div>
                    )}
                    {clickedItem.item.expense.variable === 1 && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Type:</span>
                        <span className="font-medium">Variable</span>
                      </div>
                    )}
                    {clickedItem.item.expense.notes && (
                      <div className="pt-2">
                        <span className="text-slate-500 text-xs">Notes:</span>
                        <p className="text-sm mt-1">{clickedItem.item.expense.notes}</p>
                      </div>
                    )}
                    <div className="pt-3 mt-3 border-t border-slate-200">
                      <button
                        onClick={() => handleTogglePayment(clickedItem.item)}
                        className={`w-full py-2 px-4 rounded-lg font-semibold transition-all shadow-lg hover:shadow-xl ${
                          clickedItem.item.isPaid
                            ? 'bg-orange-500 hover:bg-orange-600 text-white'
                            : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                        }`}
                      >
                        {clickedItem.item.isPaid ? 'Mark as Unpaid' : 'Mark as Paid'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {showPaymentDialog && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black bg-opacity-50"
            onClick={() => setShowPaymentDialog(false)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
              <h3 className="text-xl font-bold text-slate-900 mb-4">Mark as Paid</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Date Paid
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Amount Paid
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowPaymentDialog(false)}
                  className="flex-1 px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmPayment}
                  className="flex-1 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 font-semibold"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {showUnpaidDialog && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black bg-opacity-50"
            onClick={() => setShowUnpaidDialog(false)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
              <h3 className="text-xl font-bold text-slate-900 mb-4">Mark as Unpaid</h3>
              <p className="text-slate-600 mb-6">
                Are you sure you want to mark this expense as unpaid? This will remove the payment information and reset the amount to the planned expense value.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowUnpaidDialog(false)}
                  className="flex-1 px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmUnpaid}
                  className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-semibold"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="flex gap-4 items-center justify-between flex-wrap bg-white p-4 rounded-xl shadow-2xl border-2 border-black hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
        <div className="flex gap-4 items-center">
          <button
            onClick={handlePreviousMonth}
            className="p-2 rounded-lg border-2 border-black bg-slate-100 text-slate-900 hover:bg-slate-200 transition-colors shadow-lg hover:shadow-xl"
          >
            <ChevronLeft size={24} />
          </button>

          <div className="flex gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Month</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="px-4 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]"
              >
                {months.map((month, index) => (
                  <option key={month} value={index}>
                    {month}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Year</label>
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
          </div>

          <button
            onClick={handleNextMonth}
            className="p-2 rounded-lg border-2 border-black bg-slate-100 text-slate-900 hover:bg-slate-200 transition-colors shadow-lg hover:shadow-xl"
          >
            <ChevronRight size={24} />
          </button>
        </div>

        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
            <span className="text-slate-600">Income</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-100 border border-blue-300 rounded"></div>
            <span className="text-slate-600">Paid</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-orange-100 border border-orange-300 rounded"></div>
            <span className="text-slate-600">Unpaid</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-2xl border-2 border-black p-4 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <div className="text-white/90 text-sm font-medium mb-1">Total Income</div>
          <div className="text-2xl font-bold">${totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-2xl border-2 border-black p-4 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <div className="text-white/90 text-sm font-medium mb-1">Total Expenses</div>
          <div className="text-2xl font-bold">${totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-2xl border-2 border-black p-4 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <div className="text-white/90 text-sm font-medium mb-1">Paid Expenses</div>
          <div className="text-2xl font-bold">${paidExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-2xl border-2 border-black p-4 text-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <div className="text-white/90 text-sm font-medium mb-1">Unpaid Expenses</div>
          <div className="text-2xl font-bold">${unpaidExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-4 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
        <div className="grid grid-cols-7 gap-0">
          {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
            <div
              key={day}
              className="bg-slate-100 border border-gray-300 bg-slate-100 text-slate-900 p-2 text-center font-semibold text-slate-600 text-sm"
            >
              {day}
            </div>
          ))}
          {renderCalendar()}
        </div>
      </div>
    </div>
  );
}
