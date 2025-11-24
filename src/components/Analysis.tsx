import { useState } from 'react';
import { Calculator, TrendingUp, DollarSign, Calendar, PieChart, Award, BarChart3, Bell, LineChart, Activity } from 'lucide-react';
import { SalaryAnalysis } from './SalaryAnalysis';
import { CashFlowReport } from './CashFlowReport';
import { ExpenseTrendsReport } from './ExpenseTrendsReport';
import { SeasonalPatternsReport } from './SeasonalPatternsReport';
import { CategoryBreakdownReport } from './CategoryBreakdownReport';
import { Top5ExpensesReport } from './Top5ExpensesReport';
import { VariableVsFixedReport } from './VariableVsFixedReport';
import { UpcomingBillsDashboard } from './UpcomingBillsDashboard';
import { AnnualExpenseForecast } from './AnnualExpenseForecast';
import { IncomeStabilityReport } from './IncomeStabilityReport';
import { PageHeader } from './PageHeader';

export function Analysis() {
  const [activeTab, setActiveTab] = useState<'salary' | 'cashflow' | 'trends' | 'seasonal' | 'categories' | 'top5' | 'variable' | 'upcoming-bills' | 'annual-forecast' | 'income-stability'>('salary');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analysis & Reports"
        description="Analyze your financial data with comprehensive reports and insights"
        icon={Calculator}
      />

      <div className="bg-white rounded-xl shadow-2xl border-2 border-black hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
        <div className="flex gap-2 p-2 border-b-2 border-gray-300 overflow-x-auto">
          <button
            onClick={() => setActiveTab('salary')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'salary'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calculator size={20} />
            Salary Analysis
          </button>
          <button
            onClick={() => setActiveTab('cashflow')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'cashflow'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <DollarSign size={20} />
            Cash Flow
          </button>
          <button
            onClick={() => setActiveTab('trends')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'trends'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <TrendingUp size={20} />
            Expense Trends
          </button>
          <button
            onClick={() => setActiveTab('seasonal')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'seasonal'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calendar size={20} />
            Seasonal Patterns
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'categories'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <PieChart size={20} />
            Categories
          </button>
          <button
            onClick={() => setActiveTab('top5')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'top5'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Award size={20} />
            Top 5
          </button>
          <button
            onClick={() => setActiveTab('variable')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'variable'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BarChart3 size={20} />
            Variable vs Fixed
          </button>
          <button
            onClick={() => setActiveTab('upcoming-bills')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'upcoming-bills'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Bell size={20} />
            Upcoming Bills
          </button>
          <button
            onClick={() => setActiveTab('annual-forecast')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'annual-forecast'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <LineChart size={20} />
            Annual Forecast
          </button>
          <button
            onClick={() => setActiveTab('income-stability')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors rounded-lg border-2 whitespace-nowrap ${
              activeTab === 'income-stability'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-gray-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Activity size={20} />
            Income Stability
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'salary' && <SalaryAnalysis />}
          {activeTab === 'cashflow' && <CashFlowReport />}
          {activeTab === 'trends' && <ExpenseTrendsReport />}
          {activeTab === 'seasonal' && <SeasonalPatternsReport />}
          {activeTab === 'categories' && <CategoryBreakdownReport />}
          {activeTab === 'top5' && <Top5ExpensesReport />}
          {activeTab === 'variable' && <VariableVsFixedReport />}
          {activeTab === 'upcoming-bills' && <UpcomingBillsDashboard />}
          {activeTab === 'annual-forecast' && <AnnualExpenseForecast />}
          {activeTab === 'income-stability' && <IncomeStabilityReport />}
        </div>
      </div>
    </div>
  );
}
