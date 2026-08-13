import React from 'react';
import { Bell, AlertOctagon, TrendingDown, RefreshCw, ArrowRight, CheckCircle2 } from 'lucide-react';
import { alertsList } from '../../data/mockData';

const alertIcons = {
  AlertOctagon: AlertOctagon,
  TrendingDown: TrendingDown,
  RefreshCw: RefreshCw,
  CheckCircle2: CheckCircle2,
};

export default function AlertsWidget({ onViewAll }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 card-shadow p-6 flex flex-col justify-between">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Network Alerts</h3>
              <p className="text-xs text-slate-500">Real-time system & dataset notifications</p>
            </div>
          </div>
          <button
            onClick={onViewAll}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Alerts Items */}
        <div className="space-y-3">
          {alertsList.slice(0, 3).map((alt) => {
            const IconComponent = alertIcons[alt.icon] || Bell;
            return (
              <div
                key={alt.id}
                className={`p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                  alt.type === 'danger'
                    ? 'bg-red-50/50 border-red-200/80 text-red-900'
                    : alt.type === 'warning'
                    ? 'bg-amber-50/50 border-amber-200/80 text-amber-900'
                    : 'bg-blue-50/50 border-blue-200/80 text-blue-900'
                }`}
              >
                <div
                  className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                    alt.type === 'danger'
                      ? 'bg-red-100 text-red-600'
                      : alt.type === 'warning'
                      ? 'bg-amber-100 text-amber-600'
                      : 'bg-blue-100 text-blue-600'
                  }`}
                >
                  <IconComponent className="w-4 h-4" />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-slate-900">{alt.title}</h4>
                    <span className="text-[10px] font-semibold text-slate-400">{alt.time}</span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">{alt.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Info */}
      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span>3 unread alerts requiring action</span>
        <button onClick={onViewAll} className="font-bold text-slate-700 hover:text-blue-600">
          Manage Alerts Console →
        </button>
      </div>
    </div>
  );
}
