import { useState, useMemo } from 'react';
import { Calendar, Printer, DollarSign, FileText, Receipt, Wallet, Users, TrendingUp, Check, AlertTriangle, BarChart3, PiggyBank, Target, LineChart, ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from './PageHeader';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { usePayments } from '../hooks/usePayments';
import { getPaymentDatesForMonth } from '../lib/dateUtils';
import { ExpensesReport } from './ExpensesReport';
import { IncomeReport } from './IncomeReport';
import { SpendingByOwnerReport } from './SpendingByOwnerReport';
import { OwnerContributionReport } from './OwnerContributionReport';
import { AutoPayManualPayReport } from './AutoPayManualPayReport';
import { LatePaymentReport } from './LatePaymentReport';
import { PaymentSuccessRateReport } from './PaymentSuccessRateReport';
import { SavingsRateTracker } from './SavingsRateTracker';
import { BudgetVsActualReport } from './BudgetVsActualReport';
import { SurplusDeficitTimeline } from './SurplusDeficitTimeline';
import type { Income, Expense } from '../lib/supabase';

type TransactionItem = {
  date: Date;
  type: 'income' | 'expense';
  description: string;
  category: string;
  amount: number;
  isPaid?: boolean;
  source?: Income;
  expense?: Expense;
};

export function Reports() {
  const [activeTab, setActiveTab] = useState<'running' | 'expenses' | 'income' | 'owner-spending' | 'owner-contribution' | 'auto-pay' | 'late-payment' | 'success-rate' | 'savings-rate' | 'budget-actual' | 'surplus-deficit'>('running');
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [startingBalance, setStartingBalance] = useState<string>('0');

  const { incomeSources } = useIncomeSources();
  const { expenses } = useExpenses();
  const { getPaymentForExpense } = usePayments(selectedMonth + 1, selectedYear);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 10 }, (_, i) => currentDate.getFullYear() - 2 + i);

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

  const transactions = useMemo(() => {
    const items: TransactionItem[] = [];

    const selectedDate = new Date(selectedYear, selectedMonth, 1);
    const monthStart = new Date(selectedYear, selectedMonth, 1);
    const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);

    incomeSources.forEach(income => {
      if (!income.start_date) return;

      const startDate = new Date(income.start_date);
      if (startDate > monthEnd) return;

      if (income.end_date) {
        const endDate = new Date(income.end_date);
        if (endDate < monthStart) return;
      }

      const paymentDates = getPaymentDatesForMonth(income, selectedYear, selectedMonth);

      paymentDates.forEach(date => {
        items.push({
          date,
          type: 'income',
          description: income.source,
          category: 'Income',
          amount: Number(income.amount),
          source: income,
        });
      });
    });

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      let shouldInclude = false;
      let transactionDate: Date | null = null;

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
          transactionDate = new Date(selectedYear, selectedMonth, day);
        } else {
          transactionDate = new Date(selectedYear, selectedMonth, 1);
        }
        shouldInclude = true;
      } else if (frequency === 'yearly') {
        if (!expense.due_date) return;

        const dueDate = new Date(expense.due_date);
        const expenseMonth = dueDate.getMonth();
        const expenseYear = dueDate.getFullYear();

        if (expenseMonth !== selectedMonth) return;

        if (expense.end_date) {
          const endDate = new Date(expense.end_date);
          if (selectedYear > endDate.getFullYear()) return;
        }

        if (selectedYear >= expenseYear) {
          transactionDate = new Date(selectedYear, selectedMonth, dueDate.getDate());
          shouldInclude = true;
        }
      } else if (frequency === 'one-time') {
        if (!expense.due_date) return;

        const dueDate = new Date(expense.due_date);
        if (dueDate.getMonth() === selectedMonth && dueDate.getFullYear() === selectedYear) {
          transactionDate = dueDate;
          shouldInclude = true;
        }
      }

      if (shouldInclude && transactionDate) {
        const payment = getPaymentForExpense(expense.id, selectedMonth + 1, selectedYear);
        items.push({
          date: transactionDate,
          type: 'expense',
          description: expense.description || '',
          category: expense.category || 'Uncategorized',
          amount: Number(expense.amount),
          isPaid: payment !== null,
          expense,
        });
      }
    });

    return items.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [incomeSources, expenses, selectedMonth, selectedYear, getPaymentForExpense]);

  const runningBalances = useMemo(() => {
    let balance = parseFloat(startingBalance) || 0;
    return transactions.map(transaction => {
      if (transaction.type === 'income') {
        balance += transaction.amount;
      } else {
        balance -= transaction.amount;
      }
      return balance;
    });
  }, [transactions, startingBalance]);

  const handlePrint = () => {
    window.print();
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const paidExpenses = transactions
    .filter(t => t.type === 'expense' && t.isPaid)
    .reduce((sum, t) => sum + t.amount, 0);

  const unpaidExpenses = transactions
    .filter(t => t.type === 'expense' && !t.isPaid)
    .reduce((sum, t) => sum + t.amount, 0);

  const endingBalance = parseFloat(startingBalance) + totalIncome - totalExpenses;

  if (activeTab === 'expenses') {
    return <ExpensesReport onBack={() => setActiveTab('running')} />;
  }

  if (activeTab === 'income') {
    return <IncomeReport onBack={() => setActiveTab('running')} />;
  }

  if (activeTab === 'owner-spending') {
    return <SpendingByOwnerReport onBack={() => setActiveTab('running')} />;
  }

  if (activeTab === 'owner-contribution') {
    return <OwnerContributionReport onBack={() => setActiveTab('running')} />;
  }

  if (activeTab === 'auto-pay') {
    return <AutoPayManualPayReport onBack={() => setActiveTab('running')} />;
  }

  if (activeTab === 'late-payment') {
    return <LatePaymentReport onBack={() => setActiveTab('running')} />;
  }

  if (activeTab === 'success-rate') {
    return <PaymentSuccessRateReport onBack={() => setActiveTab('running')} />;
  }

  if (activeTab === 'savings-rate') {
    return <SavingsRateTracker onBack={() => setActiveTab('running')} />;
  }

  if (activeTab === 'budget-actual') {
    return <BudgetVsActualReport onBack={() => setActiveTab('running')} />;
  }

  if (activeTab === 'surplus-deficit') {
    return <SurplusDeficitTimeline onBack={() => setActiveTab('running')} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Comprehensive financial reports and budget tracking"
        icon={FileText}
      />
      <div className="print:hidden bg-white rounded-xl shadow-2xl border-2 border-black hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
        <div className="flex gap-2 p-2 border-b-2 border-gray-300 overflow-x-auto">
          <button
            onClick={() => setActiveTab('running')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'running'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calendar size={20} />
            Running Budget
          </button>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'expenses'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Receipt size={20} />
            Expenses Report
          </button>
          <button
            onClick={() => setActiveTab('income')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'income'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Wallet size={20} />
            Income Report
          </button>
          <button
            onClick={() => setActiveTab('owner-spending')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'owner-spending'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users size={20} />
            Owner Spending
          </button>
          <button
            onClick={() => setActiveTab('owner-contribution')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'owner-contribution'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <TrendingUp size={20} />
            Owner Contributions
          </button>
          <button
            onClick={() => setActiveTab('auto-pay')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'auto-pay'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Check size={20} />
            Auto-Pay vs Manual
          </button>
          <button
            onClick={() => setActiveTab('late-payment')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'late-payment'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <AlertTriangle size={20} />
            Late Payments
          </button>
          <button
            onClick={() => setActiveTab('success-rate')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'success-rate'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BarChart3 size={20} />
            Payment Success Rate
          </button>
          <button
            onClick={() => setActiveTab('savings-rate')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'savings-rate'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <PiggyBank size={20} />
            Savings Rate
          </button>
          <button
            onClick={() => setActiveTab('budget-actual')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'budget-actual'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Target size={20} />
            Budget vs Actual
          </button>
          <button
            onClick={() => setActiveTab('surplus-deficit')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'surplus-deficit'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <LineChart size={20} />
            Surplus/Deficit
          </button>
        </div>
      </div>

      <div className="print:hidden bg-blue-600 rounded-2xl shadow-2xl border-2 border-black p-6 space-y-4 hover:shadow-[0_25px_60px_rgba(0,0,0,0.6)] transition-all duration-300">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Calendar className="text-slate-900" size={32} />
            <h2 className="text-2xl font-bold text-slate-900">Running Budget Report</h2>
          </div>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Printer size={20} />
            Print Report
          </button>
        </div>

        <div className="flex gap-4 items-center flex-wrap">
          <button
            onClick={handlePreviousMonth}
            className="p-2 rounded-lg border-2 border-white bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl"
          >
            <ChevronLeft size={24} />
          </button>

          <div>
            <label className="block text-sm font-medium text-slate-900 mb-1">Month</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-4 py-2 border-2 border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              {months.map((month, index) => (
                <option key={month} value={index}>
                  {month}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-900 mb-1">Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-4 py-2 border-2 border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              {years.map(year => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleNextMonth}
            className="p-2 rounded-lg border-2 border-white bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl"
          >
            <ChevronRight size={24} />
          </button>

          <div>
            <label className="block text-sm font-medium text-slate-900 mb-1">Starting Balance</label>
            <input
              type="number"
              step="0.01"
              value={startingBalance}
              onChange={(e) => setStartingBalance(e.target.value)}
              className="px-4 py-2 border-2 border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300 w-40"
              placeholder="0.00"
            />
          </div>
        </div>
      </div>

      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Running Budget Report</h1>
        <p className="text-lg text-slate-600 mt-2">
          {months[selectedMonth]} {selectedYear}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:grid-cols-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-2xl border-2 border-black p-6 text-slate-900 print:shadow-none print:border-0">
          <div className="text-slate-900/90 text-sm font-medium mb-2">Starting Balance</div>
          <div className="text-2xl font-bold">{formatCurrency(parseFloat(startingBalance))}</div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-2xl border-2 border-black p-6 text-slate-900 print:shadow-none print:border-0">
          <div className="text-slate-900/90 text-sm font-medium mb-2">Total Income</div>
          <div className="text-2xl font-bold">{formatCurrency(totalIncome)}</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-2xl border-2 border-black p-6 text-slate-900 print:shadow-none print:border-0">
          <div className="text-slate-900/90 text-sm font-medium mb-2">Total Expenses</div>
          <div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div>
          <div className="text-slate-900/90 text-xs mt-1">
            Paid: {formatCurrency(paidExpenses)} | Unpaid: {formatCurrency(unpaidExpenses)}
          </div>
        </div>

        <div className={`bg-gradient-to-br ${endingBalance >= 0 ? 'from-teal-500 to-teal-600' : 'from-red-500 to-red-600'} rounded-xl shadow-2xl border-2 border-black p-6 text-slate-900 print:shadow-none print:border-0`}>
          <div className="text-slate-900/90 text-sm font-medium mb-2">Ending Balance</div>
          <div className="text-2xl font-bold">{formatCurrency(endingBalance)}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-2xl border-2 border-black print:shadow-none print:border print:border-gray-300 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
        <div className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Chronological Transaction Flow</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-100 print:bg-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Type</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Category</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Description</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Amount</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Status</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Running Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No transactions for this month
                    </td>
                  </tr>
                ) : (
                  transactions.map((transaction, index) => (
                    <tr key={index} className={`hover:bg-slate-100 print:hover:bg-transparent ${transaction.type === 'income' ? 'bg-green-50 print:bg-transparent' : ''}`}>
                      <td className="px-4 py-3 text-sm text-slate-900 font-medium">
                        {formatDate(transaction.date)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                          transaction.type === 'income'
                            ? 'bg-green-100 text-green-700 print:bg-transparent print:border print:border-green-700'
                            : 'bg-orange-100 text-orange-700 print:bg-transparent print:border print:border-orange-700'
                        }`}>
                          {transaction.type === 'income' ? (
                            <>
                              <DollarSign size={12} />
                              Income
                            </>
                          ) : (
                            'Expense'
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {transaction.category}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900">
                        {transaction.description}
                      </td>
                      <td className={`px-4 py-3 text-sm text-right font-semibold ${
                        transaction.type === 'income' ? 'text-green-600' : 'text-orange-600'
                      }`}>
                        {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        {transaction.type === 'expense' && (
                          <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                            transaction.isPaid
                              ? 'bg-blue-100 text-blue-700 print:bg-transparent print:border print:border-blue-700'
                              : 'bg-yellow-100 text-yellow-700 print:bg-transparent print:border print:border-yellow-700'
                          }`}>
                            {transaction.isPaid ? 'Paid' : 'Unpaid'}
                          </span>
                        )}
                      </td>
                      <td className={`px-4 py-3 text-sm text-right font-bold ${
                        runningBalances[index] >= 0 ? 'text-teal-600' : 'text-red-600'
                      }`}>
                        {formatCurrency(runningBalances[index])}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .space-y-6, .space-y-6 * {
            visibility: visible;
          }
          .space-y-6 {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:block {
            display: block !important;
          }
          .print\\:bg-transparent {
            background-color: transparent !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:border-gray-300 {
            border-color: #d1d5db !important;
          }
          .print\\:grid-cols-4 {
            grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
          }
          .print\\:border {
            border-width: 1px !important;
          }
          table {
            page-break-inside: auto;
          }
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          thead {
            display: table-header-group;
          }
        }
      `}</style>
    </div>
  );
}
