import { useState, useMemo } from 'react';
import { Printer, ArrowLeft } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import type { Expense } from '../lib/supabase';

interface ExpensesReportProps {
  onBack?: () => void;
}

export function ExpensesReport({ onBack }: ExpensesReportProps) {
  const { expenses } = useExpenses();
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterOwner, setFilterOwner] = useState<string>('all');
  const [filterFrequency, setFilterFrequency] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('category');

  const categories = useMemo(() => {
    const cats = new Set(expenses.map(e => e.category).filter(Boolean));
    return Array.from(cats).sort();
  }, [expenses]);

  const owners = useMemo(() => {
    const ownerSet = new Set(expenses.map(e => e.owner).filter(Boolean));
    return Array.from(ownerSet).sort();
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
      if (filterType !== 'all' && (expense as any).expense_type !== filterType) return false;
      if (filterCategory !== 'all' && expense.category !== filterCategory) return false;
      if (filterOwner !== 'all' && expense.owner !== filterOwner) return false;
      if (filterFrequency !== 'all' && expense.frequency?.toLowerCase() !== filterFrequency) return false;
      return true;
    });
  }, [expenses, filterType, filterCategory, filterOwner, filterFrequency]);

  const sortExpenses = (expenseList: Expense[]) => {
    if (sortBy === 'none') return expenseList;

    return [...expenseList].sort((a, b) => {
      if (sortBy === 'category') {
        return (a.category || '').localeCompare(b.category || '');
      }
      if (sortBy === 'owner') {
        return (a.owner || '').localeCompare(b.owner || '');
      }
      if (sortBy === 'type') {
        return ((a as any).expense_type || '').localeCompare((b as any).expense_type || '');
      }
      if (sortBy === 'frequency') {
        return (a.frequency || '').localeCompare(b.frequency || '');
      }
      if (sortBy === 'amount') {
        return Number(b.amount) - Number(a.amount);
      }
      if (sortBy === 'description') {
        return (a.description || '').localeCompare(b.description || '');
      }
      return 0;
    });
  };

  const createExpensesWithSubtotals = (expenseList: Expense[]) => {
    const sorted = sortExpenses(expenseList);

    if (sortBy === 'none' || sortBy === 'description' || sortBy === 'amount') {
      return sorted;
    }

    const grouped: Array<Expense | { isSubtotal: true; label: string; total: number; count: number }> = [];
    let currentGroup: string | null = null;
    let groupTotal = 0;
    let groupCount = 0;

    sorted.forEach((expense, index) => {
      let groupKey: string;

      if (sortBy === 'category') {
        groupKey = expense.category || 'No Category';
      } else if (sortBy === 'owner') {
        groupKey = expense.owner || 'No Owner';
      } else if (sortBy === 'type') {
        groupKey = (expense as any).expense_type || 'No Type';
      } else {
        groupKey = expense.frequency || 'No Frequency';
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

      grouped.push(expense);
      groupTotal += Number(expense.amount);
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

  const sortedExpenses = useMemo(() => createExpensesWithSubtotals(filteredExpenses), [filteredExpenses, sortBy]);

  const grandTotal = filteredExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0);

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getExpenseTypeLabel = (type: string) => {
    if (type === 'bill') return 'Bill';
    if (type === 'living') return 'Living';
    if (type === 'needs_wants') return 'Needs/Wants';
    return type;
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
        <h2 className="text-2xl font-bold text-slate-900">Expenses Report</h2>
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
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Expense Type</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              <option value="bill">Bills</option>
              <option value="living">Living</option>
              <option value="needs_wants">Needs/Wants</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Category</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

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
              <option value="yearly">Yearly</option>
              <option value="one-time">One-Time</option>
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
              <option value="category">Category</option>
              <option value="owner">Owner</option>
              <option value="type">Expense Type</option>
              <option value="frequency">Frequency</option>
              <option value="amount">Amount</option>
              <option value="description">Description</option>
            </select>
          </div>
        </div>
      </div>

      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Expenses Report</h1>
        <p className="text-lg text-slate-600 mt-2">Complete Expenses List</p>
      </div>

      <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-6 text-slate-900 shadow-lg print:shadow-none">
        <div className="text-orange-100 text-sm font-medium mb-2">Grand Total</div>
        <div className="text-3xl font-bold">{formatCurrency(grandTotal)}</div>
        <div className="text-orange-100 text-sm mt-1">{filteredExpenses.length} expense(s)</div>
      </div>

      <div className="bg-white rounded-lg shadow-sm print:shadow-none border print:border-gray-300">
        <div className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Expense Details</h3>
          <div className="overflow-x-auto print:overflow-visible print:overflow-visible">
            <table className="w-full">
              <thead className="bg-slate-100 print:bg-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Type</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Category</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Description</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Owner</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Frequency</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Due Date</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Amount</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Variable</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Auto Pay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sortedExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      No expenses found
                    </td>
                  </tr>
                ) : (
                  sortedExpenses.map((item, index) => {
                    if ('isSubtotal' in item) {
                      return (
                        <tr key={`subtotal-${index}`} className="bg-blue-100 font-bold print:bg-slate-100">
                          <td colSpan={6} className="px-4 py-3 text-sm text-blue-900 print:text-slate-900">
                            {item.label} ({item.count} items)
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-blue-900 print:text-slate-900">
                            {formatCurrency(item.total)}
                          </td>
                          <td colSpan={2}></td>
                        </tr>
                      );
                    }

                    const expense = item as Expense;
                    return (
                      <tr key={expense.id} className="hover:bg-slate-100 print:hover:bg-transparent">
                        <td className="px-4 py-3 text-sm text-slate-600">
                          {getExpenseTypeLabel((expense as any).expense_type)}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-900">{expense.category}</td>
                        <td className="px-4 py-3 text-sm text-slate-900">{expense.description}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{expense.owner || '-'}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{expense.frequency}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{expense.due_date || '-'}</td>
                        <td className="px-4 py-3 text-sm text-right font-semibold text-slate-900">
                          {formatCurrency(Number(expense.amount))}
                        </td>
                        <td className="px-4 py-3 text-sm text-center text-slate-600">
                          {expense.variable === 1 ? 'Yes' : 'No'}
                        </td>
                        <td className="px-4 py-3 text-sm text-center text-slate-600">
                          {expense.auto_pay === 1 ? 'Yes' : 'No'}
                        </td>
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
