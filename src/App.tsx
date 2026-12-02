import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddSignalModal } from './components/AddSignalModal';
import { AppShell } from './components/AppShell';
import { AskLoopView } from './components/AskLoopView';
import { AuthSwitchModal } from './components/AuthSwitchModal';
import { DashboardView } from './components/DashboardView';
import { InboxView } from './components/InboxView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { SignalDetailDrawer } from './components/SignalDetailDrawer';
import { ThemeVerbatimsDrawer } from './components/ThemeVerbatimsDrawer';
import { TrendsView } from './components/TrendsView';
import { api, type SessionContext } from './lib/api';
import type {
  ChannelId,
  DashboardData,
  FeedbackSignal,
  IntegrationConnector,
  NavTab,
  Role,
  SentimentLabel,
  SignalStatus,
  ThemeCluster,
  TimeRange,
  User,
  VocReport,
  Workspace,
} from './types/loop';

const ALL_CHANNELS: ChannelId[] = ['zendesk', 'delighted', 'gong', 'appstore'];
const SESSION_STORAGE_KEY = 'loop_session_v1';

function loadInitialSession(): SessionContext {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SessionContext;
      if (parsed.userId && parsed.workspaceId) return parsed;
    }
  } catch {
    // fallback to default
  }
  return { userId: 'usr_elena', workspaceId: 'ws_acme' };
}

export default function App() {
  const [sessionCtx, setSessionCtx] = useState<SessionContext>(loadInitialSession);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [members, setMembers] = useState<User[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');

  // Dashboard state
  const [range, setRange] = useState<TimeRange>('30d');
  const [selectedChannels, setSelectedChannels] = useState<ChannelId[]>(ALL_CHANNELS);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  // Inbox state
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxChannel, setInboxChannel] = useState<'all' | ChannelId>('all');
  const [inboxSentiment, setInboxSentiment] = useState<'all' | SentimentLabel>('all');
  const [inboxThemeId, setInboxThemeId] = useState<string>('all');
  const [inboxStatus, setInboxStatus] = useState<'all' | SignalStatus>('all');
  const [inboxRange, setInboxRange] = useState<TimeRange>('90d');
  const [inboxPage, setInboxPage] = useState(1);
  const [inboxItems, setInboxItems] = useState<FeedbackSignal[]>([]);
  const [inboxTotal, setInboxTotal] = useState(0);
  const [inboxTotalPages, setInboxTotalPages] = useState(1);
  const [inboxLoading, setInboxLoading] = useState(false);

  // All workspace signals for dashboard feed & theme drawers
  const [workspaceSignals, setWorkspaceSignals] = useState<FeedbackSignal[]>([]);

  // Themes state
  const [themes, setThemes] = useState<ThemeCluster[]>([]);
  const [totalThemeMentions, setTotalThemeMentions] = useState(0);
  const [themeSort, setThemeSort] = useState<'severity' | 'volume' | 'velocity'>('severity');

  // Reports & Connectors
  const [reports, setReports] = useState<VocReport[]>([]);
  const [connectors, setConnectors] = useState<IntegrationConnector[]>([]);

  // Modals & Drawers
  const [selectedSignal, setSelectedSignal] = useState<FeedbackSignal | null>(null);
  const [selectedThemeDrawer, setSelectedThemeDrawer] = useState<ThemeCluster | null>(null);
  const [addSignalOpen, setAddSignalOpen] = useState(false);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);

  const showToast = useCallback((text: string, isError = false) => {
    setToast({ text, isError });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3400);
  }, []);

  const persistSession = (ctx: SessionContext) => {
    setSessionCtx(ctx);
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(ctx));
    } catch {
      // ignore storage errors
    }
  };

  const loadSessionAndCore = useCallback(
    async (ctx: SessionContext) => {
      try {
        const sess = await api.getSession(ctx);
        setCurrentUser(sess.user);
        setWorkspace(sess.workspace);
        setWorkspaces(sess.workspaces);
        setDemoUsers(sess.allDemoUsers);
        setMembers(sess.members);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load session', true);
      }
    },
    [showToast]
  );

  const loadDashboard = useCallback(
    async (ctx: SessionContext, r: TimeRange, ch: ChannelId[]) => {
      setDashboardLoading(true);
      try {
        const data = await api.getDashboard(ctx, r, ch);
        setDashboardData(data);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load dashboard', true);
      } finally {
        setDashboardLoading(false);
      }
    },
    [showToast]
  );

  const loadWorkspaceSignals = useCallback(async (ctx: SessionContext) => {
    try {
      const res = await api.getFeedback(ctx, { range: '90d', page: 1, limit: 50 });
      setWorkspaceSignals(res.items);
    } catch {
      // ignore background error
    }
  }, []);

  const loadInbox = useCallback(
    async (
      ctx: SessionContext,
      params: {
        search: string;
        channel: 'all' | ChannelId;
        sentiment: 'all' | SentimentLabel;
        themeId: string;
        status: 'all' | SignalStatus;
        range: TimeRange;
        page: number;
      }
    ) => {
      setInboxLoading(true);
      try {
        const res = await api.getFeedback(ctx, {
          search: params.search,
          channel: params.channel,
          sentiment: params.sentiment,
          themeId: params.themeId,
          status: params.status,
          range: params.range,
          page: params.page,
          limit: 10,
        });
        setInboxItems(res.items);
        setInboxTotal(res.total);
        setInboxTotalPages(res.totalPages);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load feedback inbox', true);
      } finally {
        setInboxLoading(false);
      }
    },
    [showToast]
  );

  const loadThemes = useCallback(
    async (ctx: SessionContext, sort: 'severity' | 'volume' | 'velocity') => {
      try {
        const res = await api.getThemes(ctx, sort);
        setThemes(res.themes);
        setTotalThemeMentions(res.totalMentions);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load themes', true);
      }
    },
    [showToast]
  );

  const loadReportsAndConnectors = useCallback(async (ctx: SessionContext) => {
    try {
      const [repRes, connRes] = await Promise.all([
        api.getReports(ctx),
        api.getConnectors(ctx),
      ]);
      setReports(repRes.reports);
      setConnectors(connRes.connectors);
    } catch {
      // handled gracefully
    }
  }, []);

  const refreshAllWorkspaceData = useCallback(
    async (ctx: SessionContext) => {
      await Promise.all([
        loadSessionAndCore(ctx),
        loadDashboard(ctx, range, selectedChannels),
        loadWorkspaceSignals(ctx),
        loadThemes(ctx, themeSort),
        loadReportsAndConnectors(ctx),
      ]);
    },
    [
      loadSessionAndCore,
      loadDashboard,
      loadWorkspaceSignals,
      loadThemes,
      loadReportsAndConnectors,
      range,
      selectedChannels,
      themeSort,
    ]
  );

  useEffect(() => {
    void refreshAllWorkspaceData(sessionCtx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionCtx]);

  useEffect(() => {
    void loadDashboard(sessionCtx, range, selectedChannels);
  }, [sessionCtx, range, selectedChannels, loadDashboard]);

  useEffect(() => {
    void loadThemes(sessionCtx, themeSort);
  }, [sessionCtx, themeSort, loadThemes]);

  useEffect(() => {
    void loadInbox(sessionCtx, {
      search: inboxSearch,
      channel: inboxChannel,
      sentiment: inboxSentiment,
      themeId: inboxThemeId,
      status: inboxStatus,
      range: inboxRange,
      page: inboxPage,
    });
  }, [
    sessionCtx,
    inboxSearch,
    inboxChannel,
    inboxSentiment,
    inboxThemeId,
    inboxStatus,
    inboxRange,
    inboxPage,
    loadInbox,
  ]);

  const handleToggleChannel = (ch: ChannelId) => {
    setSelectedChannels((prev) => {
      if (prev.includes(ch)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== ch);
      }
      return [...prev, ch];
    });
  };

  const resetInboxFilters = () => {
    setInboxPage(1);
    setInboxSearch('');
    setInboxChannel('all');
    setInboxSentiment('all');
    setInboxThemeId('all');
    setInboxStatus('all');
    setInboxRange('90d');
  };

  const handleSwitchAccount = async (userId: string) => {
    const res = await api.switchAccount(userId);
    setSelectedSignal(null);
    setSelectedThemeDrawer(null);
    resetInboxFilters();
    persistSession({ userId: res.user.id, workspaceId: res.workspace.id });
    showToast(`Switched to ${res.user.name} (${res.user.role}) · ${res.workspace.name}`);
  };

  const handleLoginWithPassword = async (email: string, password: string) => {
    const res = await api.loginWithPassword(email, password);
    setSelectedSignal(null);
    setSelectedThemeDrawer(null);
    resetInboxFilters();
    persistSession({ userId: res.user.id, workspaceId: res.workspace.id });
    showToast(`Signed in as ${res.user.name} (${res.user.role}) · ${res.workspace.name}`);
  };

  const handleCreateWorkspace = async (payload: {
    workspaceName: string;
    userName: string;
    email: string;
  }) => {
    const res = await api.createWorkspace(payload);
    setSelectedSignal(null);
    setSelectedThemeDrawer(null);
    resetInboxFilters();
    persistSession({ userId: res.user.id, workspaceId: res.workspace.id });
    showToast(`Created isolated workspace "${res.workspace.name}"`);
  };

  const handleStatusChange = async (signalId: string, status: SignalStatus) => {
    const res = await api.updateStatus(sessionCtx, signalId, status);
    const updated = res.signal;
    setInboxItems((prev) => prev.map((s) => (s.id === signalId ? updated : s)));
    setWorkspaceSignals((prev) => prev.map((s) => (s.id === signalId ? updated : s)));
    setSelectedSignal((curr) => (curr?.id === signalId ? updated : curr));
    showToast(`Signal ${updated.code} marked ${status}`);
  };

  const handleReclassify = async (signalId: string) => {
    const res = await api.reclassifySignal(sessionCtx, signalId);
    const updated = res.signal;
    setInboxItems((prev) => prev.map((s) => (s.id === signalId ? updated : s)));
    setWorkspaceSignals((prev) => prev.map((s) => (s.id === signalId ? updated : s)));
    setSelectedSignal((curr) => (curr?.id === signalId ? updated : curr));
    void loadDashboard(sessionCtx, range, selectedChannels);
    void loadThemes(sessionCtx, themeSort);
    showToast(`Re-classified ${updated.code} (${updated.confidence.toFixed(1)}% confidence)`);
  };

  const handleBatchTriage = async (themeId: string) => {
    const res = await api.batchTriage(sessionCtx, themeId, 'REVIEWED');
    await Promise.all([
      loadWorkspaceSignals(sessionCtx),
      loadInbox(sessionCtx, {
        search: inboxSearch,
        channel: inboxChannel,
        sentiment: inboxSentiment,
        themeId: inboxThemeId,
        status: inboxStatus,
        range: inboxRange,
        page: inboxPage,
      }),
    ]);
    showToast(`Batch triaged ${res.updated} signals to REVIEWED`);
  };

  const handleCreateSingle = async (payload: {
    content: string;
    channel: ChannelId;
    authorName: string;
    company: string;
    customerTier: 'Tier 1' | 'Tier 2' | 'Enterprise Priority' | 'Growth';
    runAi: boolean;
    manualSentiment: SentimentLabel;
    manualThemeId: string;
  }) => {
    const res = await api.createFeedback(sessionCtx, payload);
    await Promise.all([
      loadDashboard(sessionCtx, range, selectedChannels),
      loadWorkspaceSignals(sessionCtx),
      loadThemes(sessionCtx, themeSort),
      loadInbox(sessionCtx, {
        search: inboxSearch,
        channel: inboxChannel,
        sentiment: inboxSentiment,
        themeId: inboxThemeId,
        status: inboxStatus,
        range: inboxRange,
        page: 1,
      }),
    ]);
    if (!res.aiError) {
      showToast(`Ingested ${res.signal.code} into ${res.signal.themeName}`);
    }
    return { aiError: res.aiError };
  };

  const handleUploadCsv = async (csvText: string) => {
    const summary = await api.uploadCsv(sessionCtx, csvText);
    await Promise.all([
      loadDashboard(sessionCtx, range, selectedChannels),
      loadWorkspaceSignals(sessionCtx),
      loadThemes(sessionCtx, themeSort),
      loadInbox(sessionCtx, {
        search: inboxSearch,
        channel: inboxChannel,
        sentiment: inboxSentiment,
        themeId: inboxThemeId,
        status: inboxStatus,
        range: inboxRange,
        page: 1,
      }),
    ]);
    showToast(`CSV Import: ${summary.imported} signals added`);
    return summary;
  };

  const handleSyncChannel = async (channel: ChannelId = 'zendesk') => {
    try {
      const res = await api.syncChannel(sessionCtx, channel);
      await Promise.all([
        loadDashboard(sessionCtx, range, selectedChannels),
        loadWorkspaceSignals(sessionCtx),
        loadThemes(sessionCtx, themeSort),
        loadReportsAndConnectors(sessionCtx),
        loadInbox(sessionCtx, {
          search: inboxSearch,
          channel: inboxChannel,
          sentiment: inboxSentiment,
          themeId: inboxThemeId,
          status: inboxStatus,
          range: inboxRange,
          page: 1,
        }),
      ]);
      showToast(`Synced ${res.synced} new signals from ${channel}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Channel sync failed', true);
    }
  };

  const dashboardVerbatims = useMemo(() => {
    return workspaceSignals.filter((s) => selectedChannels.includes(s.channel));
  }, [workspaceSignals, selectedChannels]);

  if (!currentUser || !workspace) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-secondary text-[14px]">
        Loading LOOP workspace...
      </div>
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={currentUser}
        workspace={workspace}
        inboxCount={dashboardData?.totalSignals ?? inboxTotal}
        searchQuery={globalSearch}
        onSearchChange={(q) => {
          setGlobalSearch(q);
          if (activeTab === 'inbox') {
            setInboxSearch(q);
            setInboxPage(1);
          }
        }}
        onSearchSubmit={() => {
          setInboxSearch(globalSearch);
          setInboxPage(1);
          setActiveTab('inbox');
        }}
        onOpenAddSignal={() => setAddSignalOpen(true)}
        onOpenWorkspaceModal={() => setWorkspaceModalOpen(true)}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            data={dashboardData}
            loading={dashboardLoading}
            range={range}
            onRangeChange={(r) => {
              setRange(r);
              showToast(`Timeframe recalibrated to last ${r.toUpperCase()}`);
            }}
            selectedChannels={selectedChannels}
            onToggleChannel={handleToggleChannel}
            onResetChannels={() => setSelectedChannels(ALL_CHANNELS)}
            verbatims={dashboardVerbatims}
            onInspectSpike={(themeId) => {
              const found = themes.find((t) => t.id === themeId);
              if (found) {
                setSelectedThemeDrawer(found);
              } else {
                setInboxThemeId(themeId);
                setActiveTab('inbox');
              }
            }}
            onViewAllThemes={() => setActiveTab('trends')}
            onOpenThemeDrawer={(theme) => setSelectedThemeDrawer(theme)}
            onOpenSignalDrawer={(sig) => setSelectedSignal(sig)}
            onFilterBySentiment={(sent) => {
              setInboxSentiment(sent);
              setInboxPage(1);
              setActiveTab('inbox');
              showToast(`Filtered Inbox to ${sent} sentiment`);
            }}
            onRefreshSync={() => void handleSyncChannel('zendesk')}
          />
        )}

        {activeTab === 'inbox' && (
          <InboxView
            signals={inboxItems}
            total={inboxTotal}
            page={inboxPage}
            totalPages={inboxTotalPages}
            loading={inboxLoading}
            search={inboxSearch}
            onSearchChange={(v) => {
              setInboxSearch(v);
              setInboxPage(1);
            }}
            channel={inboxChannel}
            onChannelChange={(c) => {
              setInboxChannel(c);
              setInboxPage(1);
            }}
            sentiment={inboxSentiment}
            onSentimentChange={(s) => {
              setInboxSentiment(s);
              setInboxPage(1);
            }}
            themeId={inboxThemeId}
            onThemeChange={(id) => {
              setInboxThemeId(id);
              setInboxPage(1);
            }}
            status={inboxStatus}
            onStatusChange={(st) => {
              setInboxStatus(st);
              setInboxPage(1);
            }}
            range={inboxRange}
            onRangeChange={(r) => {
              setInboxRange(r);
              setInboxPage(1);
            }}
            themes={themes}
            userRole={currentUser.role}
            onPageChange={setInboxPage}
            onOpenAddSignal={() => setAddSignalOpen(true)}
            onSyncChannel={() => void handleSyncChannel('zendesk')}
            onSelectSignal={(sig) => setSelectedSignal(sig)}
            onInlineStatusUpdate={handleStatusChange}
            onResetFilters={resetInboxFilters}
            onApplySavedSegment={(seg) => {
              setInboxChannel(seg.channel ?? 'all');
              setInboxSentiment(seg.sentiment ?? 'all');
              setInboxThemeId(seg.themeId ?? 'all');
              setInboxStatus(seg.status ?? 'all');
              setInboxRange(seg.range ?? '90d');
              setInboxPage(1);
              showToast(`Applied saved view: ${seg.label}`);
            }}
          />
        )}

        {activeTab === 'trends' && (
          <TrendsView
            themes={themes}
            totalMentions={totalThemeMentions}
            sort={themeSort}
            onSortChange={setThemeSort}
            onInspectTheme={(theme) => setSelectedThemeDrawer(theme)}
          />
        )}

        {activeTab === 'ask' && (
          <AskLoopView
            signals={workspaceSignals}
            onAsk={(question) => api.askLoop(sessionCtx, question)}
            onSelectCitationSignal={(signalId) => {
              const found =
                workspaceSignals.find((s) => s.id === signalId) ||
                inboxItems.find((s) => s.id === signalId);
              if (found) setSelectedSignal(found);
            }}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            reports={reports}
            userRole={currentUser.role}
            onGenerateReport={async (period) => {
              const res = await api.generateReport(sessionCtx, period);
              setReports((prev) => [res.report, ...prev]);
              showToast('Voice-of-Customer report generated');
              return res.report;
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            workspace={workspace}
            currentUser={currentUser}
            members={members}
            connectors={connectors}
            onToggleConnector={async (id, enabled) => {
              const res = await api.toggleConnector(sessionCtx, id, enabled);
              setConnectors((prev) => prev.map((c) => (c.id === id ? res.connector : c)));
              showToast(`${res.connector.name} ${enabled ? 'enabled' : 'paused'}`);
            }}
            onSyncConnector={handleSyncChannel}
            onUpdateThreshold={async (alertThresholdPct) => {
              const res = await api.updateWorkspace(sessionCtx, { alertThresholdPct });
              setWorkspace(res.workspace);
              showToast(`Spike alert threshold saved (+${alertThresholdPct}% WoW)`);
            }}
            onUpdateMemberRole={async (memberId, role: Role) => {
              const res = await api.updateMemberRole(sessionCtx, memberId, role);
              setMembers((prev) => prev.map((m) => (m.id === memberId ? res.member : m)));
              setDemoUsers((prev) => prev.map((m) => (m.id === memberId ? res.member : m)));
              if (memberId === currentUser.id) setCurrentUser(res.member);
              showToast(`Updated ${res.member.name} role to ${role}`);
            }}
            onInviteMember={async (payload) => {
              const res = await api.inviteMember(sessionCtx, payload);
              setMembers((prev) => [...prev, res.member]);
              setDemoUsers((prev) => [...prev, res.member]);
              showToast(`Invited ${res.member.name} (${res.member.role}) to ${workspace.name}`);
            }}
            onOpenWorkspaceModal={() => setWorkspaceModalOpen(true)}
          />
        )}
      </AppShell>

      {/* Slide-Over Drawers & Modals */}
      <SignalDetailDrawer
        signal={selectedSignal}
        userRole={currentUser.role}
        onClose={() => setSelectedSignal(null)}
        onStatusChange={handleStatusChange}
        onReclassify={handleReclassify}
      />

      <ThemeVerbatimsDrawer
        theme={selectedThemeDrawer}
        signals={workspaceSignals}
        userRole={currentUser.role}
        onClose={() => setSelectedThemeDrawer(null)}
        onSelectSignal={(sig) => setSelectedSignal(sig)}
        onBatchTriage={handleBatchTriage}
      />

      <AddSignalModal
        isOpen={addSignalOpen}
        themes={themes}
        onClose={() => setAddSignalOpen(false)}
        onCreateSingle={handleCreateSingle}
        onUploadCsv={handleUploadCsv}
      />

      <AuthSwitchModal
        isOpen={workspaceModalOpen}
        currentUser={currentUser}
        workspaces={workspaces}
        demoUsers={demoUsers}
        onClose={() => setWorkspaceModalOpen(false)}
        onSwitchAccount={handleSwitchAccount}
        onLoginWithPassword={handleLoginWithPassword}
        onCreateWorkspace={handleCreateWorkspace}
      />

      {/* Interactive Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed top-16 lg:top-16 right-4 z-50 flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-xl max-w-md ${
            toast.isError
              ? 'bg-error text-on-error'
              : 'bg-inverse-surface text-inverse-on-surface'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`material-symbols-filled text-[20px] shrink-0 ${
                toast.isError ? 'text-on-error' : 'text-tertiary-fixed'
              }`}
            >
              {toast.isError ? 'error' : 'check_circle'}
            </span>
            <span className="text-[13px] truncate">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="opacity-75 hover:opacity-100 p-0.5"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}
    </>
  );
}
