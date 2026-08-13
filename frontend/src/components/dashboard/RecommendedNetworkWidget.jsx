import React from 'react';
import { CheckCircle, ArrowRight, Sparkles, AlertCircle, PlusCircle, RefreshCw } from 'lucide-react';
import { topRecommendations } from '../../data/mockData';

export default function RecommendedNetworkWidget({ onViewAll }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 card-shadow p-6 flex flex-col justify-between">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Recommended Network</h3>
              <p className="text-xs text-slate-500">AI-driven network optimization actions</p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
            3 High-Priority Actions
          </span>
        </div>

        {/* List of Recommendations */}
        <div className="space-y-3">
          {topRecommendations.map((rec) => (
            <div
              key={rec.id}
              className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-white hover:border-slate-300 card-shadow-hover transition-all flex items-start justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 p-2 rounded-lg ${
                    rec.category === 'Add'
                      ? 'bg-emerald-100 text-emerald-700'
                      : rec.category === 'Review'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {rec.category === 'Add' ? (
                    <PlusCircle className="w-4 h-4" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {rec.title}
                  </h4>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">{rec.description}</p>
                </div>
              </div>

              {/* Impact Badge */}
              <div className="shrink-0 text-right">
                <span
                  className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${rec.impactColor}`}
                >
                  {rec.impact}
                </span>
                <div className="text-[10px] font-semibold text-slate-400 mt-1">
                  {rec.costImpact}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Link / Button */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
        <span className="text-xs text-slate-500 font-medium">
          Automated daily optimization model scan
        </span>
        <button
          onClick={onViewAll}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-sm shadow-blue-500/20 flex items-center gap-2 transition-all active:scale-98"
        >
          <span>View Recommended Network</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
