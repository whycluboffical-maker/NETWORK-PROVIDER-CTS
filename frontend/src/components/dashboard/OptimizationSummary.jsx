import React from 'react';
import { ArrowRight, Sliders, TrendingUp, TrendingDown, CheckCircle2, ShieldCheck } from 'lucide-react';
import { optimizationSummary } from '../../data/mockData';

export default function OptimizationSummary({ onExploreOptimization }) {
  const { current, recommended, projectedImpact } = optimizationSummary;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 card-shadow p-6 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">Optimization Summary</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Network rationalization scenario model vs baseline
          </p>
        </div>
        <button
          onClick={onExploreOptimization}
          className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
        >
          <span>Full Scenario Model</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Side-by-Side Comparison Cards with Connecting Arrow */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative items-center mb-6">
        {/* Current Network Card */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/90 relative">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/60 mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Current Network
            </span>
            <span className="text-[11px] font-semibold text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded-md">
              Baseline
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Providers:</span>
              <span className="font-extrabold text-slate-800">{current.providers}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Access Compliance:</span>
              <span className="font-extrabold text-amber-700">{current.accessCompliance}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Quality Score:</span>
              <span className="font-extrabold text-slate-800">{current.qualityScore}</span>
            </div>
            <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-200/60">
              <span className="text-slate-500 font-medium">Total Cost:</span>
              <span className="font-extrabold text-slate-900 text-sm">{current.totalCost}</span>
            </div>
          </div>
        </div>

        {/* Center Arrow Indicator (Desktop) */}
        <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-blue-600 text-white items-center justify-center shadow-lg ring-4 ring-white z-10">
          <ArrowRight className="w-4 h-4" />
        </div>

        {/* Recommended Network Card */}
        <div className="bg-gradient-to-br from-blue-50/80 via-indigo-50/40 to-white rounded-xl p-4 border border-blue-200 relative shadow-xs">
          <div className="flex items-center justify-between pb-2.5 border-b border-blue-200/60 mb-3">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              Recommended Network
            </span>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-200">
              Optimal
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-600 font-medium">Providers:</span>
              <span className="font-extrabold text-blue-900">{recommended.providers}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-600 font-medium">Access Compliance:</span>
              <span className="font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                {recommended.accessCompliance}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-600 font-medium">Quality Score:</span>
              <span className="font-extrabold text-emerald-700">{recommended.qualityScore}</span>
            </div>
            <div className="flex justify-between items-center text-xs pt-1 border-t border-blue-200/60">
              <span className="text-slate-600 font-medium">Total Cost:</span>
              <span className="font-extrabold text-emerald-700 text-sm">{recommended.totalCost}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Projected Impact Strip Below */}
      <div className="bg-slate-900 rounded-xl p-6 text-white min-h-[210px]">
        <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
          <span className="text-sm font-bold uppercase tracking-wider text-slate-400">
            Projected Impact
          </span>
          <span className="text-sm font-semibold text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded border border-emerald-800">
            Validated Model
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="bg-slate-800/80 p-4 rounded-lg border border-slate-700/60 min-h-[100px] flex flex-col justify-center">
            <div className="text-lg font-extrabold text-emerald-400 flex items-center justify-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              113 Providers
            </div>
            <div className="text-xs text-slate-400 mt-1">Optimized Count</div>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-lg border border-slate-700/60 min-h-[100px] flex flex-col justify-center">
            <div className="text-lg font-extrabold text-emerald-400 flex items-center justify-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              10.8% Cost Savings
            </div>
            <div className="text-xs text-slate-400 mt-1">$900K/mo Saved</div>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-lg border border-slate-700/60 min-h-[100px] flex flex-col justify-center">
            <div className="text-lg font-extrabold text-emerald-400 flex items-center justify-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              1.4% Access
            </div>
            <div className="text-xs text-slate-400 mt-1">Improvement</div>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-lg border border-slate-700/60 min-h-[100px] flex flex-col justify-center">
            <div className="text-lg font-extrabold text-emerald-400 flex items-center justify-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              0.2 Quality
            </div>
            <div className="text-xs text-slate-400 mt-1">Rating Boost</div>
          </div>
        </div>
      </div>
    </div>
  );
}
