import React, { useState, useEffect } from 'react';
import { History, TrendingDown, TrendingUp, DollarSign, Compass, AlertTriangle, Users, X, ArrowRight } from 'lucide-react';
import { getOptimizationRuns, getOptimizationRun } from '../../api/historyApi';

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function HistoryView() {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRun, setSelectedRun] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    async function loadRuns() {
      try {
        setLoading(true);
        const data = await getOptimizationRuns();
        setRuns(data.runs || []);
      } catch (err) {
        console.error('Failed to load optimization history:', err);
        setError('Could not load optimization history. Is the backend running?');
      } finally {
        setLoading(false);
      }
    }
    loadRuns();
  }, []);

  const openRun = async (id) => {
    setLoadingDetail(true);
    try {
      const data = await getOptimizationRun(id);
      setSelectedRun(data);
    } catch (err) {
      console.error('Failed to load run detail:', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const totalRuns = runs.length;
  const totalSavings = runs.reduce((sum, r) => sum + (r.costSavings || 0), 0);
  const totalGapsResolved = runs.reduce((sum, r) => sum + (r.gapsResolved || 0), 0);
  const avgAccessImprovement = totalRuns
    ? (runs.reduce((sum, r) => sum + (r.accessImprovement || 0), 0) / totalRuns).toFixed(1)
    : 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Optimization Run History
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            A record of every optimization run — settings used, providers changed, and impact on cost, access, and gaps.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 card-shadow">
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500 uppercase">
            <span>Total Runs</span>
            <History className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{totalRuns}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 card-shadow">
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500 uppercase">
            <span>Total Cost Savings</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-2">${totalSavings.toFixed(1)}M</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 card-shadow">
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500 uppercase">
            <span>Avg Access Gain</span>
            <Compass className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {avgAccessImprovement > 0 ? '+' : ''}{avgAccessImprovement}%
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 card-shadow">
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500 uppercase">
            <span>Gaps Resolved</span>
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{totalGapsResolved}</div>
        </div>
      </div>

      {/* Run Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200 card-shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700">Optimization Runs</span>
          <span className="text-xs text-slate-400">Live PostgreSQL data</span>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-500 text-sm">Loading history...</div>
        ) : error ? (
          <div className="text-center py-12 text-red-500 text-sm">{error}</div>
        ) : totalRuns === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            No optimization runs saved yet. Go to the Optimizer page, run an optimization, and click
            <span className="font-semibold text-slate-600"> "Save to History"</span> to start building a record.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                <tr>
                  <th className="px-6 py-3">Run Date</th>
                  <th className="px-4 py-3">Strategy</th>
                  <th className="px-4 py-3">Access Target</th>
                  <th className="px-4 py-3">Providers Changed</th>
                  <th className="px-4 py-3">Cost Savings</th>
                  <th className="px-4 py-3">Access Improvement</th>
                  <th className="px-4 py-3">Gaps Resolved</th>
                  <th className="px-6 py-3 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {runs.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-900">{formatDate(r.runAt)}</td>
                    <td className="px-4 py-3.5 capitalize">{r.settings.strategy}</td>
                    <td className="px-4 py-3.5">{r.settings.accessTarget}%</td>
                    <td className="px-4 py-3.5 font-semibold">{r.providersChanged.toLocaleString()}</td>
                    <td className="px-4 py-3.5 font-extrabold text-emerald-700">${r.costSavings}M</td>
                    <td className="px-4 py-3.5 font-extrabold text-blue-700">
                      {r.accessImprovement > 0 ? '+' : ''}{r.accessImprovement}%
                    </td>
                    <td className="px-4 py-3.5 font-semibold">{r.gapsResolved}</td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        onClick={() => openRun(r.id)}
                        className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        Compare to Current
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Compare Modal */}
      {(selectedRun || loadingDetail) && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedRun(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {loadingDetail || !selectedRun ? (
              <div className="text-center py-12 text-slate-500 text-sm">Loading run detail...</div>
            ) : (
              <>
                <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[11px] font-extrabold text-blue-600 uppercase tracking-wider">
                      Run from {formatDate(selectedRun.run.runAt)}
                    </span>
                    <h3 className="text-xl font-extrabold text-slate-900">
                      {selectedRun.run.settings.strategy.charAt(0).toUpperCase() + selectedRun.run.settings.strategy.slice(1)} Strategy
                    </h3>
                    <p className="text-xs text-slate-400">
                      Access target {selectedRun.run.settings.accessTarget}% · Max travel {selectedRun.run.settings.maxTravelMinutes} min · Quality ≥ {selectedRun.run.settings.qualityThreshold}
                    </p>
                  </div>
                  <button onClick={() => setSelectedRun(null)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Saved Run: Current vs Recommended (at time of run) */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="text-[10px] text-slate-500 font-bold mb-3 uppercase">Network at time of run</div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-slate-500">Providers</span><span className="font-bold">{selectedRun.run.current.providers.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Cost</span><span className="font-bold">${selectedRun.run.current.cost}M</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">30-Min Access</span><span className="font-bold">{selectedRun.run.current.access30min}%</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Quality</span><span className="font-bold">{selectedRun.run.current.quality}/5</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Gaps</span><span className="font-bold text-red-600">{selectedRun.run.current.gaps}</span></div>
                    </div>
                  </div>
                  <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                    <div className="text-[10px] text-blue-700 font-bold mb-3 uppercase">Recommended (this run)</div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-slate-500">Providers</span><span className="font-bold">{selectedRun.run.recommended.providers.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Cost</span><span className="font-bold">${selectedRun.run.recommended.cost}M</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">30-Min Access</span><span className="font-bold">{selectedRun.run.recommended.access30min}%</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Quality</span><span className="font-bold">{selectedRun.run.recommended.quality}/5</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Gaps</span><span className="font-bold text-emerald-600">{selectedRun.run.recommended.gaps}</span></div>
                    </div>
                  </div>
                </div>

                {/* This run's recommendation vs the LIVE network right now */}
                <div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase mb-2 flex items-center gap-2">
                    <ArrowRight className="w-3.5 h-3.5" /> How this run's recommendation compares to the network today
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <div className="text-[10px] text-slate-500 font-bold mb-3 uppercase">This run's recommendation</div>
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between"><span className="text-slate-500">30-Min Access</span><span className="font-bold">{selectedRun.run.recommended.access30min}%</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Cost</span><span className="font-bold">${selectedRun.run.recommended.cost}M</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Gaps</span><span className="font-bold">{selectedRun.run.recommended.gaps}</span></div>
                      </div>
                    </div>
                    <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                      <div className="text-[10px] text-emerald-700 font-bold mb-3 uppercase">Live network now</div>
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between"><span className="text-slate-500">30-Min Access</span><span className="font-bold">{selectedRun.liveNetwork.access30min}%</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Cost</span><span className="font-bold">${selectedRun.liveNetwork.cost}M</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Gaps</span><span className="font-bold">{selectedRun.liveNetwork.gaps}</span></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Impact summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-3 text-center">
                    <div className="text-lg font-extrabold text-emerald-700">${selectedRun.run.costSavings}M</div>
                    <div className="text-[10px] text-slate-500 mt-1">Cost Savings</div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3 text-center">
                    <div className="text-lg font-extrabold text-blue-700">
                      {selectedRun.run.accessImprovement > 0 ? '+' : ''}{selectedRun.run.accessImprovement}%
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Access Improvement</div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3 text-center">
                    <div className="text-lg font-extrabold text-slate-900">{selectedRun.run.gapsResolved}</div>
                    <div className="text-[10px] text-slate-500 mt-1">Gaps Resolved</div>
                  </div>
                </div>

                {/* Provider actions */}
                <div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase mb-2">Provider Action Breakdown</div>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                      <div className="font-extrabold text-emerald-700">{selectedRun.run.actions.add}</div>
                      <div className="text-[10px] text-emerald-600">ADD</div>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5">
                      <div className="font-extrabold text-blue-700">{selectedRun.run.actions.retain.toLocaleString()}</div>
                      <div className="text-[10px] text-blue-600">RETAIN</div>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                      <div className="font-extrabold text-amber-700">{selectedRun.run.actions.review.toLocaleString()}</div>
                      <div className="text-[10px] text-amber-600">REVIEW</div>
                    </div>
                    <div className="bg-red-50 border border-red-200 rounded-lg p-2.5">
                      <div className="font-extrabold text-red-700">{selectedRun.run.actions.remove.toLocaleString()}</div>
                      <div className="text-[10px] text-red-600">REMOVE</div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
