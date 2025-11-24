import { TrendingUp, TrendingDown, DollarSign, PiggyBank, LayoutDashboard } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { useSavingsGoals } from '../hooks/useSavingsGoals';
import { formatCurrency, convertToMonthly } from '../lib/utils';
import { PageHeader } from './PageHeader';

export function Dashboard() {
  const { incomeSources } = useIncomeSources();
  const { expenses } = useExpenses();
  const { savingsGoals } = useSavingsGoals();

  const monthlyIncome = incomeSources
    .reduce((sum, s) => sum + convertToMonthly(s.amount, s.frequency.toLowerCase()), 0);

  const yearlyIncome = monthlyIncome * 12;

  const monthlyExpenses = expenses
    .reduce((sum, e) => sum + e.amount, 0);

  const yearlyExpenses = monthlyExpenses * 12;

  const netMonthly = monthlyIncome - monthlyExpenses;
  const netYearly = netMonthly * 12;

  const totalSavingsPercentage = savingsGoals
    .reduce((sum, g) => sum + g.target_percentage, 0);

  const monthlySavings = (netMonthly * totalSavingsPercentage) / 100;
  const yearlySavings = monthlySavings * 12;

  const afterSavings = netMonthly - monthlySavings;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Overview of your budget and finances"
        icon={LayoutDashboard}
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 overflow-hidden">
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-2xl p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200 overflow-hidden border-2 border-black">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-white uppercase tracking-wide">Monthly Income</span>
            <div className="p-2 bg-white/20 rounded-lg flex-shrink-0">
              <TrendingUp className="text-white" size={20} />
            </div>
          </div>
          <p className="text-xl md:text-2xl font-bold text-white mb-1 break-words">{formatCurrency(monthlyIncome)}</p>
          <p className="text-sm text-white/80 break-words">{formatCurrency(yearlyIncome)} yearly</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-2xl p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200 overflow-hidden border-2 border-black">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-white uppercase tracking-wide">Monthly Expenses</span>
            <div className="p-2 bg-white/20 rounded-lg flex-shrink-0">
              <TrendingDown className="text-white" size={20} />
            </div>
          </div>
          <p className="text-xl md:text-2xl font-bold text-white mb-1 break-words">{formatCurrency(monthlyExpenses)}</p>
          <p className="text-sm text-white/80 break-words">{formatCurrency(yearlyExpenses)} yearly</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-2xl p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200 overflow-hidden border-2 border-black">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-white uppercase tracking-wide">Net Income</span>
            <div className="p-2 bg-white/20 rounded-lg flex-shrink-0">
              <DollarSign className="text-white" size={20} />
            </div>
          </div>
          <p className="text-xl md:text-2xl font-bold text-white mb-1 break-words">{formatCurrency(netMonthly)}</p>
          <p className="text-sm text-white/80 break-words">{formatCurrency(netYearly)} yearly</p>
        </div>

        <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl shadow-2xl p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200 overflow-hidden border-2 border-black">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-white uppercase tracking-wide">Monthly Savings</span>
            <div className="p-2 bg-white/20 rounded-lg flex-shrink-0">
              <PiggyBank className="text-white" size={20} />
            </div>
          </div>
          <p className="text-xl md:text-2xl font-bold text-white mb-1 break-words">{formatCurrency(monthlySavings)}</p>
          <p className="text-sm text-white/80 break-words">{totalSavingsPercentage.toFixed(1)}% of net income</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <h3 className="text-xl font-bold text-slate-900 mb-6">Monthly Summary</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200">
              <span className="text-sm font-medium text-slate-600">Total Income</span>
              <span className="text-lg font-bold text-emerald-600">{formatCurrency(monthlyIncome)}</span>
            </div>
            <div className="flex justify-between items-center pb-4 border-b border-slate-200">
              <span className="text-sm font-medium text-slate-600">Total Expenses</span>
              <span className="text-lg font-bold text-rose-600">{formatCurrency(monthlyExpenses)}</span>
            </div>
            <div className="flex justify-between items-center pb-4 border-b border-slate-200">
              <span className="text-sm font-semibold text-slate-900">Net Income</span>
              <span className={`text-lg font-bold ${netMonthly >= 0 ? 'text-blue-600' : 'text-rose-600'}`}>
                {formatCurrency(netMonthly)}
              </span>
            </div>
            {totalSavingsPercentage > 0 && (
              <>
                <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                  <span className="text-sm font-medium text-slate-600">Savings ({totalSavingsPercentage.toFixed(1)}%)</span>
                  <span className="text-lg font-bold text-cyan-600">{formatCurrency(monthlySavings)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-slate-900">After Savings</span>
                  <span className="text-lg font-bold text-blue-600">{formatCurrency(afterSavings)}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <h3 className="text-xl font-bold text-slate-900 mb-6">Yearly Projection</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200">
              <span className="text-sm font-medium text-slate-600">Total Income</span>
              <span className="text-lg font-bold text-emerald-600">{formatCurrency(yearlyIncome)}</span>
            </div>
            <div className="flex justify-between items-center pb-4 border-b border-slate-200">
              <span className="text-sm font-medium text-slate-600">Total Expenses</span>
              <span className="text-lg font-bold text-rose-600">{formatCurrency(yearlyExpenses)}</span>
            </div>
            <div className="flex justify-between items-center pb-4 border-b border-slate-200">
              <span className="text-sm font-semibold text-slate-900">Net Income</span>
              <span className={`text-lg font-bold ${netYearly >= 0 ? 'text-blue-600' : 'text-rose-600'}`}>
                {formatCurrency(netYearly)}
              </span>
            </div>
            {totalSavingsPercentage > 0 && (
              <>
                <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                  <span className="text-sm font-medium text-slate-600">Savings</span>
                  <span className="text-lg font-bold text-cyan-600">{formatCurrency(yearlySavings)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-slate-900">After Savings</span>
                  <span className="text-lg font-bold text-blue-600">{formatCurrency(afterSavings * 12)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {expenses.length > 0 && (
        <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
          <h3 className="text-xl font-bold text-slate-900 mb-6">Top Expenses</h3>
          <div className="space-y-3">
            {expenses
              .sort((a, b) => b.amount - a.amount)
              .slice(0, 5)
              .map((expense) => (
                <div key={expense.id} className="flex justify-between items-center py-3 border-b border-slate-200 last:border-0 hover:bg-slate-100 px-3 -mx-3 rounded-lg transition-colors">
                  <div>
                    <p className="font-semibold text-slate-900">{expense.description}</p>
                    <p className="text-sm text-slate-500">{expense.category}</p>
                  </div>
                  <p className="text-lg font-bold text-slate-900">{formatCurrency(expense.amount)}</p>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
