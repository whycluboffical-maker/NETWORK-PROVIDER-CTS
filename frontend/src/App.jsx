import React, { useEffect, useRef, useState } from 'react';
import Sidebar from './components/common/Sidebar';
import Header from './components/common/Header';
import LoginView from './components/views/LoginView';
import DashboardView from './components/views/DashboardView';
import ProvidersView from './components/views/ProvidersView';
import CoverageMapView from './components/views/CoverageMapView';
import OptimizationView from './components/views/OptimizationView';
import ChatbotView from './components/views/ChatbotView';
import HistoryView from './components/views/HistoryView';
import ReportsView from './components/views/ReportsView';
import AlertsView from './components/views/AlertsView';
import SettingsView from './components/views/SettingsView';
import { me as fetchMe } from './api/authApi';

const TOKEN_STORAGE_KEY = 'provider-network-auth-token';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [selectedCoverageGap, setSelectedCoverageGap] = useState(null);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const mainRef = useRef(null);
  const lastScrollTop = useRef(0);

  const handleMainScroll = (e) => {
    const scrollTop = e.currentTarget.scrollTop;
    const scrolledDown = scrollTop > lastScrollTop.current;
    setHeaderVisible(!(scrolledDown && scrollTop > 48));
    lastScrollTop.current = scrollTop;
  };

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
    lastScrollTop.current = 0;
    setHeaderVisible(true);
  }, [activeTab]);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) {
        setAuthChecked(true);
        return;
      }
      try {
        const data = await fetchMe(token);
        if (!cancelled) {
          const normalizedUser = {
            ...data.user,
            firstName: data.user.name?.trim().split(/\s+/)[0] || '',
            lastName: data.user.name?.trim().split(/\s+/).slice(1).join(' ') || '',
          };
          setCurrentUser(normalizedUser);
        }
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    }

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogin = (user, token) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    const normalizedUser = {
      ...user,
      firstName: user.name?.trim().split(/\s+/)[0] || '',
      lastName: user.name?.trim().split(/\s+/).slice(1).join(' ') || '',
    };
    setCurrentUser(normalizedUser);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    // Add smooth delay for logout animation
    setTimeout(() => {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setCurrentUser(null);
      setGlobalSearchTerm('');
      setSelectedCoverageGap(null);
      setActiveTab('dashboard');
    }, 150);
  };

  const handleGlobalSearch = (term) => {
    setGlobalSearchTerm(term);
    if (term.trim() && activeTab !== 'providers') {
      setActiveTab('providers');
    }
  };

  if (!authChecked) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <p className="text-slate-400 text-sm font-medium">Loading...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginView onLogin={handleLogin} />;
  }

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView
            setActiveTab={setActiveTab}
            onSelectCoverageGap={(gap) => setSelectedCoverageGap(gap)}
          />
        );
      case 'providers':
        return <ProvidersView initialSearch={globalSearchTerm} />;
      case 'coverage-map':
        return <CoverageMapView />;
      case 'optimization':
        return <OptimizationView />;
      case 'chatbot':
        return <ChatbotView currentUser={currentUser} />;
      case 'history':
        return <HistoryView />;
      case 'reports':
        return <ReportsView />;
      case 'alerts':
        return <AlertsView />;
      case 'settings':
        return <SettingsView currentUser={currentUser} />;
      default:
        return (
          <DashboardView
            setActiveTab={setActiveTab}
            onSelectCoverageGap={(gap) => setSelectedCoverageGap(gap)}
          />
        );
    }
  };

  return (
    <div
      className="h-screen bg-slate-50 grid overflow-hidden print:h-auto print:block print:overflow-visible"
      style={{
        gridTemplateColumns: sidebarExpanded
          ? '256px minmax(0, 1fr)'
          : '80px minmax(0, 1fr)',
        transition: 'grid-template-columns 300ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      <div className="print:hidden">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isExpanded={sidebarExpanded}
          onExpandedChange={setSidebarExpanded}
        />
      </div>

      <div className="h-screen min-w-0 flex flex-col overflow-hidden print:h-auto print:block print:overflow-visible">
        <div
          className={`shrink-0 grid transition-[grid-template-rows] duration-300 ease-in-out print:hidden ${
            headerVisible ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
          }`}
        >
          <div
            className={`overflow-hidden min-h-0 transition-opacity duration-300 ease-in-out ${
              headerVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <Header
              activeTabName={activeTab}
              setActiveTab={setActiveTab}
              onGlobalSearch={handleGlobalSearch}
              currentUser={currentUser}
              onLogout={handleLogout}
            />
          </div>
        </div>

        <main
          ref={mainRef}
          onScroll={handleMainScroll}
          className="flex-1 min-w-0 w-full overflow-y-auto bg-slate-50 print:overflow-visible print:h-auto"
        >
          <div
            key={activeTab}
            className="animate-fadeIn w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6"
          >
            {renderActiveView()}
          </div>
        </main>
      </div>
    </div>
  );
}
