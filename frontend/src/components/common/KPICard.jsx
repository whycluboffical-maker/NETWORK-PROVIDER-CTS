import React from 'react';
import { Compass, Award, DollarSign, AlertTriangle, Users, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import StatusBadge from './StatusBadge';

const iconMap = {
  Compass,
  Award,
  DollarSign,
  AlertTriangle,
  Users,
};

export default function KPICard({ title, value, subtext, status, statusType, change, changeType, icon }) {
  const IconComponent = iconMap[icon] || Compass;
  const trendsUp = change && /^[+↑]/.test(change);
  const trendsDown = change && /^[-↓]/.test(change);

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow card-shadow-hover flex flex-col justify-between">
      <div>
        {/* Top row: Title and Icon */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
            {title}
          </span>
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <IconComponent className="w-5 h-5 stroke-[2.2]" />
          </div>
        </div>

        {/* Value Display */}
        <div className="flex items-baseline gap-2">
          <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">{value}</h3>
          {change && (
            <span
              className={`text-xs font-semibold flex items-center gap-0.5 ${
                changeType === 'positive'
                  ? 'text-emerald-600'
                  : changeType === 'negative'
                  ? 'text-red-600'
                  : 'text-slate-500'
              }`}
            >
              {trendsUp ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : trendsDown ? (
                <ArrowDownRight className="w-3.5 h-3.5" />
              ) : null}
              {change}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Row: Subtext / Target & Status Badge */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{subtext}</span>
        {status && <StatusBadge status={status} type={statusType} />}
      </div>
    </div>
  );
}
