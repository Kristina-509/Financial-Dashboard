import { useState, useMemo } from 'react';
import { Receipt, ShoppingCart, Lightbulb } from 'lucide-react';
import { ExpensesManager } from './ExpensesManager';
import { useExpenses } from '../hooks/useExpenses';
import { formatCurrency } from '../lib/utils';
import { PageHeader } from './PageHeader';

export function ExpensesView() {
  const [activeTab, setActiveTab] = useState<'bills' | 'living' | 'needs_wants'>('bills');
  const { expenses } = useExpenses();

  const { billExpenses, livingExpenses, needsWantsExpenses, totalBills, totalLiving, totalNeedsWants, totalMonthly } = useMemo(() => {
    const bills = expenses.filter(e => (e as any).expense_type === 'bill');
    const living = expenses.filter(e => (e as any).expense_type === 'living');
    const needsWants = expenses.filter(e => (e as any).expense_type === 'needs_wants');

    const billsTotal = bills.reduce((sum, e) => sum + Number(e.amount), 0);
    const livingTotal = living.reduce((sum, e) => sum + Number(e.amount), 0);
    const needsWantsTotal = needsWants.reduce((sum, e) => sum + Number(e.amount), 0);
    const monthlyTotal = billsTotal + livingTotal;

    return {
      billExpenses: bills,
      livingExpenses: living,
      needsWantsExpenses: needsWants,
      totalBills: billsTotal,
      totalLiving: livingTotal,
      totalNeedsWants: needsWantsTotal,
      totalMonthly: monthlyTotal
    };
  }, [expenses]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Expense Manager"
        description="Organize and track all your expenses by category"
        icon={Receipt}
      />
      <div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-4 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Total Monthly Expenses</p>
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalMonthly)}</p>
          </div>
          <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-4 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Total Monthly Bill Expenses</p>
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalBills)}</p>
          </div>
          <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-4 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Total Monthly Living Expenses</p>
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalLiving)}</p>
          </div>
          <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-4 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Total Monthly Discretionary Expenses</p>
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalNeedsWants)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-2xl border-2 border-black overflow-hidden hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
        <div className="flex gap-2 p-3 bg-slate-50 border-b border-slate-200">
          <button
            onClick={() => setActiveTab('bills')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold transition-all duration-200 rounded-lg ${
              activeTab === 'bills'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-900 shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Receipt size={20} />
            Bill Expense Manager
          </button>
          <button
            onClick={() => setActiveTab('living')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold transition-all duration-200 rounded-lg ${
              activeTab === 'living'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-900 shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <ShoppingCart size={20} />
            Living Expense Manager
          </button>
          <button
            onClick={() => setActiveTab('needs_wants')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold transition-all duration-200 rounded-lg ${
              activeTab === 'needs_wants'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-900 shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Lightbulb size={20} />
            Discretionary Expense Manager
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'bills' && <ExpensesManager type="bill" />}
          {activeTab === 'living' && <ExpensesManager type="living" />}
          {activeTab === 'needs_wants' && <ExpensesManager type="needs_wants" />}
        </div>
      </div>
    </div>
  );
}
