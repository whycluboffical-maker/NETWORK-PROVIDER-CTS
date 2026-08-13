import React, { useState, useEffect } from 'react';
import { Bell, AlertOctagon, TrendingDown, RefreshCw, CheckCircle2, Filter, Search, Check } from 'lucide-react';
import { getAlerts, resolveAlert } from '../../api/alertsApi';

export default function AlertsView() {
  const [alerts, setAlerts] = useState([]);
  const [filterType, setFilterType] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAlerts() {
      try {
        setLoading(true);
        const data = await getAlerts();
        setAlerts(data.alerts || []);
      } catch (error) {
        console.error('Failed to load alerts:', error);
      } finally {
        setLoading(false);
      }
    }
    loadAlerts();
  }, []);

  const handleResolve = async (id) => {
    try {
      await resolveAlert(id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch (error) {
      console.error('Failed to resolve alert:', error);
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    if (filterType === 'All') return true;
    if (filterType === 'High Priority') return a.severity === 'HIGH';
    if (filterType === 'Warnings') return a.severity === 'MEDIUM';
    return a.type === filterType;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Network Alerts & System Updates
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            System notifications, regulatory threshold triggers, and dataset refresh alerts.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs text-xs font-bold">
          <button
            onClick={() => setFilterType('All')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              filterType === 'All' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Alerts ({alerts.length})
          </button>
          <button
            onClick={() => setFilterType('High Priority')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              filterType === 'High Priority' ? 'bg-red-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            High Priority
          </button>
          <button
            onClick={() => setFilterType('Warnings')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              filterType === 'Warnings' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Warnings
          </button>
        </div>
      </div>

      {/* Alerts Feed */}
      {loading ? (
        <div className="text-center py-8 text-slate-500">Loading alerts...</div>
      ) : (
      <div className="space-y-3">
        {filteredAlerts.map((alt) => {
          const color = alt.type === 'SUCCESS' ? 'emerald' : alt.severity === 'HIGH' ? 'red' : alt.severity === 'MEDIUM' ? 'amber' : 'blue';

          return (
          <div
            key={alt.id}
            className={`p-5 rounded-2xl border transition-all card-shadow flex items-start justify-between gap-4 bg-white border-l-4 border-slate-200 ${
              color === 'red'
                ? 'border-l-red-500'
                : color === 'amber'
                ? 'border-l-amber-500'
                : color === 'emerald'
                ? 'border-l-emerald-500'
                : 'border-l-blue-500'
            }`}
          >
            <div className="flex items-start gap-4">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  color === 'red'
                    ? 'bg-red-100 text-red-600'
                    : color === 'amber'
                    ? 'bg-amber-100 text-amber-600'
                    : color === 'emerald'
                    ? 'bg-emerald-100 text-emerald-600'
                    : 'bg-blue-100 text-blue-600'
                }`}
              >
                {alt.type === 'SUCCESS' ? <CheckCircle2 className="w-5 h-5" /> : <AlertOctagon className="w-5 h-5" />}
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-sm font-extrabold text-slate-900">{alt.title}</h3>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      alt.severity === 'HIGH'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : alt.severity === 'MEDIUM'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-slate-50 text-slate-500 border-slate-200'
                    }`}
                  >
                    {alt.severity}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">{new Date(alt.timestamp).toLocaleDateString()}</span>
                </div>
                <p className="text-xs text-slate-600 font-medium mt-1">{alt.description}</p>
                <p className="text-xs text-slate-500 mt-2">{alt.message}</p>
                <div className="flex items-center gap-4 mt-3 text-[11px]">
                  {alt.affectedArea && (
                    <span className="text-slate-500">
                      <span className="font-bold text-slate-700">Affected:</span> {alt.affectedArea}
                    </span>
                  )}
                  {alt.impact && (
                    <span className="text-slate-500">
                      <span className="font-bold text-slate-700">Impact:</span> {alt.impact}
                    </span>
                  )}
                </div>
                {alt.action && (
                  <div className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5 mt-2 inline-block">
                    <span className="font-bold">Recommended:</span> {alt.action}
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => handleResolve(alt.id)}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors shrink-0"
            >
              <Check className="w-3.5 h-3.5" /> Resolve
            </button>
          </div>
          );
        })}

        {filteredAlerts.length === 0 && (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400 font-medium text-xs">
            No active alerts in this category.
          </div>
        )}
      </div>
      )}
    </div>
  );
}
