import { useState, useMemo } from 'react';
import { Calculator, TrendingUp, DollarSign, PiggyBank, Home, Calendar, AlertCircle } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { useSavingsGoals } from '../hooks/useSavingsGoals';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { formatCurrency, convertToMonthly } from '../lib/utils';
import { calculateTaxes, calculateRequiredGrossIncome } from '../lib/taxCalculations';
import { getPaymentDatesForMonth } from '../lib/dateUtils';

export function SalaryAnalysis() {
  const { expenses } = useExpenses();
  const { savingsGoals } = useSavingsGoals();
  const { incomeSources } = useIncomeSources();

  const currentYear = new Date().getFullYear();

  const [analysisYear, setAnalysisYear] = useState(currentYear);
  const [additionalIncome, setAdditionalIncome] = useState('0');
  const [filingStatus, setFilingStatus] = useState<'single' | 'married' | 'head_of_household'>('single');
  const [healthcareDeduction, setHealthcareDeduction] = useState('0');
  const [otherDeductions, setOtherDeductions] = useState('0');

  const years = Array.from({ length: 10 }, (_, i) => currentYear - 2 + i);

  const monthlyIncomeByMonth = useMemo(() => {
    const monthlyData: Array<{
      month: number;
      income: number;
      sources: Array<{ name: string; amount: number }>;
    }> = [];

    for (let month = 0; month < 12; month++) {
      const monthStart = new Date(analysisYear, month, 1);
      const monthEnd = new Date(analysisYear, month + 1, 0);

      let totalIncome = 0;
      const sources: Array<{ name: string; amount: number }> = [];

      incomeSources.forEach(income => {
        if (!income.start_date) return;

        const startDate = new Date(income.start_date);
        if (startDate > monthEnd) return;

        if (income.end_date) {
          const endDate = new Date(income.end_date);
          if (endDate < monthStart) return;
        }

        const paymentDates = getPaymentDatesForMonth(income, analysisYear, month);
        const monthlyAmount = paymentDates.length * Number(income.amount);

        if (monthlyAmount > 0) {
          totalIncome += monthlyAmount;
          sources.push({ name: income.source, amount: monthlyAmount });
        }
      });

      monthlyData.push({ month, income: totalIncome, sources });
    }

    return monthlyData;
  }, [incomeSources, analysisYear]);

  const totalExistingIncome = monthlyIncomeByMonth.reduce((sum, m) => sum + m.income, 0);
  const additionalIncomeNum = parseFloat(additionalIncome) || 0;
  const totalGrossIncome = totalExistingIncome + additionalIncomeNum;

  const totalMonthlyExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalAnnualExpenses = totalMonthlyExpenses * 12;

  const totalSavingsPercentage = savingsGoals.reduce((sum, g) => sum + g.target_percentage, 0);

  const healthcareNum = parseFloat(healthcareDeduction) || 0;
  const otherDeductionsNum = parseFloat(otherDeductions) || 0;

  const taxBreakdown = calculateTaxes(totalGrossIncome, filingStatus, otherDeductionsNum);
  const netIncomeAfterHealthcare = taxBreakdown.netIncome - healthcareNum;
  const monthlyNetIncome = netIncomeAfterHealthcare / 12;

  const savingsAmount = (netIncomeAfterHealthcare * totalSavingsPercentage) / 100;
  const afterSavingsAndExpenses = netIncomeAfterHealthcare - totalAnnualExpenses - savingsAmount;
  const monthlyAfterAll = afterSavingsAndExpenses / 12;

  const isSufficient = afterSavingsAndExpenses >= 0;

  const requiredNetIncome = totalAnnualExpenses + savingsAmount;
  const requiredNetIncomeWithHealthcare = requiredNetIncome + healthcareNum;
  const requiredGrossBreakdown = calculateRequiredGrossIncome(requiredNetIncomeWithHealthcare, filingStatus, otherDeductionsNum);

  const incomeGap = requiredGrossBreakdown.grossIncome - totalExistingIncome;
  const monthsWithIncome = monthlyIncomeByMonth.filter(m => m.income > 0).length;
  const monthsWithoutIncome = 12 - monthsWithIncome;

  return (
    <div className="space-y-6">
      <div className="bg-white border-2 border-slate-200 rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Analysis Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">
              <Calendar className="inline mr-1" size={16} />
              Analysis Year
            </label>
            <select
              value={analysisYear}
              onChange={(e) => setAnalysisYear(parseInt(e.target.value))}
              className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {years.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Filing Status</label>
            <select
              value={filingStatus}
              onChange={(e) => setFilingStatus(e.target.value as any)}
              className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="single">Single</option>
              <option value="married">Married Filing Jointly</option>
              <option value="head_of_household">Head of Household</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Additional Annual Income</label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-500">$</span>
              <input
                type="number"
                value={additionalIncome}
                onChange={(e) => setAdditionalIncome(e.target.value)}
                className="w-full pl-7 pr-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0"
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">Income beyond your existing sources</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Annual Healthcare Premiums</label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-500">$</span>
              <input
                type="number"
                value={healthcareDeduction}
                onChange={(e) => setHealthcareDeduction(e.target.value)}
                className="w-full pl-7 pr-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0"
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">Pre-tax healthcare deductions</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Other Annual Deductions</label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-500">$</span>
              <input
                type="number"
                value={otherDeductions}
                onChange={(e) => setOtherDeductions(e.target.value)}
                className="w-full pl-7 pr-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0"
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">401k, HSA, etc.</p>
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Monthly Income Breakdown for {analysisYear}</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {monthlyIncomeByMonth.map((monthData, idx) => {
            const monthName = new Date(analysisYear, monthData.month, 1).toLocaleDateString('en-US', { month: 'short' });
            const hasIncome = monthData.income > 0;

            return (
              <div
                key={idx}
                className={`border rounded-lg p-3 ${
                  hasIncome ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                }`}
              >
                <div className="text-xs font-medium text-slate-600 mb-1">{monthName}</div>
                <div className={`text-sm font-bold ${hasIncome ? 'text-green-700' : 'text-red-700'}`}>
                  {hasIncome ? formatCurrency(monthData.income) : 'No Income'}
                </div>
                {monthData.sources.length > 0 && (
                  <div className="text-xs text-slate-600 mt-1">
                    {monthData.sources.map((s, i) => (
                      <div key={i}>{s.name}</div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {monthsWithoutIncome > 0 && (
          <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-start gap-2">
            <AlertCircle className="text-orange-600 mt-0.5" size={18} />
            <div>
              <p className="text-sm font-semibold text-orange-900">
                {monthsWithoutIncome} month{monthsWithoutIncome > 1 ? 's' : ''} with no income
              </p>
              <p className="text-xs text-orange-700 mt-1">
                You'll need additional income to cover expenses during these months
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-700">Existing Income</span>
            <DollarSign className="text-blue-600" size={20} />
          </div>
          <p className="text-2xl font-bold text-blue-900">{formatCurrency(totalExistingIncome)}</p>
          <p className="text-xs text-blue-600 mt-1">{formatCurrency(totalExistingIncome / 12)}/month avg</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-purple-700">Total Gross Income</span>
            <DollarSign className="text-purple-600" size={20} />
          </div>
          <p className="text-2xl font-bold text-purple-900">{formatCurrency(totalGrossIncome)}</p>
          <p className="text-xs text-purple-600 mt-1">Including additional income</p>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-red-700">Total Taxes</span>
            <Calculator className="text-red-600" size={20} />
          </div>
          <p className="text-2xl font-bold text-red-900">{formatCurrency(taxBreakdown.totalTaxes)}</p>
          <p className="text-xs text-red-600 mt-1">{taxBreakdown.effectiveTaxRate.toFixed(2)}% effective rate</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-green-700">Net After Taxes</span>
            <TrendingUp className="text-green-600" size={20} />
          </div>
          <p className="text-2xl font-bold text-green-900">{formatCurrency(netIncomeAfterHealthcare)}</p>
          <p className="text-xs text-green-600 mt-1">{formatCurrency(monthlyNetIncome)}/month</p>
        </div>

        <div className={`bg-gradient-to-br ${isSufficient ? 'from-teal-50 to-teal-100 border-teal-200' : 'from-orange-50 to-orange-100 border-orange-200'} border rounded-lg p-6`}>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-sm font-medium ${isSufficient ? 'text-teal-700' : 'text-orange-700'}`}>
              {isSufficient ? 'Surplus' : 'Shortfall'}
            </span>
            <Home className={isSufficient ? 'text-teal-600' : 'text-orange-600'} size={20} />
          </div>
          <p className={`text-2xl font-bold ${isSufficient ? 'text-teal-900' : 'text-orange-900'}`}>
            {formatCurrency(Math.abs(afterSavingsAndExpenses))}
          </p>
          <p className={`text-xs ${isSufficient ? 'text-teal-600' : 'text-orange-600'} mt-1`}>
            {formatCurrency(Math.abs(monthlyAfterAll))}/month
          </p>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Tax Breakdown</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b border-gray-300">
            <span className="text-sm text-slate-600">Federal Income Tax</span>
            <span className="font-semibold text-slate-900">{formatCurrency(taxBreakdown.federalTax)}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-gray-300">
            <span className="text-sm text-slate-600">Social Security (6.2%)</span>
            <span className="font-semibold text-slate-900">{formatCurrency(taxBreakdown.socialSecurityTax)}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-gray-300">
            <span className="text-sm text-slate-600">Medicare (1.45%)</span>
            <span className="font-semibold text-slate-900">{formatCurrency(taxBreakdown.medicareTax)}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-gray-300">
            <span className="text-sm text-slate-600">Ohio State Tax</span>
            <span className="font-semibold text-slate-900">{formatCurrency(taxBreakdown.ohioStateTax)}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-gray-300">
            <span className="text-sm text-slate-600">Hamilton County Tax (2%)</span>
            <span className="font-semibold text-slate-900">{formatCurrency(taxBreakdown.hamiltonCountyTax)}</span>
          </div>
          {healthcareNum > 0 && (
            <div className="flex justify-between items-center py-2 border-b border-gray-300">
              <span className="text-sm text-slate-600">Healthcare Premiums</span>
              <span className="font-semibold text-slate-900">{formatCurrency(healthcareNum)}</span>
            </div>
          )}
          <div className="flex justify-between items-center py-3 bg-slate-50 rounded px-3">
            <span className="font-semibold text-slate-900">Total Deductions</span>
            <span className="font-bold text-red-600">{formatCurrency(taxBreakdown.totalTaxes + healthcareNum)}</span>
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Income Allocation</h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-600">Annual Expenses</span>
              <span className="font-semibold text-slate-900">{formatCurrency(totalAnnualExpenses)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-orange-500 h-3 rounded-full"
                style={{ width: `${Math.min((totalAnnualExpenses / netIncomeAfterHealthcare) * 100, 100)}%` }}
              />
            </div>
          </div>

          {savingsAmount > 0 && (
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600">Annual Savings ({totalSavingsPercentage.toFixed(1)}%)</span>
                <span className="font-semibold text-slate-900">{formatCurrency(savingsAmount)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-purple-500 h-3 rounded-full"
                  style={{ width: `${Math.min((savingsAmount / netIncomeAfterHealthcare) * 100, 100)}%` }}
                />
              </div>
            </div>
          )}

          {isSufficient && (
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600">Remaining (Surplus)</span>
                <span className="font-semibold text-slate-900">{formatCurrency(afterSavingsAndExpenses)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-teal-500 h-3 rounded-full"
                  style={{ width: `${Math.min((afterSavingsAndExpenses / netIncomeAfterHealthcare) * 100, 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className={`border-2 rounded-lg p-6 ${
        incomeGap > 0
          ? 'bg-gradient-to-br from-orange-50 to-orange-100 border-orange-300'
          : 'bg-gradient-to-br from-teal-50 to-teal-100 border-teal-300'
      }`}>
        <div className="flex items-start gap-3">
          <Calculator className={incomeGap > 0 ? 'text-orange-600' : 'text-teal-600'} size={24} />
          <div className="flex-1">
            <h3 className={`text-lg font-bold mb-2 ${incomeGap > 0 ? 'text-orange-900' : 'text-teal-900'}`}>
              Income Analysis for {analysisYear}
            </h3>
            <p className={`text-sm mb-4 ${incomeGap > 0 ? 'text-orange-800' : 'text-teal-800'}`}>
              To cover your annual expenses of <span className="font-bold">{formatCurrency(totalAnnualExpenses)}</span>
              {savingsAmount > 0 && <> and savings goals of <span className="font-bold">{formatCurrency(savingsAmount)}</span></>}
              {healthcareNum > 0 && <> plus healthcare of <span className="font-bold">{formatCurrency(healthcareNum)}</span></>}:
            </p>
            <div className="bg-white rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-600">Existing Income ({analysisYear}):</span>
                <span className="font-bold text-slate-900">{formatCurrency(totalExistingIncome)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-600">Required Gross Income:</span>
                <span className="font-bold text-slate-900">{formatCurrency(requiredGrossBreakdown.grossIncome)}</span>
              </div>
              <div className={`pt-2 border-t-2 flex justify-between items-center ${
                incomeGap > 0 ? 'border-orange-200' : 'border-teal-200'
              }`}>
                <span className={`font-bold ${incomeGap > 0 ? 'text-orange-900' : 'text-teal-900'}`}>
                  {incomeGap > 0 ? 'Additional Income Needed:' : 'Income Surplus:'}
                </span>
                <span className={`text-xl font-bold ${incomeGap > 0 ? 'text-orange-600' : 'text-teal-600'}`}>
                  {formatCurrency(Math.abs(incomeGap))}
                </span>
              </div>
              {incomeGap > 0 ? (
                <div className="pt-2 space-y-2">
                  <p className="text-xs text-slate-600">
                    You need an additional <span className="font-bold">{formatCurrency(incomeGap)}</span> in gross income for {analysisYear} to cover all expenses and savings goals.
                  </p>
                  {monthsWithoutIncome > 0 && (
                    <p className="text-xs text-orange-700 bg-orange-50 p-2 rounded">
                      <span className="font-bold">Note:</span> You have {monthsWithoutIncome} month{monthsWithoutIncome > 1 ? 's' : ''} without any income.
                      Consider finding income for {formatCurrency(incomeGap / monthsWithoutIncome)}/month during these months.
                    </p>
                  )}
                  {monthsWithIncome > 0 && monthsWithIncome < 12 && (
                    <p className="text-xs text-orange-700 bg-orange-50 p-2 rounded">
                      <span className="font-bold">Alternative:</span> Earn an extra {formatCurrency(incomeGap / monthsWithIncome)}/month during the {monthsWithIncome} months you have income.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600 pt-2">
                  Your existing income sources will cover all your expenses and savings goals for {analysisYear}!
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
