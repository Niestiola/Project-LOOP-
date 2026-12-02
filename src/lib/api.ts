import type {
  AskLoopResponse,
  ChannelId,
  DashboardData,
  FeedbackSignal,
  IntegrationConnector,
  Role,
  SignalStatus,
  ThemeCluster,
  TimeRange,
  User,
  VocReport,
  Workspace,
} from '../types/loop';

const API_BASE = import.meta.env.VITE_API_URL || '';

export interface SessionContext {
  userId: string;
  workspaceId: string;
}

async function request<T>(
  url: string,
  ctx: SessionContext,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('x-user-id', ctx.userId);
  headers.set('x-workspace-id', ctx.workspaceId);

   const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface SessionPayload {
  user: User;
  workspace: Workspace;
  workspaces: Workspace[];
  allDemoUsers: User[];
  members: User[];
}

export interface FeedbackListPayload {
  items: FeedbackSignal[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const api = {
  getSession: (ctx: SessionContext) => request<SessionPayload>('/api/session', ctx),

  switchAccount: (userId: string) =>
    fetch('/api/auth/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    }).then(async (r) => {
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Failed to switch account');
      return data as { user: User; workspace: Workspace };
    }),

  loginWithPassword: (email: string, password: string) =>
    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).then(async (r) => {
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Login failed');
      return data as { user: User; workspace: Workspace };
    }),

  createWorkspace: (payload: { workspaceName: string; userName: string; email: string }) =>
    fetch('/api/workspaces', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(async (r) => {
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Failed to create workspace');
      return data as { workspace: Workspace; user: User };
    }),

  inviteMember: (
    ctx: SessionContext,
    payload: { name: string; email: string; title: string; role: Role }
  ) =>
    request<{ member: User }>('/api/members', ctx, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMemberRole: (ctx: SessionContext, memberId: string, role: Role) =>
    request<{ member: User }>(`/api/members/${memberId}/role`, ctx, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  getDashboard: (ctx: SessionContext, range: TimeRange, channels: ChannelId[]) => {
    const params = new URLSearchParams({
      range,
      channels: channels.join(','),
    });
    return request<DashboardData>(`/api/dashboard?${params.toString()}`, ctx);
  },

  getFeedback: (
    ctx: SessionContext,
    params: {
      search?: string;
      channel?: string;
      sentiment?: string;
      themeId?: string;
      status?: string;
      range?: TimeRange;
      page?: number;
      limit?: number;
    }
  ) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    return request<FeedbackListPayload>(`/api/feedback?${sp.toString()}`, ctx);
  },

  createFeedback: (
    ctx: SessionContext,
    payload: {
      content: string;
      channel: ChannelId;
      authorName: string;
      company: string;
      customerTier?: FeedbackSignal['customerTier'];
      runAi: boolean;
      manualSentiment?: 'POS' | 'NEU' | 'NEG';
      manualThemeId?: string;
    }
  ) =>
    request<{ signal: FeedbackSignal; aiError: string | null }>('/api/feedback', ctx, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadCsv: (ctx: SessionContext, csvText: string) =>
    request<{ imported: number; failed: number; errors: string[] }>('/api/feedback/csv', ctx, {
      method: 'POST',
      body: JSON.stringify({ csvText }),
    }),

  syncChannel: (ctx: SessionContext, channel: ChannelId) =>
    request<{ synced: number; items: FeedbackSignal[] }>('/api/feedback/sync', ctx, {
      method: 'POST',
      body: JSON.stringify({ channel }),
    }),

  updateStatus: (ctx: SessionContext, id: string, status: SignalStatus) =>
    request<{ signal: FeedbackSignal }>(`/api/feedback/${id}/status`, ctx, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  reclassifySignal: (ctx: SessionContext, id: string) =>
    request<{ signal: FeedbackSignal }>(`/api/feedback/${id}/reclassify`, ctx, {
      method: 'POST',
    }),

  batchTriage: (ctx: SessionContext, themeId: string, status: SignalStatus) =>
    request<{ updated: number; status: SignalStatus }>('/api/feedback/batch-triage', ctx, {
      method: 'POST',
      body: JSON.stringify({ themeId, status }),
    }),

  getThemes: (ctx: SessionContext, sort: 'severity' | 'volume' | 'velocity') =>
    request<{ themes: ThemeCluster[]; totalMentions: number; clusterCount: number }>(
      `/api/themes?sort=${sort}`,
      ctx
    ),

  askLoop: (ctx: SessionContext, question: string) =>
    request<AskLoopResponse>('/api/ask', ctx, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  getReports: (ctx: SessionContext) =>
    request<{ reports: VocReport[] }>('/api/reports', ctx),

  generateReport: (ctx: SessionContext, period: TimeRange) =>
    request<{ report: VocReport }>('/api/reports', ctx, {
      method: 'POST',
      body: JSON.stringify({ period }),
    }),

  getConnectors: (ctx: SessionContext) =>
    request<{ connectors: IntegrationConnector[] }>('/api/connectors', ctx),

  toggleConnector: (ctx: SessionContext, id: ChannelId, enabled: boolean) =>
    request<{ connector: IntegrationConnector }>(`/api/connectors/${id}`, ctx, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    }),

  updateWorkspace: (
    ctx: SessionContext,
    payload: { alertThresholdPct?: number; name?: string }
  ) =>
    request<{ workspace: Workspace }>('/api/workspace', ctx, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
