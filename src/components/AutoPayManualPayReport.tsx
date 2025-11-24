import { useState, useMemo } from 'react';
import { ArrowLeft, Check, X, Printer } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatCurrency } from '../lib/utils';

interface AutoPayManualPayReportProps {
  onBack?: () => void;
}

export function AutoPayManualPayReport({ onBack }: AutoPayManualPayReportProps) {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());

  const { expenses } = useExpenses();

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrint = () => {
    window.print();
  };

  const reportData = useMemo(() => {
    const autoPay: typeof expenses = [];
    const manualPay: typeof expenses = [];
    let autoPayTotal = 0;
    let manualPayTotal = 0;

    const monthStart = new Date(selectedYear, selectedMonth, 1);
    const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);

    expenses.forEach(expense => {
      const frequency = expense.frequency?.toLowerCase();
      const startDate = expense.start_date ? new Date(expense.start_date) : null;
      const endDate = expense.end_date ? new Date(expense.end_date) : null;

      let isInMonth = false;

      if (frequency === 'monthly') {
        if (startDate && startDate <= monthEnd) {
          if (!endDate || endDate >= monthStart) {
            isInMonth = true;
          }
        }
      } else if (frequency === 'yearly') {
        if (expense.due_date) {
          const dueDate = new Date(expense.due_date);
          if (dueDate.getMonth() === selectedMonth && selectedYear >= dueDate.getFullYear()) {
            if (!endDate || selectedYear <= endDate.getFullYear()) {
              isInMonth = true;
            }
          }
        }
      } else if (frequency === 'one-time') {
        if (expense.due_date) {
          const dueDate = new Date(expense.due_date);
          if (dueDate.getMonth() === selectedMonth && dueDate.getFullYear() === selectedYear) {
            isInMonth = true;
          }
        }
      }

      if (isInMonth) {
        if (expense.auto_pay === 1) {
          autoPay.push(expense);
          autoPayTotal += Number(expense.amount);
        } else {
          manualPay.push(expense);
          manualPayTotal += Number(expense.amount);
        }
      }
    });

    return {
      autoPay,
      manualPay,
      autoPayTotal,
      manualPayTotal,
      autoPayCount: autoPay.length,
      manualPayCount: manualPay.length,
      totalCount: autoPay.length + manualPay.length,
      autoPayPercentage: autoPay.length + manualPay.length > 0
        ? (autoPay.length / (autoPay.length + manualPay.length)) * 100
        : 0
    };
  }, [expenses, selectedMonth, selectedYear]);

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Auto-Pay vs Manual Pay Report</h1>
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

      <div className="print:hidden bg-black rounded-lg p-6 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Auto-Pay vs Manual Pay Report</h3>
            <p className="text-sm text-gray-300 mt-1">
              Track which bills are automated vs manually paid
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Printer size={20} />
              Print Report
            </button>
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
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-green-100 text-sm font-medium mb-2">Auto-Pay Bills</div>
          <div className="text-2xl font-bold">{reportData.autoPayCount}</div>
          <div className="text-green-100 text-xs mt-1">{formatCurrency(reportData.autoPayTotal)} total</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-orange-100 text-sm font-medium mb-2">Manual Pay Bills</div>
          <div className="text-2xl font-bold">{reportData.manualPayCount}</div>
          <div className="text-orange-100 text-xs mt-1">{formatCurrency(reportData.manualPayTotal)} total</div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-slate-900 shadow-lg">
          <div className="text-blue-100 text-sm font-medium mb-2">Automation Rate</div>
          <div className="text-2xl font-bold">{reportData.autoPayPercentage.toFixed(1)}%</div>
          <div className="text-blue-100 text-xs mt-1">of bills automated</div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white shadow-lg">
          <div className="text-white/90 text-sm font-medium mb-2">Total Bills</div>
          <div className="text-2xl font-bold">{reportData.totalCount}</div>
          <div className="text-white/90 text-xs mt-1">this month</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border-2 border-slate-200 rounded-lg shadow-sm">
          <div className="bg-green-100 border-b-2 border-green-200 px-6 py-4">
            <h4 className="text-lg font-bold text-green-900 flex items-center gap-2">
              <Check size={20} className="text-green-600" />
              Auto-Pay Bills ({reportData.autoPayCount})
            </h4>
          </div>
          <div className="p-6">
            {reportData.autoPay.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No auto-pay bills this month</p>
            ) : (
              <div className="space-y-3">
                {reportData.autoPay.map(expense => (
                  <div key={expense.id} className="flex justify-between items-center p-3 bg-green-50 rounded-lg border border-green-200">
                    <div className="flex-1">
                      <div className="font-medium text-slate-900">{expense.description}</div>
                      <div className="text-sm text-slate-600">{expense.category}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-700">{formatCurrency(Number(expense.amount))}</div>
                      <div className="text-xs text-slate-600">{expense.frequency}</div>
                    </div>
                  </div>
                ))}
                <div className="pt-3 border-t-2 border-green-200 flex justify-between items-center">
                  <span className="font-bold text-slate-900">Total Auto-Pay</span>
                  <span className="text-xl font-bold text-green-700">{formatCurrency(reportData.autoPayTotal)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border-2 border-slate-200 rounded-lg shadow-sm">
          <div className="bg-orange-100 border-b-2 border-orange-200 px-6 py-4">
            <h4 className="text-lg font-bold text-orange-900 flex items-center gap-2">
              <X size={20} className="text-orange-600" />
              Manual Pay Bills ({reportData.manualPayCount})
            </h4>
          </div>
          <div className="p-6">
            {reportData.manualPay.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No manual pay bills this month</p>
            ) : (
              <div className="space-y-3">
                {reportData.manualPay.map(expense => (
                  <div key={expense.id} className="flex justify-between items-center p-3 bg-orange-50 rounded-lg border border-orange-200">
                    <div className="flex-1">
                      <div className="font-medium text-slate-900">{expense.description}</div>
                      <div className="text-sm text-slate-600">{expense.category}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-orange-700">{formatCurrency(Number(expense.amount))}</div>
                      <div className="text-xs text-slate-600">{expense.frequency}</div>
                    </div>
                  </div>
                ))}
                <div className="pt-3 border-t-2 border-orange-200 flex justify-between items-center">
                  <span className="font-bold text-slate-900">Total Manual Pay</span>
                  <span className="text-xl font-bold text-orange-700">{formatCurrency(reportData.manualPayTotal)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
