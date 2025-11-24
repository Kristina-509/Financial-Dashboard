import { useState, useMemo } from 'react';
import { Printer, ArrowLeft } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import type { Income } from '../lib/supabase';

interface IncomeReportProps {
  onBack?: () => void;
}

export function IncomeReport({ onBack }: IncomeReportProps) {
  const { incomeSources } = useIncomeSources();
  const [filterOwner, setFilterOwner] = useState<string>('all');
  const [filterFrequency, setFilterFrequency] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('source');

  const owners = useMemo(() => {
    const ownerSet = new Set(incomeSources.map(i => i.owner).filter(Boolean));
    return Array.from(ownerSet).sort();
  }, [incomeSources]);

  const filteredIncome = useMemo(() => {
    return incomeSources.filter(income => {
      if (filterOwner !== 'all' && income.owner !== filterOwner) return false;
      if (filterFrequency !== 'all' && income.frequency?.toLowerCase() !== filterFrequency) return false;
      return true;
    });
  }, [incomeSources, filterOwner, filterFrequency]);

  const sortIncome = (incomeList: Income[]) => {
    if (sortBy === 'none') return incomeList;

    return [...incomeList].sort((a, b) => {
      if (sortBy === 'source') {
        return (a.source || '').localeCompare(b.source || '');
      }
      if (sortBy === 'owner') {
        return (a.owner || '').localeCompare(b.owner || '');
      }
      if (sortBy === 'frequency') {
        return (a.frequency || '').localeCompare(b.frequency || '');
      }
      if (sortBy === 'amount') {
        return Number(b.amount) - Number(a.amount);
      }
      return 0;
    });
  };

  const createIncomeWithSubtotals = (incomeList: Income[]) => {
    const sorted = sortIncome(incomeList);

    if (sortBy === 'none' || sortBy === 'source' || sortBy === 'amount') {
      return sorted;
    }

    const grouped: Array<Income | { isSubtotal: true; label: string; total: number; count: number }> = [];
    let currentGroup: string | null = null;
    let groupTotal = 0;
    let groupCount = 0;

    sorted.forEach((income, index) => {
      let groupKey: string;

      if (sortBy === 'owner') {
        groupKey = income.owner || 'No Owner';
      } else {
        groupKey = income.frequency || 'No Frequency';
      }

      if (currentGroup !== groupKey) {
        if (currentGroup !== null) {
          grouped.push({
            isSubtotal: true,
            label: `${currentGroup} Subtotal`,
            total: groupTotal,
            count: groupCount
          });
        }
        currentGroup = groupKey;
        groupTotal = 0;
        groupCount = 0;
      }

      grouped.push(income);
      groupTotal += Number(income.amount);
      groupCount++;

      if (index === sorted.length - 1) {
        grouped.push({
          isSubtotal: true,
          label: `${currentGroup} Subtotal`,
          total: groupTotal,
          count: groupCount
        });
      }
    });

    return grouped;
  };

  const sortedIncome = useMemo(() => createIncomeWithSubtotals(filteredIncome), [filteredIncome, sortBy]);

  const grandTotal = filteredIncome.reduce((sum, income) => sum + Number(income.amount), 0);

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="print:hidden flex items-center justify-between">
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-900 hover:text-gray-300 transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="font-medium">Back to Reports</span>
          </button>
        )}
      </div>
      <div className="print:hidden flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Income Report</h2>
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Printer size={20} />
          Print Report
        </button>
      </div>

      <div className="print:hidden bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Owner</label>
            <select
              value={filterOwner}
              onChange={(e) => setFilterOwner(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Owners</option>
              {owners.map(owner => (
                <option key={owner} value={owner}>{owner}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Frequency</label>
            <select
              value={filterFrequency}
              onChange={(e) => setFilterFrequency(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Frequencies</option>
              <option value="monthly">Monthly</option>
              <option value="bi-weekly">Bi-Weekly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="none">None</option>
              <option value="source">Source</option>
              <option value="owner">Owner</option>
              <option value="frequency">Frequency</option>
              <option value="amount">Amount</option>
            </select>
          </div>
        </div>
      </div>

      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Income Report</h1>
        <p className="text-lg text-slate-600 mt-2">Complete Income List</p>
      </div>

      <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-slate-900 shadow-lg print:shadow-none">
        <div className="text-green-100 text-sm font-medium mb-2">Grand Total</div>
        <div className="text-3xl font-bold">{formatCurrency(grandTotal)}</div>
        <div className="text-green-100 text-sm mt-1">{filteredIncome.length} income source(s)</div>
      </div>

      <div className="bg-white rounded-lg shadow-sm print:shadow-none border print:border-gray-300">
        <div className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Income Details</h3>
          <div className="overflow-x-auto print:overflow-visible print:overflow-visible">
            <table className="w-full">
              <thead className="bg-slate-100 print:bg-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Source</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Owner</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Frequency</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Start Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">End Date</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sortedIncome.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No income sources found
                    </td>
                  </tr>
                ) : (
                  sortedIncome.map((item, index) => {
                    if ('isSubtotal' in item) {
                      return (
                        <tr key={`subtotal-${index}`} className="bg-blue-100 font-bold print:bg-slate-100">
                          <td colSpan={5} className="px-4 py-3 text-sm text-blue-900 print:text-slate-900">
                            {item.label} ({item.count} items)
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-blue-900 print:text-slate-900">
                            {formatCurrency(item.total)}
                          </td>
                          <td></td>
                        </tr>
                      );
                    }

                    const income = item as Income;
                    return (
                      <tr key={income.id} className="hover:bg-slate-100 print:hover:bg-transparent">
                        <td className="px-4 py-3 text-sm text-slate-900">{income.source}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{income.owner || '-'}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{income.frequency}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{income.start_date || '-'}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{income.end_date || '-'}</td>
                        <td className="px-4 py-3 text-sm text-right font-semibold text-slate-900">
                          {formatCurrency(Number(income.amount))}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600">{income.notes || '-'}</td>
                      </tr>
                    );
                  })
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
          .print\\:bg-slate-100 {
            background-color: #f3f4f6 !important;
          }
          .print\\:text-slate-900 {
            color: #111827 !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:border-gray-300 {
            border-color: #d1d5db !important;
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
