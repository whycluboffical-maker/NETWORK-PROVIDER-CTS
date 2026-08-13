import React from 'react';
import { TrendingDown, TrendingUp, ShieldCheck, ArrowUpRight } from 'lucide-react';

export default function ProjectedImpact() {
  const metrics = [
    {
      label: 'Provider Count',
      value: '−113',
      detail: '11.3% network reduction',
      icon: TrendingDown,
      accent: 'blue',
    },
    {
      label: 'Annual Cost Savings',
      value: '10.8%',
      detail: '$10.8M annualized savings',
      icon: TrendingDown,
      accent: 'emerald',
    },
    {
      label: 'Access Compliance',
      value: '96.2%',
      detail: '1.4% above target',
      icon: TrendingUp,
      accent: 'blue',
    },
    {
      label: 'Quality Rating',
      value: '4.0 / 5',
      detail: '0.2 point improvement',
      icon: TrendingUp,
      accent: 'emerald',
    },
  ];

  return (
    <section className="rounded-2xl overflow-hidden border border-slate-200 bg-white card-shadow">
      <div className="bg-gradient-to-r from-blue-50 via-white to-emerald-50 px-6 lg:px-7 py-5 border-b border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-extrabold text-slate-900">
                  Projected Impact
                </h3>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 bg-blue-100 px-2 py-1 rounded-full">
                  Optimization Result
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Expected network impact after applying the recommended provider changes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-auto">
            <span className="text-xs font-semibold text-slate-500">
              Model confidence
            </span>
            <span className="text-sm font-extrabold text-emerald-700 bg-white border border-emerald-200 px-3 py-1.5 rounded-lg">
              98.4%
            </span>
          </div>
        </div>
      </div>

      <div className="p-5 lg:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {metrics.map(({ label, value, detail, icon: Icon, accent }) => (
            <div
              key={label}
              className="group min-h-[145px] rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between hover:bg-white hover:border-blue-200 hover:shadow-sm transition-all duration-200"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  {label}
                </span>
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  accent === 'emerald'
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-blue-50 text-blue-600'
                }`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>

              <div>
                <div className={`text-3xl font-extrabold tracking-tight ${
                  accent === 'emerald' ? 'text-emerald-700' : 'text-blue-700'
                }`}>
                  {value}
                </div>
                <div className="flex items-center justify-between gap-2 mt-1.5">
                  <span className="text-sm text-slate-600">{detail}</span>
                  <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 transition-colors" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
