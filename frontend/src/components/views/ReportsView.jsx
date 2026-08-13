import React, { useState, useEffect } from 'react';
import { FileText, Download, Printer, Compass, Award, DollarSign, AlertTriangle, Users, Plus, Eye, Minus, CheckCircle2 } from 'lucide-react';
import { getNetworkSummaryReport } from '../../api/reportsApi';

function downloadCSV(filename, rows) {
  const csvContent = rows
    .map((row) =>
      row
        .map((cell) => {
          const str = String(cell ?? '');
          return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
        })
        .join(',')
    )
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function ReportsView() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadReport() {
      try {
        setLoading(true);
        const data = await getNetworkSummaryReport();
        setReport(data);
      } catch (err) {
        console.error('Failed to load report:', err);
        setError('Could not load report data. Is the backend running?');
      } finally {
        setLoading(false);
      }
    }
    loadReport();
  }, []);

  const handleExportCSV = () => {
    if (!report) return;
    const rows = [
      ['Provider Network Optimization Report'],
      ['Generated', new Date(report.generatedAt).toLocaleString()],
      [],
      ['NETWORK PERFORMANCE'],
      ['Total Providers', report.network.totalProviders],
      ['30-Min Access Compliance', `${report.network.access30min}%`],
      ['Average Quality Score', `${report.network.avgQuality}/5`],
      ['Average Cost per Service', `$${report.network.avgCost}`],
      ['Coverage Gaps', report.network.gapCount],
      ['Members at Risk', report.network.membersAtRisk],
      [],
      ['CURRENT VS OPTIMIZED NETWORK'],
      ['Metric', 'Current', 'Recommended'],
      ['Providers', report.currentVsOptimized.current.providers, report.currentVsOptimized.recommended.providers],
      ['Cost ($M)', report.currentVsOptimized.current.cost, report.currentVsOptimized.recommended.cost],
      ['30-Min Access (%)', report.currentVsOptimized.current.access30min, report.currentVsOptimized.recommended.access30min],
      ['Quality Score', report.currentVsOptimized.current.quality, report.currentVsOptimized.recommended.quality],
      ['Gaps', report.currentVsOptimized.current.gaps, report.currentVsOptimized.recommended.gaps],
      ['Cost Reduction %', '', report.currentVsOptimized.costReductionPercent],
      [],
      ['COST IMPACT'],
      ['Current Total Cost ($M)', report.costImpact.current.totalCost],
      ['Optimized Total Cost ($M)', report.costImpact.optimized.totalCost],
      ['Savings ($M)', report.costImpact.savings.amount],
      ['Savings %', report.costImpact.savings.percentage],
      [],
      ['GEOGRAPHIC COVERAGE GAPS (TOP 10 STATES)'],
      ['State', 'Gap Count', '30-Min Access %'],
      ...report.geographicGaps.map((g) => [g.state, g.gapCount, `${g.accessPct}%`]),
      [],
      ['QUALITY PERFORMANCE - TOP STATES'],
      ['State', 'Avg Quality', 'Provider Count'],
      ...report.qualityPerformance.topStates.map((s) => [s.state, s.avgQuality, s.count]),
      [],
      ['QUALITY PERFORMANCE - BOTTOM STATES'],
      ['State', 'Avg Quality', 'Provider Count'],
      ...report.qualityPerformance.bottomStates.map((s) => [s.state, s.avgQuality, s.count]),
      [],
      ['PROVIDER RECOMMENDATIONS'],
      ['Action', 'Count'],
      ['Add', report.providerRecommendations.add],
      ['Retain', report.providerRecommendations.retain],
      ['Review', report.providerRecommendations.review],
      ['Remove', report.providerRecommendations.remove],
    ];
    downloadCSV(`network-report-${new Date().toISOString().split('T')[0]}.csv`, rows);
  };

  const handleExportPDF = () => {
    window.print();
  };

  if (loading) {
    return <div className="text-center py-16 text-slate-500 text-sm">Loading report data...</div>;
  }

  if (error || !report) {
    return <div className="text-center py-16 text-red-500 text-sm">{error || 'No report data available.'}</div>;
  }

  const { network, currentVsOptimized, costImpact, geographicGaps, qualityPerformance, providerRecommendations } = report;

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Export Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Network Reports
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Live network performance, cost, coverage, and quality summary — generated from the current 210K-provider dataset.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={handleExportPDF}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-md shadow-blue-500/20 flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      {/* Report Content (this section prints) */}
      <div className="bg-white rounded-2xl border border-slate-200 card-shadow p-6 space-y-6 print:border-0 print:shadow-none">
        <div className="border-b border-slate-100 pb-4">
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
            Network Performance Summary
          </span>
          <h3 className="text-xl font-extrabold text-slate-900">
            Executive Network Optimization Overview
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">Generated {new Date(report.generatedAt).toLocaleString()}</p>
        </div>

        {/* Core Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div>
            <div className="text-[11px] text-slate-400 font-semibold">30-Min Access</div>
            <div className={`text-lg font-extrabold mt-0.5 ${network.access30min >= 95 ? 'text-emerald-700' : 'text-amber-600'}`}>{network.access30min}%</div>
            <div className="text-[10px] text-slate-500">{network.access30min >= 95 ? '≥ 95% Target' : 'Below 95% Target'}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-semibold">Quality Score</div>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">{network.avgQuality} / 5</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-semibold">Network Cost</div>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">${currentVsOptimized.current.cost}M</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-semibold">Coverage Gaps</div>
            <div className="text-lg font-extrabold text-amber-600 mt-0.5">{network.gapCount.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-semibold">Total Providers</div>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">{network.totalProviders.toLocaleString()}</div>
          </div>
        </div>

        {/* Current vs Optimized */}
        <div>
          <h4 className="text-sm font-extrabold text-slate-900 mb-3">Current vs Optimized Network</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="text-[10px] text-slate-500 font-bold mb-2 uppercase">Current</div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Providers</span><span className="font-bold">{currentVsOptimized.current.providers.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Cost</span><span className="font-bold">${currentVsOptimized.current.cost}M</span></div>
                <div className="flex justify-between"><span className="text-slate-500">30-Min Access</span><span className="font-bold">{currentVsOptimized.current.access30min}%</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Quality</span><span className="font-bold">{currentVsOptimized.current.quality}/5</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Gaps</span><span className="font-bold text-red-600">{currentVsOptimized.current.gaps.toLocaleString()}</span></div>
              </div>
            </div>
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
              <div className="text-[10px] text-blue-700 font-bold mb-2 uppercase">Recommended</div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Providers</span><span className="font-bold">{currentVsOptimized.recommended.providers.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Cost</span><span className="font-bold">${currentVsOptimized.recommended.cost}M</span></div>
                <div className="flex justify-between"><span className="text-slate-500">30-Min Access</span><span className="font-bold">{currentVsOptimized.recommended.access30min}%</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Quality</span><span className="font-bold">{currentVsOptimized.recommended.quality}/5</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Gaps</span><span className="font-bold text-emerald-600">{currentVsOptimized.recommended.gaps.toLocaleString()}</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* Cost Impact */}
        <div>
          <h4 className="text-sm font-extrabold text-slate-900 mb-3">Total Cost & Savings</h4>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-3 text-center">
              <div className="text-lg font-extrabold text-slate-900">${costImpact.current.totalCost}M</div>
              <div className="text-[10px] text-slate-500 mt-1">Current Annual Cost</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3 text-center">
              <div className="text-lg font-extrabold text-slate-900">${costImpact.optimized.totalCost}M</div>
              <div className="text-[10px] text-slate-500 mt-1">Optimized Annual Cost</div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
              <div className="text-lg font-extrabold text-emerald-700">${costImpact.savings.amount}M</div>
              <div className="text-[10px] text-emerald-600 mt-1">Projected Savings ({costImpact.savings.percentage}%)</div>
            </div>
          </div>
        </div>

        {/* Geographic Gaps */}
        <div>
          <h4 className="text-sm font-extrabold text-slate-900 mb-3">Geographic Coverage Gaps — Top 10 States</h4>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-100">
                <tr>
                  <th className="text-left font-bold text-slate-600 px-3 py-2">State</th>
                  <th className="text-left font-bold text-slate-600 px-3 py-2">Gap Count</th>
                  <th className="text-left font-bold text-slate-600 px-3 py-2">30-Min Access %</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {geographicGaps.map((g, i) => (
                  <tr key={g.state} className={i % 2 === 1 ? 'bg-slate-50' : ''}>
                    <td className="px-3 py-2 font-semibold text-slate-800">{g.state}</td>
                    <td className="px-3 py-2 text-slate-700">{g.gapCount}</td>
                    <td className="px-3 py-2 text-slate-700">{g.accessPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quality Performance */}
        <div>
          <h4 className="text-sm font-extrabold text-slate-900 mb-3">Quality Performance by State</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-[11px] font-bold text-emerald-700 mb-2">Top 5 States</div>
              <div className="space-y-1.5 text-xs">
                {qualityPerformance.topStates.map((s) => (
                  <div key={s.state} className="flex justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                    <span className="font-semibold text-slate-700">{s.state}</span>
                    <span className="font-bold text-emerald-700">{s.avgQuality}/5</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-red-700 mb-2">Bottom 5 States</div>
              <div className="space-y-1.5 text-xs">
                {qualityPerformance.bottomStates.map((s) => (
                  <div key={s.state} className="flex justify-between bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                    <span className="font-semibold text-slate-700">{s.state}</span>
                    <span className="font-bold text-red-700">{s.avgQuality}/5</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Provider Recommendations */}
        <div>
          <h4 className="text-sm font-extrabold text-slate-900 mb-3">Provider Recommendations</h4>
          <div className="grid grid-cols-4 gap-3 text-center text-xs">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              <Plus className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
              <div className="font-extrabold text-emerald-700 text-lg">{providerRecommendations.add}</div>
              <div className="text-[10px] text-emerald-600">ADD</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
              <CheckCircle2 className="w-4 h-4 text-blue-600 mx-auto mb-1" />
              <div className="font-extrabold text-blue-700 text-lg">{providerRecommendations.retain.toLocaleString()}</div>
              <div className="text-[10px] text-blue-600">RETAIN</div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
              <Eye className="w-4 h-4 text-amber-600 mx-auto mb-1" />
              <div className="font-extrabold text-amber-700 text-lg">{providerRecommendations.review.toLocaleString()}</div>
              <div className="text-[10px] text-amber-600">REVIEW</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-3">
              <Minus className="w-4 h-4 text-red-600 mx-auto mb-1" />
              <div className="font-extrabold text-red-700 text-lg">{providerRecommendations.remove.toLocaleString()}</div>
              <div className="text-[10px] text-red-600">REMOVE</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
