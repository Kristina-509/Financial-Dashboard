import { useState } from 'react';
import { CreditCard } from 'lucide-react';
import { BillPayment } from './BillPayment';
import { CalendarView } from './CalendarView';
import { PageHeader } from './PageHeader';

export function BillManagement() {
  const [activeView, setActiveView] = useState<'payment' | 'calendar'>('payment');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bill Manager"
        description="Manage bill payments and view your financial calendar"
        icon={CreditCard}
      />

      <div className="border-b border-slate-200">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveView('payment')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeView === 'payment'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Bill Payment
          </button>
          <button
            onClick={() => setActiveView('calendar')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeView === 'calendar'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Calendar View
          </button>
        </div>
      </div>

      {activeView === 'payment' && <BillPayment />}
      {activeView === 'calendar' && <CalendarView />}
    </div>
  );
}
