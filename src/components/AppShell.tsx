import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { NavTab, User, Workspace } from '../types/loop';
import { Avatar } from './Avatar';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  user: User;
  workspace: Workspace;
  inboxCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  onOpenAddSignal: () => void;
  onOpenWorkspaceModal: () => void;
  children: ReactNode;
}

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'Analytics Dashboard',
  inbox: 'Feedback Inbox',
  trends: 'Theme Trends',
  ask: 'Ask LOOP',
  reports: 'VoC Reports',
  settings: 'Settings',
};

export function AppShell({
  activeTab,
  onSelectTab,
  user,
  workspace,
  inboxCount,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenAddSignal,
  onOpenWorkspaceModal,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navItems: Array<{ id: NavTab; label: string; icon: string; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: 'grid_view' },
    { id: 'inbox', label: 'Feedback Inbox', icon: 'inbox', badge: inboxCount },
    { id: 'trends', label: 'Theme Trends', icon: 'insights' },
    { id: 'ask', label: 'Ask LOOP', icon: 'forum' },
    { id: 'reports', label: 'VoC Reports', icon: 'summarize' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const workspaceInitial = workspace.name.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Desktop Fixed Sidebar (256px) */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-64 bg-surface-container-lowest border-r border-outline-variant/30 z-40 flex-col justify-between select-none">
        <div className="flex flex-col">
          {/* Brand Row */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-outline-variant/20">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-primary-container flex items-center justify-center text-on-primary shadow-xs">
                <span className="material-symbols-outlined text-[18px]">all_inclusive</span>
              </div>
              <span className="font-display text-[18px] font-bold tracking-tight text-on-surface">
                LOOP
              </span>
            </div>
          </div>

          {/* Workspace Switcher */}
          <div className="px-3 py-3">
            <button
              type="button"
              onClick={onOpenWorkspaceModal}
              className="w-full flex items-center justify-between px-3 py-2 bg-surface-container-low hover:bg-surface-container border border-outline-variant/30 rounded text-left transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded bg-primary/10 text-primary flex items-center justify-center font-metric text-[11px] font-bold shrink-0">
                  {workspaceInitial}
                </div>
                <span className="text-[12px] text-on-surface font-medium truncate">
                  {workspace.name}
                </span>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                unfold_more
              </span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="px-3 space-y-1 flex flex-col" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center justify-between px-3 py-2.5 rounded transition-colors text-left whitespace-nowrap ${
                    active
                      ? 'bg-primary-container text-on-primary font-medium shadow-xs'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                    <span className="text-[14px]">{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full font-metric text-[10px] font-semibold tabular-nums ${
                        active
                          ? 'bg-on-primary/20 text-on-primary'
                          : 'bg-secondary-container text-on-secondary-container'
                      }`}
                    >
                      {item.badge.toLocaleString()}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile Card */}
        <div className="flex flex-col border-t border-outline-variant/20 p-3">
          <button
            type="button"
            onClick={onOpenWorkspaceModal}
            className="w-full flex items-center justify-between p-2 rounded bg-surface-container-lowest hover:bg-surface-container-low transition-colors text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar
                src={user.avatarUrl}
                name={user.name}
                initials={user.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-[12px] text-on-surface font-medium truncate">{user.name}</p>
                <p className="font-metric text-[10px] text-on-surface-variant truncate uppercase">
                  {user.title} · {user.role}
                </p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant text-[18px] shrink-0">
              more_vert
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] pt-safe">
        <div className="h-16 px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Open Navigation Menu"
              onClick={() => setMobileMenuOpen(true)}
              className="w-11 h-11 flex items-center justify-center rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <span className="font-display text-[18px] text-primary tracking-tight font-bold">
              LOOP
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWorkspaceModal}
              className="flex items-center gap-1 bg-surface-container-low px-2.5 py-1.5 rounded-lg"
            >
              <span className="text-[13px] text-on-surface font-medium truncate max-w-[110px]">
                {workspace.name}
              </span>
              <span className="material-symbols-outlined text-[16px] text-secondary">
                expand_more
              </span>
            </button>
            <button type="button" onClick={onOpenWorkspaceModal} aria-label="Account profile">
              <Avatar
                src={user.avatarUrl}
                name={user.name}
                initials={user.name.slice(0, 2).toUpperCase()}
                size="sm"
              />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-xs flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 bg-surface-container-lowest h-full p-4 flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-outline-variant/20">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded bg-primary-container flex items-center justify-center text-on-primary">
                    <span className="material-symbols-outlined text-[18px]">all_inclusive</span>
                  </div>
                  <span className="font-display text-[18px] font-bold">LOOP</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left ${
                        active
                          ? 'bg-primary-container text-on-primary font-medium'
                          : 'text-on-surface-variant hover:bg-surface-container'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                        <span className="text-[14px]">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span className="font-metric text-[11px]">{item.badge}</span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenWorkspaceModal();
              }}
              className="p-3 rounded-xl bg-surface-container-low text-left"
            >
              <div className="text-[13px] font-semibold text-on-surface">{user.name}</div>
              <div className="font-metric text-[11px] text-secondary uppercase">
                {workspace.name} · {user.role}
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Desktop Top Header & Content Wrapper */}
      <div className="lg:pl-64 flex-1 flex flex-col">
        <header className="hidden lg:flex fixed top-0 left-64 right-0 h-14 bg-surface-container-lowest/90 backdrop-blur-md border-b border-outline-variant/30 z-30 px-6 items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-display text-[18px] font-semibold text-on-surface whitespace-nowrap">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit();
              }}
              className="relative flex items-center"
            >
              <span className="material-symbols-outlined absolute left-2.5 text-on-surface-variant text-[16px] pointer-events-none">
                search
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search signals..."
                className="w-64 h-9 pl-8 pr-12 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary-container focus:bg-surface-container-lowest transition-all"
              />
              <kbd className="absolute right-2 px-1.5 py-0.5 rounded font-metric text-[10px] bg-surface-container text-on-surface-variant border border-outline-variant/30">
                ⌘K
              </kbd>
            </form>
            <button
              type="button"
              onClick={onOpenAddSignal}
              className="h-9 px-3.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-[12px] font-medium flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Add Signal</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full pt-16 lg:pt-14 pb-20 lg:pb-12 bg-surface min-h-screen">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-surface/90 backdrop-blur-xl shadow-[0_-1px_8px_rgba(0,0,0,0.04)]"
        aria-label="Mobile navigation"
      >
        <div className="flex justify-around items-center h-16 px-1">
          {[
            { id: 'dashboard' as NavTab, label: 'Dashboard', icon: 'insights' },
            { id: 'inbox' as NavTab, label: 'Inbox', icon: 'all_inbox' },
            { id: 'trends' as NavTab, label: 'Trends', icon: 'trending_up' },
            { id: 'ask' as NavTab, label: 'Ask LOOP', icon: 'forum' },
          ].map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[64px] h-12 transition-colors ${
                  active ? 'text-primary font-semibold' : 'text-secondary hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
