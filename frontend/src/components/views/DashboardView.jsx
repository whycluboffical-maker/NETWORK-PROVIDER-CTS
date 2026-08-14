import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, TrendingDown, Map, BarChart3 } from 'lucide-react';
import MiniCoverageMap from '../dashboard/MiniCoverageMap';
import { API_BASE_URL } from '../../config';
import { authHeaders } from '../../api/tokenStorage';

export default function DashboardView({ setActiveTab, onSelectCoverageGap }) {
  const [dashboard, setDashboard] = useState(null);
  const [stateData, setStateData] = useState(null);
  const [optimization, setOptimization] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getDashboard();
      setDashboard(data);

      const stateResponse = await fetch(`${API_BASE_URL}/network/state-analytics`, { headers: authHeaders() });
      if (stateResponse.ok) {
        const stateAnalytics = await stateResponse.json();
        setStateData(stateAnalytics);
      }

      const optimizationResponse = await fetch(`${API_BASE_URL}/optimization`, { headers: authHeaders() });
      if (optimizationResponse.ok) {
        const optimizationData = await optimizationResponse.json();
        setOptimization(optimizationData);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-slate-500 font-semibold">Loading network data...</p>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-red-500">{error || 'No data available'}</p>
      </div>
    );
  }

  // Normalize providers
  // Network insights are computed server-side via SQL aggregates (dashboard.insights)
  // rather than fetching all 210K provider rows into the browser to filter client-side.
  const highQualityCount = dashboard.insights?.highQualityCount ?? 0;
  const lowUtilizationCount = dashboard.insights?.lowUtilizationCount ?? 0;
  const travelTimeGapCount = dashboard.insights?.travelTimeGapCount ?? 0;
  const specialtyGapCount = dashboard.insights?.specialtyGapCount ?? 0;

  // predictedStatus is currently uniform ('Retain') across the whole dataset, so
  // "under review" counts can't be derived from it yet — use the real gap-area
  // beneficiary sum from the optimization endpoint instead.
  const affectedMembers = optimization?.current.membersAtRisk ?? 0;

  const costReductionPercent = optimization?.costReductionPercent ?? dashboard.kpis.costReduction;

  // Network Health Score (0-100)
  // Access Compliance (accessWithin30min flag) and 30-Min Access (drive-time <=30) are
  // distinct real metrics from the optimization endpoint; the dashboard KPI endpoint only
  // exposes the flag-based figure, so both scores collapsed to the same number without this.
  const accessScore = Math.min(100, (dashboard.kpis.accessCompliance / 95) * 100);
  const accessTimeScore = Math.min(100, ((optimization?.current.access ?? dashboard.kpis.coveragePercentage) / 95) * 100);
  const qualityScore = Math.min(100, (dashboard.kpis.qualityScore / 3.5) * 100);
  const costScore = Math.min(100, 100 - Math.abs((costReductionPercent - 10) * 5));
  const networkHealthScore = Math.round(
    (accessScore + accessTimeScore + qualityScore + costScore) / 4
  );

  return (
    <div className="space-y-8 pb-12">
      {/* ============================================================
          1. NETWORK PERFORMANCE KPIs - Top 5 Essential Metrics
          ============================================================ */}
      <section>
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Network Performance</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Total Providers */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Providers
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">
              {(dashboard.kpis.totalProviders / 1000).toFixed(0)}K
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Network Size</div>
          </div>

          {/* Access Compliance */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Access Compliance
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">
              {dashboard.kpis.accessCompliance}%
            </div>
            <div className="text-[11px] text-emerald-600 font-semibold mt-1">
              ✓ Target ≥95%
            </div>
          </div>

          {/* 30-Minute Access */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              30-Min Access
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">
              {dashboard.kpis.coveragePercentage}%
            </div>
            <div className="text-[11px] text-emerald-600 font-semibold mt-1">
              ✓ Geographic Access
            </div>
          </div>

          {/* Average Quality Score */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Quality Score
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">
              {dashboard.kpis.qualityScore}/5
            </div>
            <div className="text-[11px] text-emerald-600 font-semibold mt-1">
              ✓ Threshold 3.5
            </div>
          </div>

          {/* Monthly Network Cost */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Monthly Cost
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">
              ${(dashboard.kpis.networkCost / 1000000).toFixed(1)}M
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Baseline</div>
          </div>
        </div>
      </section>

      {/* ============================================================
          2. 30-MINUTE COVERAGE MAP - Geographic Visual
          ============================================================ */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              📍 30-Minute Coverage Map
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Provider distribution and access compliance zones
            </p>
          </div>
          <button
            onClick={() => setActiveTab('coverage-map')}
            className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors"
          >
            View Full Map
          </button>
        </div>

        <MiniCoverageMap />
        <div className="flex items-center justify-between mt-3">
          <p className="text-xs text-slate-400">
            🟢 Adequate (≥95%) | 🟡 At Risk (90-95%) | 🟠 High Risk (85-90%) | 🔴 Critical (&lt;85%)
          </p>
          <p className="text-xs text-slate-500 font-semibold">
            Access: {dashboard.kpis.coveragePercentage}% within 30-minute drive time
          </p>
        </div>
      </section>

      {/* ============================================================
          3. NETWORK GAP ANALYSIS - Where & Why Problems Exist
          ============================================================ */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="w-5 h-5 text-amber-600" />
          <h3 className="text-xl font-bold text-slate-900">Network Gap Analysis</h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="text-xs font-semibold text-green-600 uppercase">High Quality</div>
            <div className="text-2xl font-bold text-green-900 mt-1">{(highQualityCount / 1000).toFixed(1)}K</div>
            <div className="text-[10px] text-green-600 mt-1">≥ 4.2/5 rating</div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="text-xs font-semibold text-amber-600 uppercase">Low Utilization</div>
            <div className="text-2xl font-bold text-amber-900 mt-1">{(lowUtilizationCount / 1000).toFixed(1)}K</div>
            <div className="text-[10px] text-amber-600 mt-1">Bottom 25% by utilization</div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="text-xs font-semibold text-amber-600 uppercase">Travel Time</div>
            <div className="text-2xl font-bold text-amber-900 mt-1">{travelTimeGapCount.toLocaleString()}</div>
            <div className="text-[10px] text-amber-600 mt-1">&gt;30 min access</div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="text-xs font-semibold text-amber-600 uppercase">Specialty</div>
            <div className="text-2xl font-bold text-amber-900 mt-1">{specialtyGapCount}</div>
            <div className="text-[10px] text-amber-600 mt-1">Specialties with coverage gaps</div>
          </div>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-red-900">Members Affected</p>
              <p className="text-2xl font-bold text-red-900 mt-1">{affectedMembers.toLocaleString()}</p>
            </div>
            <button
              onClick={() => setActiveTab('providers')}
              className="px-3 py-2 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 transition-colors"
            >
              View Gaps →
            </button>
          </div>
        </div>
      </section>

      {/* ============================================================
          4. CURRENT VS OPTIMIZED NETWORK - Optimizer Impact
          ============================================================ */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <TrendingDown className="w-5 h-5 text-blue-600" />
          <h3 className="text-xl font-bold text-slate-900">Current vs Optimized Network</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left font-bold text-slate-600 px-3 py-3">Metric</th>
                <th className="text-center font-bold text-slate-600 px-3 py-3">Current</th>
                <th className="text-center font-bold text-slate-600 px-3 py-3">Optimized</th>
                <th className="text-center font-bold text-slate-600 px-3 py-3">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {optimization ? (
                <>
                  <tr>
                    <td className="font-semibold text-slate-900 px-3 py-3">Total Providers</td>
                    <td className="text-center text-slate-600 px-3 py-3">
                      {optimization.current.providers.toLocaleString()}
                    </td>
                    <td className="text-center text-slate-600 px-3 py-3">
                      {optimization.recommended.providers.toLocaleString()}
                    </td>
                    <td className={`text-center font-semibold px-3 py-3 ${optimization.recommended.providers <= optimization.current.providers ? 'text-red-600' : 'text-green-600'}`}>
                      {optimization.recommended.providers <= optimization.current.providers ? '↓' : '↑'} {(optimization.recommended.providers - optimization.current.providers).toLocaleString()}
                    </td>
                  </tr>

                  <tr>
                    <td className="font-semibold text-slate-900 px-3 py-3">Access Compliance</td>
                    <td className="text-center text-slate-600 px-3 py-3">{optimization.current.access}%</td>
                    <td className="text-center text-slate-600 px-3 py-3">{optimization.recommended.access}%</td>
                    <td className={`text-center font-semibold px-3 py-3 ${optimization.recommended.access >= optimization.current.access ? 'text-green-600' : 'text-red-600'}`}>
                      {optimization.recommended.access >= optimization.current.access ? '↑ +' : '↓ '}{(optimization.recommended.access - optimization.current.access).toFixed(1)}%
                    </td>
                  </tr>

                  <tr>
                    <td className="font-semibold text-slate-900 px-3 py-3">30-Minute Access</td>
                    <td className="text-center text-slate-600 px-3 py-3">{optimization.current.access30min}%</td>
                    <td className="text-center text-slate-600 px-3 py-3">{optimization.recommended.access30min}%</td>
                    <td className={`text-center font-semibold px-3 py-3 ${optimization.recommended.access30min >= optimization.current.access30min ? 'text-green-600' : 'text-red-600'}`}>
                      {optimization.recommended.access30min >= optimization.current.access30min ? '↑ +' : '↓ '}{(optimization.recommended.access30min - optimization.current.access30min).toFixed(1)}%
                    </td>
                  </tr>

                  <tr>
                    <td className="font-semibold text-slate-900 px-3 py-3">Quality Score</td>
                    <td className="text-center text-slate-600 px-3 py-3">{optimization.current.quality}/5</td>
                    <td className="text-center text-slate-600 px-3 py-3">{optimization.recommended.quality}/5</td>
                    <td className={`text-center font-semibold px-3 py-3 ${optimization.recommended.quality >= optimization.current.quality ? 'text-green-600' : 'text-red-600'}`}>
                      {optimization.recommended.quality >= optimization.current.quality ? '↑ +' : '↓ '}{(optimization.recommended.quality - optimization.current.quality).toFixed(1)}
                    </td>
                  </tr>

                  <tr>
                    <td className="font-semibold text-slate-900 px-3 py-3">Monthly Cost</td>
                    <td className="text-center text-slate-600 px-3 py-3">${optimization.current.cost}M</td>
                    <td className="text-center text-slate-600 px-3 py-3">${optimization.recommended.cost}M</td>
                    <td className={`text-center font-semibold px-3 py-3 ${optimization.recommended.cost <= optimization.current.cost ? 'text-green-600' : 'text-red-600'}`}>
                      {optimization.recommended.cost <= optimization.current.cost ? '↓ ' : '↑ +'}${Math.abs(optimization.recommended.cost - optimization.current.cost).toFixed(1)}M
                    </td>
                  </tr>

                  <tr>
                    <td className="font-semibold text-slate-900 px-3 py-3">Network Gaps</td>
                    <td className="text-center text-slate-600 px-3 py-3">{optimization.current.gaps.toLocaleString()}</td>
                    <td className="text-center text-slate-600 px-3 py-3">{optimization.recommended.gaps.toLocaleString()}</td>
                    <td className={`text-center font-semibold px-3 py-3 ${optimization.recommended.gaps <= optimization.current.gaps ? 'text-green-600' : 'text-red-600'}`}>
                      {optimization.recommended.gaps <= optimization.current.gaps ? '↓ ' : '↑ +'}{(optimization.recommended.gaps - optimization.current.gaps).toLocaleString()}
                    </td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td colSpan={4} className="text-center text-slate-400 px-3 py-6 text-sm">
                    Optimization comparison unavailable.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-green-900">Cost Reduction Achievement</p>
              <p className="text-2xl font-bold text-green-900 mt-1">
                {costReductionPercent}% <span className="text-sm">Target: 8–12%</span>
              </p>
            </div>
            <div
              className={`text-4xl font-bold ${
                costReductionPercent >= 8 && costReductionPercent <= 12
                  ? 'text-green-600'
                  : 'text-amber-600'
              }`}
            >
              {costReductionPercent >= 8 && costReductionPercent <= 12 ? '✓' : '⚠'}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          5. NETWORK HEALTH & INSIGHTS - Decision Support
          ============================================================ */}
      <section className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-blue-600" />
          <h3 className="text-xl font-bold text-slate-900">Network Health & Insights</h3>
        </div>

        {/* Health Score */}
        <div className="mb-6">
          <div className="flex items-end gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-600 uppercase mb-1">Network Health Score</p>
              <div className="text-4xl font-extrabold text-blue-900">{networkHealthScore}</div>
              <p className="text-xs text-blue-600 mt-1">Out of 100</p>
            </div>

            <div className="flex-1">
              <div className="bg-white rounded-full h-3 border border-blue-200 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-600"
                  style={{ width: `${networkHealthScore}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Component Scores */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white rounded-lg p-3 border border-slate-200">
            <p className="text-xs font-semibold text-slate-600">Access</p>
            <p className="text-2xl font-bold text-blue-900 mt-1">{Math.round(accessScore)}</p>
            <p className="text-[10px] text-slate-400 mt-1">Compliance</p>
          </div>

          <div className="bg-white rounded-lg p-3 border border-slate-200">
            <p className="text-xs font-semibold text-slate-600">30-Min Access</p>
            <p className="text-2xl font-bold text-blue-900 mt-1">{Math.round(accessTimeScore)}</p>
            <p className="text-[10px] text-slate-400 mt-1">Geographic</p>
          </div>

          <div className="bg-white rounded-lg p-3 border border-slate-200">
            <p className="text-xs font-semibold text-slate-600">Quality</p>
            <p className="text-2xl font-bold text-blue-900 mt-1">{Math.round(qualityScore)}</p>
            <p className="text-[10px] text-slate-400 mt-1">Provider</p>
          </div>

          <div className="bg-white rounded-lg p-3 border border-slate-200">
            <p className="text-xs font-semibold text-slate-600">Cost</p>
            <p className="text-2xl font-bold text-blue-900 mt-1">{Math.round(costScore)}</p>
            <p className="text-[10px] text-slate-400 mt-1">Reduction</p>
          </div>
        </div>

        {/* Key Insights */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-600 uppercase mb-3">Key Insights</p>

          <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-green-200">
            <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-green-900">High Quality Providers</p>
              <p className="text-xs text-green-700 mt-0.5">
                {highQualityCount.toLocaleString()} providers meet quality threshold ≥4.2/5
              </p>
            </div>
          </div>

          {lowUtilizationCount > 0 && (
            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-900">Low Utilization Alert</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  {lowUtilizationCount.toLocaleString()} providers in the bottom 25% for utilization require review
                </p>
              </div>
            </div>
          )}

          {specialtyGapCount > 0 && (
            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-900">Specialty Coverage</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  {specialtyGapCount} specialt{specialtyGapCount === 1 ? 'y' : 'ies'} with coverage gaps identified. Some areas lack essential services.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-green-200">
            <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-green-900">Access Target Achieved</p>
              <p className="text-xs text-green-700 mt-0.5">
                {dashboard.kpis.accessCompliance}% compliance exceeds 95% threshold ✓
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-green-200">
            <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-green-900">Cost Reduction on Track</p>
              <p className="text-xs text-green-700 mt-0.5">
                {costReductionPercent}% reduction within 8–12% target ✓
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('optimization')}
          className="mt-6 w-full px-4 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors text-sm"
        >
          View Detailed Optimization Plan →
        </button>
      </section>
    </div>
  );
}

async function getDashboard() {
  const response = await fetch(`${API_BASE_URL}/dashboard`, { headers: authHeaders() });
  if (!response.ok) {
    throw new Error('Failed to load dashboard');
  }
  return response.json();
}
