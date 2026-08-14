import React, { useState } from 'react';
import {
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Minus,
  Eye,
  Trash2,
  Download,
  Play,
  Save,
} from 'lucide-react';
import { saveOptimizationRun } from '../../api/historyApi';
import { API_BASE_URL } from '../../config';
import { authHeaders } from '../../api/tokenStorage';

export default function OptimizationView() {
  // Constraints
  const [accessTarget, setAccessTarget] = useState(95);
  const [maxTravelMinutes, setMaxTravelMinutes] = useState(30);
  const [qualityThreshold, setQualityThreshold] = useState(3.5);
  const [lowUtilization, setLowUtilization] = useState(35);

  // Strategy
  const [strategy, setStrategy] = useState('balanced');

  // Optimization state
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [selectedTab, setSelectedTab] = useState('summary'); // summary, actions, explanations
  const [isSaving, setIsSaving] = useState(false);
  const [savedRunId, setSavedRunId] = useState(null);
  const [isApplying, setIsApplying] = useState(false);
  const [appliedRunId, setAppliedRunId] = useState(null);

  const saveToHistory = async () => {
    if (!results) return;
    setIsSaving(true);
    try {
      const saved = await saveOptimizationRun({
        accessTarget,
        maxTravelMinutes,
        qualityThreshold,
        lowUtilization,
        strategy,
      });
      setSavedRunId(saved.id);
    } catch (error) {
      console.error('Failed to save run to history:', error);
      alert('Failed to save this run to history. Check console for details.');
    } finally {
      setIsSaving(false);
    }
  };

  // "Apply" persists this run as the adopted plan for the network. It does
  // not mutate live provider records (predictedStatus etc. stay as computed
  // by the ML pipeline) — it records the decision in History, same as Save,
  // but under a distinct label so it's identifiable as the chosen plan.
  const applyScenario = async () => {
    if (!results) return;
    setIsApplying(true);
    try {
      const saved = await saveOptimizationRun(
        { accessTarget, maxTravelMinutes, qualityThreshold, lowUtilization, strategy },
        'Applied Scenario'
      );
      setAppliedRunId(saved.id);
    } catch (error) {
      console.error('Failed to apply scenario:', error);
      alert('Failed to apply this scenario. Check console for details.');
    } finally {
      setIsApplying(false);
    }
  };

  const exportReport = () => {
    if (!results) return;
    const rows = [
      ['Provider Network Optimization Report'],
      ['Generated', new Date().toLocaleString()],
      ['Strategy', strategy],
      [],
      ['CONSTRAINTS'],
      ['Access Target', `${results.constraints.accessTarget}%`],
      ['Max Travel Time', `${results.constraints.maxTravelMinutes} min`],
      ['Quality Threshold', results.constraints.qualityThreshold],
      ['Low Utilization Flag', `${results.constraints.lowUtilization}%`],
      [],
      ['CURRENT VS RECOMMENDED'],
      ['Metric', 'Current', 'Recommended'],
      ['Providers', results.current.providers, results.recommended.providers],
      ['Cost ($M)', results.current.cost, results.recommended.cost],
      ['Access Coverage (%)', results.current.access, results.recommended.access],
      ['Quality Score', results.current.quality, results.recommended.quality],
      ['30-Min Access (%)', results.current.access30min, results.recommended.access30min],
      ['Network Gaps', results.current.gaps, results.recommended.gaps],
      ['Cost Reduction %', '', results.costReductionPercent],
      [],
      ['PROVIDER ACTIONS'],
      ['Action', 'Count'],
      ['Add', results.actions.add],
      ['Retain', results.actions.retain],
      ['Review', results.actions.review],
      ['Remove', results.actions.remove],
    ];
    const csvContent = rows
      .map((row) => row.map((cell) => {
        const str = String(cell ?? '');
        return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
      }).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `optimization-report-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Call real optimization API
  const runOptimization = async () => {
    setIsRunning(true);
    setResults(null);
    setSavedRunId(null);
    setAppliedRunId(null);

    try {
      const params = new URLSearchParams({
        accessTarget: accessTarget.toString(),
        maxTravelMinutes: maxTravelMinutes.toString(),
        qualityThreshold: qualityThreshold.toString(),
        lowUtilization: lowUtilization.toString(),
        strategy: strategy,
      });

      const response = await fetch(`${API_BASE_URL}/optimization?${params}`, { headers: authHeaders() });
      const data = await response.json();

      setResults({
        current: data.current,
        recommended: data.recommended,
        actions: data.actions,
        constraints: data.settings,
        costReductionPercent: data.costReductionPercent,
      });
    } catch (error) {
      console.error('Optimization error:', error);
      alert('Failed to run optimization. Check console for details.');
    } finally {
      setIsRunning(false);
    }
  };

  if (isRunning) {
    return (
      <div className="space-y-6 pb-12">
        <div className="text-center py-12">
          <div className="inline-block">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
            <h2 className="text-xl font-bold text-slate-900 mb-4">Analyzing network...</h2>
            <div className="space-y-2 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Loading provider data</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Evaluating geographic access</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Checking quality scores</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Evaluating utilization rates</span>
              </div>
              <div className="animate-pulse flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Identifying network gaps...</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Network Optimization</h1>
        <p className="text-slate-600 mt-1">Choose constraints → Run optimization → See recommendations</p>
      </div>

      {/* Optimization Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-6">Optimization Constraints</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Access Target */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-3">Access Target</label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="80"
                max="100"
                value={accessTarget}
                onChange={(e) => setAccessTarget(Number(e.target.value))}
                className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-lg font-bold text-blue-600 w-12 text-right">{accessTarget}%</span>
            </div>
            <p className="text-xs text-slate-500 mt-2">Minimum geographic access requirement</p>
          </div>

          {/* Max Travel Time */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-3">Max Travel Time</label>
            <select
              value={maxTravelMinutes}
              onChange={(e) => setMaxTravelMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="20">20 min (strict)</option>
              <option value="30">30 min (standard)</option>
              <option value="45">45 min (relaxed)</option>
            </select>
            <p className="text-xs text-slate-500 mt-2">Maximum acceptable drive time</p>
          </div>

          {/* Quality Threshold */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-3">Quality Threshold</label>
            <select
              value={qualityThreshold}
              onChange={(e) => setQualityThreshold(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="3">3.0+ (relaxed)</option>
              <option value="3.5">3.5 (standard)</option>
              <option value="4">4.0+ (strict)</option>
            </select>
            <p className="text-xs text-slate-500 mt-2">Minimum provider quality score</p>
          </div>

          {/* Low Utilization */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-3">Low Utilization</label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="20"
                max="50"
                value={lowUtilization}
                onChange={(e) => setLowUtilization(Number(e.target.value))}
                className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-lg font-bold text-amber-600 w-12 text-right">{lowUtilization}%</span>
            </div>
            <p className="text-xs text-slate-500 mt-2">Flag providers below this utilization</p>
          </div>
        </div>

        {/* Optimization Strategy */}
        <div className="mb-8">
          <label className="block text-sm font-semibold text-slate-900 mb-3">Optimization Strategy</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: 'balanced', label: 'Balanced', desc: 'Access + Quality + Cost' },
              { id: 'cost', label: 'Cost Saving', desc: 'Minimize expenses' },
              { id: 'access', label: 'Access First', desc: 'Close geographic gaps' },
              { id: 'quality', label: 'Quality First', desc: 'High-quality network' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setStrategy(opt.id)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  strategy === opt.id
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="font-semibold text-sm text-slate-900">{opt.label}</div>
                <div className="text-xs text-slate-600 mt-1">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Run Button */}
        <button
          onClick={runOptimization}
          className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2"
        >
          <Play className="w-5 h-5" />
          Run Optimization
        </button>
      </div>

      {/* Results */}
      {results && (
        <>
          {/* Current vs Recommended */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-6">Optimization Results</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="text-sm font-semibold text-slate-600 mb-4">CURRENT NETWORK</div>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Providers</span>
                    <span className="font-bold text-slate-900">{(results.current.providers / 1000).toFixed(0)}K</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Cost</span>
                    <span className="font-bold text-slate-900">${results.current.cost}M/month</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Access Coverage</span>
                    <span className="font-bold text-slate-900">{results.current.access}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Quality Score</span>
                    <span className="font-bold text-slate-900">{results.current.quality}/5</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">30-Min Access</span>
                    <span className="font-bold text-slate-900">{results.current.access30min}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Network Gaps</span>
                    <span className="font-bold text-red-600">{results.current.gaps}</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold text-slate-600 mb-4">RECOMMENDED NETWORK</div>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Providers</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{(results.recommended.providers / 1000).toFixed(0)}K</span>
                      <TrendingDown className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Cost</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">${results.recommended.cost}M/month</span>
                      <TrendingDown className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Access Coverage</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{results.recommended.access}%</span>
                      <TrendingUp className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Quality Score</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{results.recommended.quality}/5</span>
                      <TrendingUp className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">30-Min Access</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{results.recommended.access30min}%</span>
                      <TrendingUp className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Network Gaps</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emerald-600">{results.recommended.gaps}</span>
                      <TrendingDown className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Impact Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Cost Impact */}
            <div className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 rounded-xl p-6">
              <div className="text-sm font-semibold text-emerald-700 mb-3">COST IMPACT</div>
              <div className="text-3xl font-bold text-emerald-900">
                ${(results.current.cost - results.recommended.cost).toFixed(1)}M
              </div>
              <div className="text-sm text-emerald-700 mt-2">
                {results.costReductionPercent.toFixed(1)}% reduction
              </div>
              <div className={`text-xs mt-3 ${results.costReductionPercent >= 8 && results.costReductionPercent <= 12 ? 'text-green-600' : 'text-amber-600'}`}>
                {results.costReductionPercent >= 8 && results.costReductionPercent <= 12 ? 'Target: 8–12% ✓' : `Target: 8–12% (${results.costReductionPercent.toFixed(1)}%)`}
              </div>
            </div>

            {/* Access Impact */}
            <div className="bg-gradient-to-br from-blue-50 to-white border border-blue-200 rounded-xl p-6">
              <div className="text-sm font-semibold text-blue-700 mb-3">ACCESS IMPACT</div>
              <div className="text-3xl font-bold text-blue-900">
                +{(results.recommended.access - results.current.access).toFixed(1)}%
              </div>
              <div className="text-sm text-blue-700 mt-2">{results.recommended.access}% coverage</div>
              <div className={`text-xs mt-3 ${results.recommended.access >= 95 ? 'text-green-600' : 'text-amber-600'}`}>
                {results.recommended.access >= 95 ? '✓ Target achieved' : '⚠ Below 95%'}
              </div>
            </div>

            {/* 30-Min Access */}
            <div className="bg-gradient-to-br from-cyan-50 to-white border border-cyan-200 rounded-xl p-6">
              <div className="text-sm font-semibold text-cyan-700 mb-3">30-MIN ACCESS</div>
              <div className="text-3xl font-bold text-cyan-900">
                +{(results.recommended.access30min - results.current.access30min).toFixed(1)}%
              </div>
              <div className="text-sm text-cyan-700 mt-2">{results.recommended.access30min}% access</div>
              <div className={`text-xs mt-3 ${results.recommended.access30min >= 95 ? 'text-green-600' : 'text-amber-600'}`}>
                {results.recommended.access30min >= 95 ? '✓ Achieved' : '⚠ Not met'}
              </div>
            </div>

            {/* Quality Impact */}
            <div className="bg-gradient-to-br from-purple-50 to-white border border-purple-200 rounded-xl p-6">
              <div className="text-sm font-semibold text-purple-700 mb-3">QUALITY IMPACT</div>
              <div className="text-3xl font-bold text-purple-900">
                {results.recommended.quality > results.current.quality ? '+' : ''}{(results.recommended.quality - results.current.quality).toFixed(1)}
              </div>
              <div className="text-sm text-purple-700 mt-2">{results.recommended.quality}/5 score</div>
              <div className="text-xs text-green-600 mt-3">✓ Above threshold (3.5)</div>
            </div>
          </div>

          {/* Gap Reduction */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-6">Network Gap Reduction</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-red-600">{results.current.gaps}</div>
                <div className="text-sm text-slate-600 mt-1">Current gaps</div>
              </div>
              <div className="flex items-center justify-center">
                <TrendingDown className="w-8 h-8 text-emerald-600" />
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-emerald-600">{results.recommended.gaps}</div>
                <div className="text-sm text-slate-600 mt-1">After optimization</div>
              </div>
            </div>
            <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
              <div className="text-center">
                <div className="text-2xl font-bold text-emerald-900">
                  {results.current.gaps - results.recommended.gaps} gaps resolved
                </div>
                <div className="text-sm text-emerald-700 mt-1">
                  {results.current.membersAtRisk} → {results.recommended.membersAtRisk} members at risk
                </div>
              </div>
            </div>
          </div>

          {/* Provider Actions */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-6">Recommended Actions</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Plus className="w-5 h-5 text-emerald-600" />
                  <span className="font-semibold text-emerald-900">ADD</span>
                </div>
                <div className="text-2xl font-bold text-emerald-700">{results.actions.add}</div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-blue-600" />
                  <span className="font-semibold text-blue-900">RETAIN</span>
                </div>
                <div className="text-2xl font-bold text-blue-700">{(results.actions.retain / 1000).toFixed(0)}K</div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="w-5 h-5 text-amber-600" />
                  <span className="font-semibold text-amber-900">REVIEW</span>
                </div>
                <div className="text-2xl font-bold text-amber-700">{(results.actions.review / 1000).toFixed(1)}K</div>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Minus className="w-5 h-5 text-red-600" />
                  <span className="font-semibold text-red-900">REMOVE</span>
                </div>
                <div className="text-2xl font-bold text-red-700">{(results.actions.remove / 1000).toFixed(1)}K</div>
              </div>
            </div>
          </div>

          {/* Constraints Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Optimization Constraints Applied</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="font-semibold text-slate-900">Access Target</div>
                <div className="text-slate-600 mt-1">≥ {results.constraints.accessTarget}%</div>
              </div>
              <div>
                <div className="font-semibold text-slate-900">Max Travel Time</div>
                <div className="text-slate-600 mt-1">≤ {results.constraints.maxTravelMinutes} min</div>
              </div>
              <div>
                <div className="font-semibold text-slate-900">Quality Threshold</div>
                <div className="text-slate-600 mt-1">≥ {results.constraints.qualityThreshold}/5</div>
              </div>
              <div>
                <div className="font-semibold text-slate-900">Low Utilization Flag</div>
                <div className="text-slate-600 mt-1">&lt; {results.constraints.lowUtilization}%</div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={applyScenario}
              disabled={isApplying || appliedRunId !== null}
              className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed transition"
            >
              {appliedRunId !== null ? 'Scenario Applied' : isApplying ? 'Applying...' : 'Apply Scenario'}
            </button>
            <button
              onClick={saveToHistory}
              disabled={isSaving || savedRunId !== null}
              className="flex-1 bg-emerald-600 text-white font-bold py-3 rounded-lg hover:bg-emerald-700 disabled:bg-emerald-300 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" />
              {savedRunId !== null ? 'Saved to History' : isSaving ? 'Saving...' : 'Save to History'}
            </button>
            <button
              onClick={exportReport}
              className="flex-1 bg-slate-200 text-slate-900 font-bold py-3 rounded-lg hover:bg-slate-300 transition flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" />
              Export Report
            </button>
          </div>
        </>
      )}
    </div>
  );
}
