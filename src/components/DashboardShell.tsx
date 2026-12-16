import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CloudSun,
  Cpu,
  Droplets,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Power,
  Settings,
  Sparkles,
  Tractor,
  User,
  X,
} from 'lucide-react';
import { operatingModeLabel, t } from '../data/translations';
import { DashboardPage, LanguageCode, OperatingMode } from '../types';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';

interface DashboardShellProps {
  activePage: DashboardPage;
  onNavigate: (page: DashboardPage) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  farmerName: string;
  isDemoSandbox: boolean;
  operatingMode: OperatingMode;
  unreadNotifications: number;
  onSignOut: () => Promise<void>;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  activePage,
  onNavigate,
  language,
  onChangeLanguage,
  farmerName,
  isDemoSandbox,
  operatingMode,
  unreadNotifications,
  onSignOut,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: Array<{
    id: DashboardPage;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: t(language, 'nav_dashboard'), icon: LayoutDashboard },
    { id: 'farm', label: t(language, 'nav_farm'), icon: Tractor },
    { id: 'soil', label: t(language, 'nav_soil'), icon: Droplets },
    { id: 'advisor', label: t(language, 'nav_advisor'), icon: Sparkles },
    { id: 'weather', label: t(language, 'nav_weather'), icon: CloudSun },
    { id: 'irrigation', label: t(language, 'nav_irrigation'), icon: Power },
    { id: 'devices', label: t(language, 'nav_devices'), icon: Cpu },
    { id: 'analytics', label: t(language, 'nav_analytics'), icon: BarChart3 },
    { id: 'notifications', label: t(language, 'nav_notifications'), icon: Bell },
    { id: 'assistant', label: t(language, 'nav_assistant'), icon: MessageSquare },
    { id: 'profile', label: t(language, 'nav_profile'), icon: User },
    { id: 'settings', label: t(language, 'nav_settings'), icon: Settings },
  ];

  const handleSelect = (page: DashboardPage) => {
    onNavigate(page);
    setDrawerOpen(false);
  };

  const renderNavList = () => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = activePage === item.id;
        return (
          <button
            key={item.id}
            onClick={() => handleSelect(item.id)}
            className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              active
                ? 'bg-[#1E5631] text-white'
                : 'text-[#314438] hover:bg-[#EBF2EA] hover:text-[#142019]'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </span>
            {item.id === 'notifications' && unreadNotifications > 0 && (
              <span
                className={`text-xs font-mono font-semibold tabular-nums ${
                  active ? 'text-[#CBE7D0]' : 'text-[#1E5631]'
                }`}
              >
                {unreadNotifications}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F6F8F5] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-[#DCE5DA] z-30">
        <div className="h-16 px-5 flex items-center border-b border-[#DCE5DA]">
          <BrandLogo variant="dark" size="sm" />
        </div>

        {renderNavList()}

        <div className="p-4 border-t border-[#DCE5DA] space-y-2">
          <div className="px-2 text-xs text-[#5E7064]">
            <p className="font-semibold text-[#142019] truncate">{farmerName}</p>
            <p className="truncate">
              {isDemoSandbox ? t(language, 'demo_sandbox_short') : t(language, 'firebase_synced')} ·{' '}
              {operatingModeLabel(language, operatingMode)}
            </p>
          </div>
          <button
            onClick={() => void onSignOut()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#4A5B50] hover:bg-red-50 hover:text-red-800 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {isDemoSandbox ? t(language, 'exit_demo') : t(language, 'sign_out')}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col z-10 shadow-xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#DCE5DA]">
              <BrandLogo variant="dark" size="sm" />
              <button
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation drawer"
                className="p-2 rounded-lg text-[#4A5B50] hover:bg-[#F2F6F1] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavList()}
            <div className="p-4 border-t border-[#DCE5DA] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#4A5B50]">
                  {language === 'kn' ? 'ಭಾಷೆ' : 'Language'}
                </span>
                <LanguageSwitcher language={language} onChange={onChangeLanguage} compact />
              </div>
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  void onSignOut();
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium text-red-800 bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {isDemoSandbox ? t(language, 'exit_demo') : t(language, 'sign_out')}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Context Bar with Persistent Language Switcher */}
        <header className="sticky top-0 z-20 h-14 bg-[#F6F8F5]/95 backdrop-blur-sm border-b border-[#DCE5DA] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#143D22] hover:bg-[#E8F0E6] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs sm:text-sm font-medium text-[#5E7064] truncate">
              AgriSmart AI /{' '}
              <strong className="text-[#142019]">
                {navItems.find((n) => n.id === activePage)?.label}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs shrink-0">
            {isDemoSandbox && (
              <span className="hidden md:inline font-semibold text-amber-800 whitespace-nowrap">
                {t(language, 'demo_sandbox_label')}
              </span>
            )}
            <LanguageSwitcher language={language} onChange={onChangeLanguage} compact />
            <button
              onClick={() => onNavigate('notifications')}
              className="hidden sm:inline-flex items-center gap-1 text-[#314438] hover:text-[#143D22] font-medium whitespace-nowrap cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-[#1E5631]" />
              {t(language, 'alerts_count', { count: unreadNotifications })}
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};
