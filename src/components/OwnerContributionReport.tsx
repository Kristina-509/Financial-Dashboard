import { useState, useMemo } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { useExpenses } from '../hooks/useExpenses';
import { useOwners } from '../hooks/useOwners';
import { getPaymentDatesForMonth, getExpenseOccurrencesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

interface OwnerContributionReportProps {
  onBack?: () => void;
}

export function OwnerContributionReport({ onBack }: OwnerContributionReportProps) {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { incomeSources } = useIncomeSources();
  const { expenses } = useExpenses();
  const { owners: billOwners } = useOwners('bill');
  const { owners: livingOwners } = useOwners('living');
  const { owners: needsWantsOwners } = useOwners('needs_wants');

  const allOwners = useMemo(() => {
    const ownerSet = new Set<string>();
    [...billOwners, ...livingOwners, ...needsWantsOwners].forEach(o => ownerSet.add(o.name));
    incomeSources.forEach(income => {
      if (income.owner) ownerSet.add(income.owner);
    });
    expenses.forEach(expense => {
      if (expense.owner) ownerSet.add(expense.owner);
    });
    return Array.from(ownerSet).sort();
  }, [billOwners, livingOwners, needsWantsOwners, incomeSources, expenses]);

  const calculateMonthlyIncome = (owner: string, year: number, month: number): number => {
    let total = 0;

    incomeSources.forEach(income => {
      if (income.owner !== owner) return;

      const startDate = income.start_date ? new Date(income.start_date + 'T00:00:00') : null;
      const endDate = income.end_date ? new Date(income.end_date + 'T00:00:00') : null;
      const monthStart = new Date(year, month, 1);
      const monthEnd = new Date(year, month + 1, 0);

      if (startDate && startDate > monthEnd) return;
      if (endDate && endDate < monthStart) return;

      const paymentDates = getPaymentDatesForMonth(income, year, month);
      if (paymentDates.length > 0) {
        total += Number(income.amount) * paymentDates.length;
      }
    });

    return total;
  };

  const calculateMonthlyExpenses = (owner: string, year: number, month: number): number => {
    let total = 0;

    expenses.forEach(expense => {
      if (expense.owner !== owner) return;

      const frequency = expense.frequency?.toLowerCase();
      const startDate = expense.start_date ? new Date(expense.start_date + 'T00:00:00') : null;
      const endDate = expense.end_date ? new Date(expense.end_date + 'T00:00:00') : null;
      const monthStart = new Date(year, month, 1);
      const monthEnd = new Date(year, month + 1, 0);

      if (frequency === 'monthly') {
        if (startDate && startDate > monthEnd) return;
        if (endDate && endDate < monthStart) return;
        total += Number(expense.amount);
      } else if (frequency === 'yearly') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === month) {
          if (endDate && year > endDate.getFullYear()) return;
          if (year >= dueDate.getFullYear()) {
            total += Number(expense.amount);
          }
        }
      } else if (frequency === 'weekly') {
        const occurrences = getExpenseOccurrencesForMonth(expense, year, month);
        total += Number(expense.amount) * occurrences.length;
      } else if (frequency === 'one-time') {
        if (!expense.due_date) return;
        const dueDate = new Date(expense.due_date + 'T00:00:00');
        if (dueDate.getMonth() === month && dueDate.getFullYear() === year) {
          total += Number(expense.amount);
        }
      }
    });

    return total;
  };

  const ownerData = useMemo(() => {
    return allOwners.map(owner => {
      const income = calculateMonthlyIncome(owner, selectedYear, selectedMonth);
      const expenses = calculateMonthlyExpenses(owner, selectedYear, selectedMonth);
      const netContribution = income - expenses;

      return {
        owner,
        income,
        expenses,
        netContribution,
      };
    }).sort((a, b) => b.income - a.income);
  }, [allOwners, incomeSources, expenses, selectedMonth, selectedYear]);

  const totalIncome = ownerData.reduce((sum, d) => sum + d.income, 0);
  const totalExpenses = ownerData.reduce((sum, d) => sum + d.expenses, 0);
  const netHousehold = totalIncome - totalExpenses;

  const colors = [
    'bg-blue-500',
    'bg-green-500',
    'bg-purple-500',
    'bg-orange-500',
    'bg-pink-500',
    'bg-teal-500',
    'bg-red-500',
    'bg-yellow-500',
  ];

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Owner Contribution Analysis</h1>
        <p className="text-lg text-slate-600 mt-2">{months[selectedMonth]} {selectedYear}</p>
      </div>
      {onBack && (
        <div className="print:hidden">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-900 hover:text-gray-300 transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="font-medium">Back to Reports</span>
          </button>
        </div>
      )}
      <div className="print:hidden flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Owner Contribution Analysis</h3>
          <p className="text-sm text-gray-300 mt-1">
            Compare income contributions vs expense responsibilities by household member
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div>
            <label className="text-sm font-medium text-slate-900 mr-2">Month:</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              {months.map((month, index) => (
                <option key={index} value={index}>{month}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-900 mr-2">Year:</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              {[selectedYear - 1, selectedYear, selectedYear + 1].map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Printer size={20} />
            Print Report
          </button>
        </div>
      </div>

      {ownerData.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 rounded-lg p-12 text-center">
          <p className="text-slate-500">No owner data found for the selected period</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white border-2 border-green-200 rounded-lg p-4">
              <div className="text-sm text-slate-600 mb-1">Total Income</div>
              <div className="text-2xl font-bold text-green-600">{formatCurrency(totalIncome)}</div>
            </div>
            <div className="bg-white border-2 border-red-200 rounded-lg p-4">
              <div className="text-sm text-slate-600 mb-1">Total Expenses</div>
              <div className="text-2xl font-bold text-red-600">{formatCurrency(totalExpenses)}</div>
            </div>
            <div className={`bg-white border-2 ${netHousehold >= 0 ? 'border-blue-200' : 'border-orange-200'} rounded-lg p-4`}>
              <div className="text-sm text-slate-600 mb-1">Net Household</div>
              <div className={`text-2xl font-bold ${netHousehold >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                {formatCurrency(netHousehold)}
              </div>
            </div>
            <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
              <div className="text-sm text-slate-600 mb-1">Contributors</div>
              <div className="text-2xl font-bold text-slate-900">{ownerData.length}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ownerData.map((data, index) => (
              <div key={index} className="bg-white border-2 border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded ${colors[index % colors.length]}`}></div>
                    <h5 className="font-semibold text-slate-900 text-lg">{data.owner}</h5>
                  </div>
                  <div className="text-right">
                    <div className={`text-xl font-bold ${
                      data.netContribution >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {formatCurrency(data.netContribution)}
                    </div>
                    <div className="text-xs text-slate-600">Net Contribution</div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-green-900">Income</span>
                      <span className="text-lg font-bold text-green-600">
                        {formatCurrency(data.income)}
                      </span>
                    </div>
                    {totalIncome > 0 && (
                      <div>
                        <div className="w-full bg-green-200 rounded-full h-2">
                          <div
                            className="bg-green-500 h-2 rounded-full"
                            style={{ width: `${(data.income / totalIncome) * 100}%` }}
                          ></div>
                        </div>
                        <div className="text-xs text-green-700 mt-1 text-right">
                          {((data.income / totalIncome) * 100).toFixed(1)}% of household income
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-red-900">Expenses</span>
                      <span className="text-lg font-bold text-red-600">
                        {formatCurrency(data.expenses)}
                      </span>
                    </div>
                    {totalExpenses > 0 && (
                      <div>
                        <div className="w-full bg-red-200 rounded-full h-2">
                          <div
                            className="bg-red-500 h-2 rounded-full"
                            style={{ width: `${(data.expenses / totalExpenses) * 100}%` }}
                          ></div>
                        </div>
                        <div className="text-xs text-red-700 mt-1 text-right">
                          {((data.expenses / totalExpenses) * 100).toFixed(1)}% of household expenses
                        </div>
                      </div>
                    )}
                  </div>

                  <div className={`border-2 rounded-lg p-3 ${
                    data.netContribution >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-orange-50 border-orange-200'
                  }`}>
                    <div className="flex justify-between items-center">
                      <span className={`text-sm font-medium ${
                        data.netContribution >= 0 ? 'text-blue-900' : 'text-orange-900'
                      }`}>
                        {data.netContribution >= 0 ? 'Contributing' : 'Deficit'}
                      </span>
                      <span className={`text-lg font-bold ${
                        data.netContribution >= 0 ? 'text-blue-600' : 'text-orange-600'
                      }`}>
                        {formatCurrency(Math.abs(data.netContribution))}
                      </span>
                    </div>
                    {data.income > 0 && (
                      <div className="text-xs text-slate-600 mt-1">
                        Expense ratio: {((data.expenses / data.income) * 100).toFixed(1)}%
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
            <h4 className="text-lg font-semibold text-slate-900 mb-4">Contribution Summary</h4>
            <div className="overflow-x-auto print:overflow-visible print:overflow-visible">
              <table className="min-w-full">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Owner</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Income</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">% of Income</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Expenses</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">% of Expenses</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Net Contribution</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Expense Ratio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {ownerData.map((data, index) => (
                    <tr key={index} className="hover:bg-slate-100">
                      <td className="px-4 py-3 text-sm text-slate-900 font-medium flex items-center gap-2">
                        <div className={`w-3 h-3 rounded ${colors[index % colors.length]}`}></div>
                        {data.owner}
                      </td>
                      <td className="px-4 py-3 text-sm text-green-600 text-right font-medium">
                        {formatCurrency(data.income)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right">
                        {totalIncome > 0 ? ((data.income / totalIncome) * 100).toFixed(1) : '0.0'}%
                      </td>
                      <td className="px-4 py-3 text-sm text-red-600 text-right font-medium">
                        {formatCurrency(data.expenses)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right">
                        {totalExpenses > 0 ? ((data.expenses / totalExpenses) * 100).toFixed(1) : '0.0'}%
                      </td>
                      <td className={`px-4 py-3 text-sm text-right font-bold ${
                        data.netContribution >= 0 ? 'text-blue-600' : 'text-orange-600'
                      }`}>
                        {formatCurrency(data.netContribution)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right">
                        {data.income > 0 ? ((data.expenses / data.income) * 100).toFixed(1) : '0.0'}%
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100 font-bold">
                  <tr>
                    <td className="px-4 py-3 text-sm text-slate-900">Total</td>
                    <td className="px-4 py-3 text-sm text-green-600 text-right">
                      {formatCurrency(totalIncome)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">100.0%</td>
                    <td className="px-4 py-3 text-sm text-red-600 text-right">
                      {formatCurrency(totalExpenses)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">100.0%</td>
                    <td className={`px-4 py-3 text-sm text-right ${
                      netHousehold >= 0 ? 'text-blue-600' : 'text-orange-600'
                    }`}>
                      {formatCurrency(netHousehold)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right">
                      {totalIncome > 0 ? ((totalExpenses / totalIncome) * 100).toFixed(1) : '0.0'}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
