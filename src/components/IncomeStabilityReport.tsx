import { useState, useMemo } from 'react';
import { ArrowLeft, TrendingUp, CheckCircle, AlertCircle, Printer } from 'lucide-react';
import { useIncomeSources } from '../hooks/useIncomeSources';
import { getPaymentDatesForMonth } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';

interface IncomeStabilityReportProps {
  onBack?: () => void;
}

export function IncomeStabilityReport({ onBack }: IncomeStabilityReportProps) {
  const currentDate = new Date();
  const [monthsToAnalyze, setMonthsToAnalyze] = useState(6);
  const { incomeSources } = useIncomeSources();

  const analysisData = useMemo(() => {
    const sourceAnalysis: {
      [sourceId: string]: {
        source: any;
        monthlyAmounts: number[];
        totalIncome: number;
        avgMonthly: number;
        consistency: number;
        isStable: boolean;
        frequency: string;
      }
    } = {};

    let currentMonth = currentDate.getMonth() - (monthsToAnalyze - 1);
    let currentYear = currentDate.getFullYear();

    if (currentMonth < 0) {
      currentYear -= 1;
      currentMonth += 12;
    }

    for (let i = 0; i < monthsToAnalyze; i++) {
      const month = (currentMonth + i) % 12;
      const year = currentYear + Math.floor((currentMonth + i) / 12);

      incomeSources.forEach(source => {
        if (!sourceAnalysis[source.id]) {
          sourceAnalysis[source.id] = {
            source,
            monthlyAmounts: [],
            totalIncome: 0,
            avgMonthly: 0,
            consistency: 0,
            isStable: false,
            frequency: source.frequency || 'Unknown'
          };
        }

        const paymentDates = getPaymentDatesForMonth(source, year, month);
        const monthlyAmount = paymentDates.length * Number(source.amount);

        sourceAnalysis[source.id].monthlyAmounts.push(monthlyAmount);
        sourceAnalysis[source.id].totalIncome += monthlyAmount;
      });
    }

    const sources = Object.values(sourceAnalysis).map(analysis => {
      analysis.avgMonthly = analysis.totalIncome / monthsToAnalyze;

      if (analysis.monthlyAmounts.length > 0) {
        const mean = analysis.avgMonthly;
        const variance = analysis.monthlyAmounts.reduce((sum, amount) => {
          return sum + Math.pow(amount - mean, 2);
        }, 0) / analysis.monthlyAmounts.length;
        const stdDev = Math.sqrt(variance);

        const coefficientOfVariation = mean > 0 ? (stdDev / mean) : 0;
        analysis.consistency = Math.max(0, Math.min(100, (1 - coefficientOfVariation) * 100));
        analysis.isStable = analysis.consistency >= 80;
      }

      return analysis;
    }).sort((a, b) => b.totalIncome - a.totalIncome);

    const totalIncome = sources.reduce((sum, s) => sum + s.totalIncome, 0);
    const avgMonthlyIncome = totalIncome / monthsToAnalyze;

    const stableSources = sources.filter(s => s.isStable);
    const unstableSources = sources.filter(s => !s.isStable);

    const stableIncome = stableSources.reduce((sum, s) => sum + s.totalIncome, 0);
    const unstableIncome = unstableSources.reduce((sum, s) => sum + s.totalIncome, 0);

    const overallStability = totalIncome > 0 ? (stableIncome / totalIncome) * 100 : 0;

    const monthlyTotals: number[] = [];
    for (let i = 0; i < monthsToAnalyze; i++) {
      let monthTotal = 0;
      sources.forEach(source => {
        monthTotal += source.monthlyAmounts[i] || 0;
      });
      monthlyTotals.push(monthTotal);
    }

    const mean = avgMonthlyIncome;
    const variance = monthlyTotals.reduce((sum, amount) => {
      return sum + Math.pow(amount - mean, 2);
    }, 0) / monthlyTotals.length;
    const stdDev = Math.sqrt(variance);
    const overallConsistency = mean > 0 ? Math.max(0, Math.min(100, (1 - (stdDev / mean)) * 100)) : 0;

    const lowestMonth = Math.min(...monthlyTotals);
    const highestMonth = Math.max(...monthlyTotals);

    return {
      sources,
      stableSources,
      unstableSources,
      totalIncome,
      avgMonthlyIncome,
      stableIncome,
      unstableIncome,
      overallStability,
      overallConsistency,
      lowestMonth,
      highestMonth,
      monthlyTotals
    };
  }, [incomeSources, monthsToAnalyze, currentDate]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="print:block hidden text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Income Stability Report</h1>
        <p className="text-lg text-slate-600 mt-2">Analyzing {monthsToAnalyze} months of income data</p>
      </div>

      <div className="print:hidden bg-black rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {onBack && (
              <button
                onClick={onBack}
                className="flex items-center gap-2 text-slate-900 hover:text-gray-300 transition-colors"
              >
                <ArrowLeft size={20} />
                <span className="font-medium">Back to Analysis</span>
              </button>
            )}
            <div>
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp size={24} />
                Income Stability Report
              </h3>
              <p className="text-sm text-gray-300 mt-1">
                Track consistency and reliability of your income sources
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div>
              <label className="text-sm font-medium text-slate-900 mr-2">Analysis Period:</label>
              <select
                value={monthsToAnalyze}
                onChange={(e) => setMonthsToAnalyze(Number(e.target.value))}
                className="px-3 py-1.5 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value={3}>3 Months</option>
                <option value={6}>6 Months</option>
                <option value={12}>12 Months</option>
              </select>
            </div>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-blue-600 text-slate-900 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Printer size={20} />
              Print
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border-2 border-blue-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Average Monthly Income</div>
          <div className="text-2xl font-bold text-blue-600">{formatCurrency(analysisData.avgMonthlyIncome)}</div>
        </div>
        <div className="bg-white border-2 border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="text-green-600" size={20} />
            <div className="text-sm text-slate-600">Overall Stability</div>
          </div>
          <div className={`text-2xl font-bold ${
            analysisData.overallStability >= 80 ? 'text-green-600' :
            analysisData.overallStability >= 60 ? 'text-yellow-600' :
            'text-red-600'
          }`}>
            {analysisData.overallStability.toFixed(1)}%
          </div>
        </div>
        <div className="bg-white border-2 border-purple-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Income Consistency</div>
          <div className={`text-2xl font-bold ${
            analysisData.overallConsistency >= 80 ? 'text-green-600' :
            analysisData.overallConsistency >= 60 ? 'text-yellow-600' :
            'text-red-600'
          }`}>
            {analysisData.overallConsistency.toFixed(1)}%
          </div>
        </div>
        <div className="bg-white border-2 border-orange-200 rounded-lg p-4">
          <div className="text-sm text-slate-600 mb-1">Income Variance</div>
          <div className="text-lg font-bold text-orange-600">
            {formatCurrency(analysisData.lowestMonth)} - {formatCurrency(analysisData.highestMonth)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Low to High</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="text-green-600" size={20} />
            <h5 className="font-semibold text-green-900">Stable Income Sources</h5>
          </div>
          <div className="text-3xl font-bold text-green-600">
            {formatCurrency(analysisData.stableIncome)}
          </div>
          <div className="text-sm text-green-800 mt-1">
            {analysisData.stableSources.length} sources ({((analysisData.stableIncome / analysisData.totalIncome) * 100).toFixed(1)}% of total)
          </div>
        </div>
        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="text-red-600" size={20} />
            <h5 className="font-semibold text-red-900">Variable Income Sources</h5>
          </div>
          <div className="text-3xl font-bold text-red-600">
            {formatCurrency(analysisData.unstableIncome)}
          </div>
          <div className="text-sm text-red-800 mt-1">
            {analysisData.unstableSources.length} sources ({((analysisData.unstableIncome / analysisData.totalIncome) * 100).toFixed(1)}% of total)
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Income Source Analysis</h4>

        {analysisData.sources.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            No income data available for analysis
          </div>
        ) : (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="min-w-full">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Income Source</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Frequency</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Total Income</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Avg Monthly</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Consistency</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Stability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {analysisData.sources.map((source, index) => (
                  <tr key={index} className="hover:bg-slate-100">
                    <td className="px-4 py-3 text-sm text-slate-900 font-medium">{source.source.source}</td>
                    <td className="px-4 py-3 text-sm text-slate-600 capitalize">{source.frequency}</td>
                    <td className="px-4 py-3 text-sm text-blue-600 text-right font-bold">
                      {formatCurrency(source.totalIncome)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 text-right font-medium">
                      {formatCurrency(source.avgMonthly)}
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-bold ${
                      source.consistency >= 80 ? 'text-green-600' :
                      source.consistency >= 60 ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {source.consistency.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-center">
                      {source.isStable ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                          Stable
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                          Variable
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            source.consistency >= 80 ? 'bg-green-500' :
                            source.consistency >= 60 ? 'bg-yellow-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${source.consistency}%` }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={2} className="px-4 py-3 text-sm text-slate-900">TOTAL</td>
                  <td className="px-4 py-3 text-sm text-blue-600 text-right">
                    {formatCurrency(analysisData.totalIncome)}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-900 text-right">
                    {formatCurrency(analysisData.avgMonthlyIncome)}
                  </td>
                  <td className="px-4 py-3"></td>
                  <td className="px-4 py-3"></td>
                  <td className="px-4 py-3"></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Stability Recommendations</h4>

        <div className="space-y-4">
          {analysisData.overallStability >= 80 ? (
            <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg">
              <div className="flex items-start gap-3">
                <CheckCircle className="text-green-600 flex-shrink-0 mt-1" size={20} />
                <div>
                  <h5 className="font-semibold text-green-900 mb-1">Excellent Income Stability</h5>
                  <p className="text-sm text-green-800">
                    Your income is highly stable and predictable. This provides a strong foundation for financial planning
                    and allows you to confidently commit to long-term expenses and savings goals.
                  </p>
                </div>
              </div>
            </div>
          ) : analysisData.overallStability >= 60 ? (
            <div className="p-4 bg-yellow-50 border-2 border-yellow-200 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="text-yellow-600 flex-shrink-0 mt-1" size={20} />
                <div>
                  <h5 className="font-semibold text-yellow-900 mb-1">Moderate Income Stability</h5>
                  <p className="text-sm text-yellow-800">
                    Your income has some variability. Consider building a larger emergency fund (6 months of expenses)
                    and focus on increasing stable income sources to improve financial security.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-red-50 border-2 border-red-200 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="text-red-600 flex-shrink-0 mt-1" size={20} />
                <div>
                  <h5 className="font-semibold text-red-900 mb-1">Variable Income - Action Needed</h5>
                  <p className="text-sm text-red-800">
                    Your income is highly variable. Priority actions: Build a 6-12 month emergency fund, budget based on
                    your lowest income months, and explore ways to stabilize income through additional stable sources or
                    retainer agreements.
                  </p>
                </div>
              </div>
            </div>
          )}

          {analysisData.unstableSources.length > 0 && (
            <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
              <h5 className="font-semibold text-blue-900 mb-2">Tips for Variable Income Sources</h5>
              <ul className="space-y-1 text-sm text-blue-800 list-disc list-inside">
                <li>Budget based on your lowest monthly income from the past 6-12 months</li>
                <li>Build separate savings for variable income to smooth out fluctuations</li>
                <li>Consider diversifying income sources to reduce dependency on any single variable source</li>
                <li>Track patterns in your variable income to better predict and plan for low-income periods</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
        <h5 className="font-semibold text-blue-900 mb-2">Understanding Stability Metrics</h5>
        <div className="space-y-1 text-sm text-blue-800">
          <p><strong>Consistency Score:</strong> Measures how predictable an income source is month-to-month (80%+ is stable)</p>
          <p><strong>Overall Stability:</strong> Percentage of your total income from stable sources</p>
          <p><strong>Stable Income:</strong> Sources with consistent amounts (less than 20% variation)</p>
          <p><strong>Variable Income:</strong> Sources with significant month-to-month fluctuations</p>
        </div>
      </div>
    </div>
  );
}
