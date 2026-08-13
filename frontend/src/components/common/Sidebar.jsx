import React, { useRef, useState, useEffect } from 'react';
import {
  Activity,
  Layers,
  LayoutDashboard,
  Users,
  Map,
  SlidersHorizontal,
  Bot,
  History as HistoryIcon,
  FileText,
  Bell,
} from 'lucide-react';
import { planInfo } from '../../data/mockData';
import { getAlerts } from '../../api/alertsApi';

const baseNavItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'providers', label: 'Providers', icon: Users },
  { id: 'coverage-map', label: 'Coverage Map', icon: Map },
  { id: 'optimization', label: 'Optimization', icon: SlidersHorizontal },
  { id: 'chatbot', label: 'Chatbot', icon: Bot },
  { id: 'history', label: 'History', icon: HistoryIcon },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'alerts', label: 'Alerts', icon: Bell },
];

export default function Sidebar({
  activeTab,
  setActiveTab,
  isExpanded,
  onExpandedChange,
}) {
  const openTimer = useRef(null);
  const closeTimer = useRef(null);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadAlertCount() {
      try {
        const data = await getAlerts();
        if (!cancelled) setAlertCount(data.total || 0);
      } catch (error) {
        // keep badge hidden if alerts can't be fetched
      }
    }
    loadAlertCount();
    return () => {
      cancelled = true;
    };
  }, []);

  const navItems = baseNavItems.map((item) =>
    item.id === 'alerts' ? { ...item, badge: alertCount || undefined } : item
  );

  const openMenu = () => {
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(openTimer.current);
    openTimer.current = window.setTimeout(() => onExpandedChange?.(true), 70);
  };

  const closeMenu = () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => onExpandedChange?.(false), 180);
  };

  return (
    <aside
      onPointerEnter={openMenu}
      onPointerLeave={closeMenu}
      aria-label="Main navigation"
      className="h-screen min-h-screen w-full overflow-hidden bg-white border-r border-slate-200 flex flex-col"
    >
      <div className="flex-1 min-h-0 overflow-hidden">
        <div
          className={`${
            isExpanded ? 'px-5' : 'px-2'
          } py-5 border-b border-slate-100 flex items-center gap-3 min-h-[81px]`}
        >
          <div className="w-10 h-10 min-w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <Activity className="w-6 h-6 stroke-[2.5]" />
          </div>

          <div
            className={`min-w-0 overflow-hidden transition-[opacity,transform] duration-200 ${
              isExpanded
                ? 'opacity-100 translate-x-0'
                : 'opacity-0 -translate-x-2 pointer-events-none'
            }`}
          >
            <h1 className="font-extrabold text-slate-900 text-lg leading-tight tracking-tight whitespace-nowrap">
              Provider <span className="text-blue-600">Network</span>
            </h1>
            <p className="text-[11px] font-medium text-slate-500 tracking-wide uppercase whitespace-nowrap">
              Provider Network Optimizer
            </p>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                title={!isExpanded ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-lg text-sm font-medium py-2.5 transition-colors duration-150 ${
                  isExpanded ? 'px-3.5' : 'justify-center px-2'
                } ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />

                <span
                  className={`flex-1 text-left whitespace-nowrap overflow-hidden transition-[max-width,opacity,transform] duration-200 ${
                    isExpanded
                      ? 'max-w-[180px] opacity-100 translate-x-0'
                      : 'max-w-0 opacity-0 -translate-x-2'
                  }`}
                >
                  {item.label}
                </span>

                {item.badge && isExpanded && (
                  <span
                    className={`overflow-hidden shrink-0 transition-[max-width,opacity,margin] duration-200 max-w-10 opacity-100 ml-2 px-2 py-0.5 text-xs font-bold rounded-full ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div
        className={`mx-3 mb-4 p-3 bg-gradient-to-b from-slate-50 to-blue-50/50 rounded-xl border border-slate-200/80 overflow-hidden transition-[opacity,transform] duration-200 ${
          isExpanded
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2 mb-2">
          <Layers className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
            Network Plan
          </span>
        </div>
        <div className="font-bold text-slate-800 text-sm whitespace-nowrap">
          {planInfo.name}
        </div>
        <div className="mt-2 space-y-1 text-xs text-slate-600">
          <div className="flex justify-between items-center gap-2">
            <span className="text-slate-500 whitespace-nowrap">Members Covered:</span>
            <span className="font-semibold text-slate-700">{planInfo.membersCovered}</span>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span className="text-slate-500 whitespace-nowrap">Last Data Update:</span>
            <span className="font-semibold text-slate-700">{planInfo.lastDataUpdate}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
