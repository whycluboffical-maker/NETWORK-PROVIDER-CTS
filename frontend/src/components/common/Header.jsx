import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Bell,
  MessageSquare,
  ChevronDown,
  LogOut,
  Settings,
  UserRound,
} from 'lucide-react';

function getIndiaGreeting() {
  const hourText = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  }).format(new Date());

  const hour = Number(hourText);
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17) return 'Good Evening';
  return 'Good Morning';
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';
}

export default function Header({
  setActiveTab,
  onGlobalSearch,
  currentUser,
  onLogout,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const greeting = useMemo(() => getIndiaGreeting(), []);
  const userName = currentUser?.name || 'User';
  const initials = getInitials(userName);
const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    onGlobalSearch?.(e.target.value);
  };

  const openProfile = () => {
    if (!profileOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setMenuPosition({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
    }
    setProfileOpen((value) => !value);
  };

  useEffect(() => {
    if (!profileOpen) return;

    const handleOutsideClick = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      setProfileOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [profileOpen]);

  return (
    <header className="w-full bg-white px-6 lg:px-7 py-4 sticky top-0 z-20 flex items-center justify-between border-b border-slate-100">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          {greeting}, {userName}!
        </h2>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Here's your network performance overview.
        </p>
      </div>

      <div className="flex items-center gap-5">
        <div className="relative w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            placeholder="Search providers, locations, specialties..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 border-r border-slate-200 pr-5">
          <button
            onClick={() => setActiveTab('alerts')}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            title="View Alerts"
          >
            <span className="relative inline-flex">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
            </span>
          </button>

          <button
            onClick={() => setActiveTab('chatbot')}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            title="Open Provider Network Assistant"
          >
            <MessageSquare className="w-5 h-5 text-blue-600" />
          </button>
        </div>

        <div className="relative" ref={triggerRef}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openProfile}
              className="flex items-center gap-3 cursor-pointer group"
              aria-expanded={profileOpen}
              title="Open profile"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-xs">
                {initials}
              </div>

              <div className="hidden md:block text-left">
                <div className="text-sm font-semibold text-slate-800 group-hover:text-blue-600 leading-tight">
                  {userName}
                </div>
                <div className="text-[11px] text-slate-500 font-medium">
                  Network Operations Director
                </div>
              </div>

              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Small settings icon — details/settings appear only after touching it */}
            <button
              type="button"
              onClick={() => { setProfileOpen(false); setActiveTab('settings'); }}
              className="w-8 h-8 rounded-lg border border-transparent flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              title="Personal details & account settings"
              aria-label="Personal details and account settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {profileOpen && menuPosition && createPortal(
            <div
              ref={menuRef}
              style={{ position: 'fixed', top: menuPosition.top, right: menuPosition.right }}
              className="w-[330px] bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/10 p-2 z-[1000] animate-fadeIn"
            >
              <div className="px-3 py-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
                    <UserRound className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">{userName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {currentUser?.employeeId ? `ID: ${currentUser.employeeId}` : 'Employee ID not available'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setActiveTab('settings');
                    }}
                    className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 flex items-center justify-center"
                    title="Open personal details"
                  >
                    <UserRound className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout?.();
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4" />
                Log out
              </button>
            </div>,
            document.body
          )}
        </div>
      </div>
    </header>
  );
}
