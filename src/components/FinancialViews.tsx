import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { MonthlyView } from './MonthlyView';
import { AnnualView } from './AnnualView';
import { PageHeader } from './PageHeader';

export function FinancialViews() {
  const [activeView, setActiveView] = useState<'monthly' | 'annual'>('annual');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Views"
        description="View your income and expenses by month or year"
        icon={TrendingUp}
      />

      <div className="border-b border-slate-200">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveView('annual')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeView === 'annual'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Annual View
          </button>
          <button
            onClick={() => setActiveView('monthly')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeView === 'monthly'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Monthly View
          </button>
        </div>
      </div>

      {activeView === 'annual' && <AnnualView />}
      {activeView === 'monthly' && <MonthlyView />}
    </div>
  );
}
