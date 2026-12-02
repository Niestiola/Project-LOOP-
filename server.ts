import 'dotenv/config';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  answerAskLoopWithGemini,
  classifyFeedbackWithGemini,
  generateVocReportWithGemini,
} from './server/ai.ts';
import { createSeedDatabase, type AppDatabase } from './server/seed.ts';
import type {
  ChannelId,
  DashboardData,
  FeedbackSignal,
  Role,
  SentimentLabel,
  SignalStatus,
  ThemeCluster,
  TimeRange,
  User,
  VocReport,
} from './src/types/loop.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db: AppDatabase = createSeedDatabase();

const CHANNEL_LABELS: Record<ChannelId, string> = {
  zendesk: 'Zendesk',
  gong: 'Gong Call',
  delighted: 'Delighted NPS',
  appstore: 'App Store',
};

const VALID_CHANNELS: ChannelId[] = ['zendesk', 'gong', 'delighted', 'appstore'];
const VALID_STATUSES: SignalStatus[] = ['NEW', 'REVIEWED', 'ACTIONED'];
const VALID_ROLES: Role[] = ['ADMIN', 'ANALYST', 'VIEWER'];

interface RequestContext {
  user: User;
  workspaceId: string;
}

interface ContextualRequest extends Request {
  ctx?: RequestContext;
}

function getContext(req: ContextualRequest, res: Response, next: NextFunction): void {
  const headerUserId = req.header('x-user-id') || 'usr_elena';
  const user = db.users.find((u) => u.id === headerUserId) || db.users[0];
  const requestedWs = req.header('x-workspace-id');

  if (requestedWs && requestedWs !== user.workspaceId) {
    res.status(403).json({
      error: 'Tenant isolation violation: cannot access another workspace with this session.',
    });
    return;
  }

  req.ctx = {
    user,
    workspaceId: user.workspaceId,
  };
  next();
}

function requireRole(allowed: Role[]) {
  return (req: ContextualRequest, res: Response, next: NextFunction): void => {
    const role = req.ctx?.user.role;
    if (!role || !allowed.includes(role)) {
      res.status(403).json({
        error: `Forbidden: ${role ?? 'UNKNOWN'} role does not have permission for this action. Required: ${allowed.join(' or ')}.`,
      });
      return;
    }
    next();
  };
}

function makeInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'CX'
  );
}

function parseRangeDays(range: string | undefined): number {
  if (range === '7d') return 7;
  if (range === '90d') return 90;
  return 30;
}

function recalculateThemeStats(workspaceId: string, themeId: string): void {
  const theme = db.themes.find((t) => t.workspaceId === workspaceId && t.id === themeId);
  if (!theme) return;
  const matching = db.signals.filter((s) => s.workspaceId === workspaceId && s.themeId === themeId);
  if (matching.length === 0) return;
  const pos = matching.filter((s) => s.sentiment === 'POS').length;
  const neu = matching.filter((s) => s.sentiment === 'NEU').length;
  const neg = matching.filter((s) => s.sentiment === 'NEG').length;
  const total = matching.length;
  theme.posPct = Math.round((pos / total) * 100);
  theme.neuPct = Math.round((neu / total) * 100);
  theme.negPct = Math.max(0, 100 - theme.posPct - theme.neuPct);
}

// Relevance scoring for retrieval-grounded Ask LOOP (BM25-inspired token overlap)
function retrieveRelevantSignals(
  workspaceId: string,
  question: string,
  topK = 8
): Array<{ signal: FeedbackSignal; score: number }> {
  const tokens = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['what', 'are', 'the', 'about', 'how', 'with', 'for', 'and', 'our', 'users', 'saying'].includes(w));

  const workspaceSignals = db.signals.filter((s) => s.workspaceId === workspaceId);

  const scored = workspaceSignals.map((signal) => {
    const haystack = `${signal.content} ${signal.themeName} ${signal.featureArea} ${signal.company} ${signal.authorName} ${signal.channelLabel}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) {
        score += 3;
        if (signal.themeName.toLowerCase().includes(token)) score += 2;
        if (signal.content.toLowerCase().includes(token)) score += 2;
      }
    }
    // Slight recency & severity boost for tie-breaking
    if (signal.weekIndex === 8) score += 0.5;
    if (signal.sentiment === 'NEG' && question.toLowerCase().includes('issue')) score += 1;
    return { signal, score };
  });

  scored.sort((a, b) => b.score - a.score || b.signal.weekIndex - a.signal.weekIndex);

  const positiveMatches = scored.filter((item) => item.score > 1);
  if (positiveMatches.length > 0) {
    return positiveMatches.slice(0, topK);
  }
  return scored.slice(0, Math.min(5, scored.length));
}

function buildDashboardData(
  workspaceId: string,
  range: TimeRange,
  channels: ChannelId[]
): DashboardData {
  const workspaceSignals = db.signals.filter((s) => s.workspaceId === workspaceId);
  const activeChannels = channels.length > 0 ? channels : VALID_CHANNELS;
  const filtered = workspaceSignals.filter((s) => activeChannels.includes(s.channel));

  const rangeMultiplier = range === '7d' ? 0.24 : range === '90d' ? 2.45 : 1;
  const channelRatio =
    workspaceId === 'ws_acme'
      ? activeChannels.reduce((acc, ch) => {
          const weights: Record<ChannelId, number> = {
            zendesk: 0.403,
            delighted: 0.254,
            gong: 0.208,
            appstore: 0.135,
          };
          return acc + weights[ch];
        }, 0)
      : filtered.length / Math.max(1, workspaceSignals.length);

  // Baseline Acme Corp 30D numbers match Stitch reference (1842) + delta of newly added signals
  const extraAdded = Math.max(0, workspaceSignals.length - 128);
  const baseTotal = workspaceId === 'ws_acme' ? 1842 : workspaceSignals.length;
  const totalSignals =
    workspaceId === 'ws_acme'
      ? Math.max(filtered.length, Math.round((baseTotal * rangeMultiplier * channelRatio) + extraAdded))
      : filtered.length;

  const negInSample = filtered.filter((s) => s.sentiment === 'NEG').length;
  const posInSample = filtered.filter((s) => s.sentiment === 'POS').length;
  const neuInSample = filtered.filter((s) => s.sentiment === 'NEU').length;
  const sampleTotal = Math.max(1, filtered.length);

  // Exact Stitch 30D full-channel sentiment breakdown for Acme Corp, dynamically reacting when filtered or updated
  const isDefaultAcme =
    workspaceId === 'ws_acme' &&
    range === '30d' &&
    activeChannels.length === 4 &&
    extraAdded === 0;

  const positivePct = isDefaultAcme ? 54.0 : Number(((posInSample / sampleTotal) * 100).toFixed(1));
  const negativePct = isDefaultAcme ? 22.4 : Number(((negInSample / sampleTotal) * 100).toFixed(1));
  const neutralPct = isDefaultAcme
    ? 23.6
    : Number(Math.max(0, 100 - positivePct - negativePct).toFixed(1));

  const positiveCount = isDefaultAcme ? 995 : Math.round((totalSignals * positivePct) / 100);
  const negativeCount = isDefaultAcme ? 412 : Math.round((totalSignals * negativePct) / 100);
  const neutralCount = isDefaultAcme
    ? 435
    : Math.max(0, totalSignals - positiveCount - negativeCount);

  const unreadSignals = filtered.filter((s) => s.status === 'NEW').length;
  const newThisWeek = isDefaultAcme
    ? 318
    : Math.max(unreadSignals, Math.round(totalSignals * (range === '7d' ? 1 : 0.172)));

  const weekMeta = [
    { week: 'W1', label: 'W1 (Apr 02)', factor: 0.58 },
    { week: 'W2', label: 'W2', factor: 0.65 },
    { week: 'W3', label: 'W3', factor: 0.68 },
    { week: 'W4', label: 'W4 (Apr 23)', factor: 0.74 },
    { week: 'W5', label: 'W5', factor: 0.84 },
    { week: 'W6', label: 'W6 (May 07)', factor: 0.79 },
    { week: 'W7', label: 'W7', factor: 0.92 },
    { week: 'W8', label: 'W8 (Now)', factor: 1.33, isSpike: true },
  ];

  const baseWeeklyAvg = workspaceId === 'ws_acme' ? Math.round(460 * channelRatio * (range === '90d' ? 1.15 : range === '7d' ? 0.85 : 1)) : Math.max(6, Math.round(filtered.length / 4));

  const weeklyVolume = weekMeta.map((w) => {
    const total = Math.max(2, Math.round(baseWeeklyAvg * w.factor));
    return {
      week: w.week,
      label: w.label,
      total,
      zendesk: activeChannels.includes('zendesk') ? Math.round(total * 0.42) : 0,
      delighted: activeChannels.includes('delighted') ? Math.round(total * 0.25) : 0,
      gong: activeChannels.includes('gong') ? Math.round(total * 0.2) : 0,
      appstore: activeChannels.includes('appstore') ? Math.round(total * 0.13) : 0,
      isSpike: w.isSpike,
    };
  });

  const themes = db.themes
    .filter((t) => t.workspaceId === workspaceId)
    .map((t) => ({
      ...t,
      mentions:
        workspaceId === 'ws_acme'
          ? Math.max(
              filtered.filter((s) => s.themeId === t.id).length,
              Math.round(t.mentions * channelRatio * (range === '7d' ? 0.35 : range === '90d' ? 1.85 : 1))
            )
          : filtered.filter((s) => s.themeId === t.id).length,
    }))
    .sort((a, b) => b.mentions - a.mentions);

  const spikingTheme = themes.find((t) => t.statusBadge === 'SPIKING') || themes[0];

  return {
    totalSignals,
    totalChangePct: range === '7d' ? 18.4 : range === '90d' ? 24.6 : 14.2,
    negativeRatePct: negativePct,
    negativeChangePct: -4.1,
    newThisWeek,
    unreadCount: isDefaultAcme ? 42 : unreadSignals,
    avgPerWeek: baseWeeklyAvg,
    weeklyVolume,
    sentimentBreakdown: {
      positiveCount,
      positivePct,
      positiveWow: 6.2,
      neutralCount,
      neutralPct,
      neutralWow: -2.1,
      negativeCount,
      negativePct,
      negativeWow: 3.8,
    },
    topThemes: themes.slice(0, 4),
    spikeAlert:
      spikingTheme && workspaceId === 'ws_acme'
        ? {
            active: true,
            title: 'Auth Anomaly: SSO / Okta Provisioning Failure',
            subtitle:
              '84 negative tickets flagged in the last 3 hours under Enterprise Workspace identity tokens.',
            timeAgo: '42m ago',
            ticketCount: 84,
            themeId: spikingTheme.id,
            themeName: spikingTheme.name,
          }
        : spikingTheme
        ? {
            active: true,
            title: `Spike Alert: ${spikingTheme.name}`,
            subtitle: `${spikingTheme.mentions} recent signals flagged (+${spikingTheme.deltaPct}% WoW).`,
            timeAgo: '1h ago',
            ticketCount: spikingTheme.mentions,
            themeId: spikingTheme.id,
            themeName: spikingTheme.name,
          }
        : null,
    syncedAgo: '4m ago',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(
  cors({
    origin: [
      'https://loopmyaiassistant.vercel.app',
      'https://loopmyaiassistant-nvqbguvv5-spunkytech1.vercel.app',
    ],
    credentials: true,
  })
);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') });
  });

  // Session & Multi-Tenant Workspace API
  app.get('/api/session', getContext, (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const workspace = db.workspaces.find((w) => w.id === ctx.workspaceId)!;
    const members = db.users.filter((u) => u.workspaceId === ctx.workspaceId);
    res.json({
      user: ctx.user,
      workspace,
      workspaces: db.workspaces,
      allDemoUsers: db.users,
      members,
    });
  });

  app.post('/api/auth/switch', (req: Request, res: Response) => {
    const { userId } = req.body as { userId?: string };
    const found = db.users.find((u) => u.id === userId);
    if (!found) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }
    const workspace = db.workspaces.find((w) => w.id === found.workspaceId)!;
    res.json({ user: found, workspace });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email?.trim() || !password?.trim()) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const found = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found || password.trim().length < 4) {
      res.status(401).json({
        error: 'Invalid credentials.',
      });
      return;
    }
    const workspace = db.workspaces.find((w) => w.id === found.workspaceId)!;
    res.json({ user: found, workspace });
  });

  app.post('/api/workspaces', (req: Request, res: Response) => {
    const { workspaceName, userName, email } = req.body as {
      workspaceName?: string;
      userName?: string;
      email?: string;
    };
    if (!workspaceName?.trim() || !userName?.trim() || !email?.trim()) {
      res.status(400).json({ error: 'Workspace name, full name, and email are required.' });
      return;
    }
    const wsId = `ws_${Date.now()}`;
    const newWs = {
      id: wsId,
      name: workspaceName.trim(),
      plan: 'Trial Workspace',
      alertThresholdPct: 25,
      createdAt: new Date().toISOString(),
    };
    const newUser: User = {
      id: `usr_${Date.now()}`,
      workspaceId: wsId,
      name: userName.trim(),
      email: email.trim(),
      title: 'Workspace Admin',
      role: 'ADMIN',
    };
    const defaultTheme: ThemeCluster = {
      id: `general-${wsId}`,
      workspaceId: wsId,
      name: 'Product Experience & Reliability',
      shortName: 'General UX',
      description: 'Initial feedback cluster for newly ingested customer verbatims.',
      rootCause: 'General product signals',
      color: '#1d4ed8',
      mentions: 0,
      deltaPct: 0,
      statusBadge: 'STEADY',
      posPct: 50,
      neuPct: 30,
      negPct: 20,
      weeklySeries: [0, 0, 0, 0, 0, 0, 0, 0],
    };

    db.workspaces.push(newWs);
    db.users.push(newUser);
    db.themes.push(defaultTheme);
    db.connectors[wsId] = [
      { id: 'zendesk', name: 'Zendesk Support', description: 'Support tickets & escalations', enabled: true, lastSyncAt: new Date().toISOString(), ingestedCount: 0 },
      { id: 'gong', name: 'Gong Calls', description: 'Discovery & QBR call transcripts', enabled: true, lastSyncAt: new Date().toISOString(), ingestedCount: 0 },
      { id: 'delighted', name: 'Delighted NPS', description: 'In-app NPS survey responses', enabled: false, lastSyncAt: new Date().toISOString(), ingestedCount: 0 },
      { id: 'appstore', name: 'App Store & G2', description: 'Marketplace & mobile reviews', enabled: false, lastSyncAt: new Date().toISOString(), ingestedCount: 0 },
    ];

    res.status(201).json({ workspace: newWs, user: newUser });
  });

  app.post('/api/members', getContext, requireRole(['ADMIN']), (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { name, email, title, role = 'ANALYST' } = req.body as {
      name?: string;
      email?: string;
      title?: string;
      role?: Role;
    };
    if (!name?.trim() || !email?.trim()) {
      res.status(400).json({ error: 'Teammate name and email are required.' });
      return;
    }
    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({ error: 'Invalid role. Must be ADMIN, ANALYST, or VIEWER.' });
      return;
    }
    const exists = db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) {
      res.status(409).json({ error: 'A user with that email already exists.' });
      return;
    }
    const newMember: User = {
      id: `usr_${Date.now()}`,
      workspaceId: ctx.workspaceId,
      name: name.trim(),
      email: email.trim(),
      title: title?.trim() || 'Product Team',
      role,
    };
    db.users.push(newMember);
    res.status(201).json({ member: newMember });
  });

  app.patch('/api/members/:id/role', getContext, requireRole(['ADMIN']), (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { role } = req.body as { role?: Role };
    if (!role || !VALID_ROLES.includes(role)) {
      res.status(400).json({ error: 'Invalid role. Must be ADMIN, ANALYST, or VIEWER.' });
      return;
    }
    const target = db.users.find((u) => u.id === req.params.id && u.workspaceId === ctx.workspaceId);
    if (!target) {
      res.status(404).json({ error: 'Member not found in active workspace.' });
      return;
    }
    target.role = role;
    res.json({ member: target });
  });

  // Dashboard Analytics API
  app.get('/api/dashboard', getContext, (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const rangeParam = (req.query.range as string) || '30d';
    const range: TimeRange = rangeParam === '7d' || rangeParam === '90d' ? rangeParam : '30d';
    const channelsRaw = (req.query.channels as string) || '';
    const channels = channelsRaw
      .split(',')
      .map((c) => c.trim() as ChannelId)
      .filter((c) => VALID_CHANNELS.includes(c));

    const data = buildDashboardData(ctx.workspaceId, range, channels);
    res.json(data);
  });

  // Feedback Inbox API (Server-side search, filter, pagination)
  app.get('/api/feedback', getContext, (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const search = ((req.query.search as string) || '').trim().toLowerCase();
    const channel = (req.query.channel as string) || 'all';
    const sentiment = (req.query.sentiment as string) || 'all';
    const themeId = (req.query.themeId as string) || 'all';
    const status = (req.query.status as string) || 'all';
    const range = (req.query.range as string) || '90d';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const cutoffMs = Date.now() - parseRangeDays(range) * 86400_000;

    let items = db.signals.filter((s) => s.workspaceId === ctx.workspaceId);
    if (range !== '90d') {
      items = items.filter((s) => new Date(s.createdAt).getTime() >= cutoffMs);
    }
    if (channel !== 'all' && VALID_CHANNELS.includes(channel as ChannelId)) {
      items = items.filter((s) => s.channel === channel);
    }
    if (sentiment !== 'all') {
      items = items.filter((s) => s.sentiment === sentiment.toUpperCase());
    }
    if (themeId !== 'all') {
      items = items.filter((s) => s.themeId === themeId);
    }
    if (status !== 'all') {
      items = items.filter((s) => s.status === status.toUpperCase());
    }
    if (search) {
      items = items.filter(
        (s) =>
          s.content.toLowerCase().includes(search) ||
          s.authorName.toLowerCase().includes(search) ||
          s.company.toLowerCase().includes(search) ||
          s.themeName.toLowerCase().includes(search) ||
          s.featureArea.toLowerCase().includes(search) ||
          s.code.toLowerCase().includes(search)
      );
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;
    const paged = items.slice(offset, offset + limit);

    res.json({
      items: paged,
      total,
      page: safePage,
      limit,
      totalPages,
    });
  });

  // Single Feedback Ingestion + Optional/Auto Gemini Classification
  app.post('/api/feedback', getContext, requireRole(['ADMIN', 'ANALYST']), async (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const {
      content,
      channel,
      authorName,
      company,
      customerTier,
      runAi = true,
      manualSentiment,
      manualThemeId,
    } = req.body as {
      content?: string;
      channel?: ChannelId;
      authorName?: string;
      company?: string;
      customerTier?: FeedbackSignal['customerTier'];
      runAi?: boolean;
      manualSentiment?: SentimentLabel;
      manualThemeId?: string;
    };

    if (!content || content.trim().length < 5) {
      res.status(400).json({ error: 'Feedback content must be at least 5 characters.' });
      return;
    }
    const safeChannel: ChannelId = channel && VALID_CHANNELS.includes(channel) ? channel : 'zendesk';
    const workspaceThemes = db.themes.filter((t) => t.workspaceId === ctx.workspaceId);

    let sentiment: SentimentLabel = manualSentiment || 'NEU';
    let sentimentScore = sentiment === 'NEG' ? -0.68 : sentiment === 'POS' ? 0.72 : 0.05;
    let theme = workspaceThemes.find((t) => t.id === manualThemeId) || workspaceThemes[0];
    let featureArea = theme?.shortName || 'General';
    let confidence = 85.0;
    let rationale = 'Submitted with manual tag selection.';
    let highlightPhrase: string | undefined;
    let entities = [{ label: 'Source', value: CHANNEL_LABELS[safeChannel] }];
    let aiError: string | null = null;

    if (runAi) {
      try {
        const aiResult = await classifyFeedbackWithGemini(content.trim(), workspaceThemes);
        sentiment = aiResult.sentiment;
        sentimentScore = aiResult.sentimentScore;
        featureArea = aiResult.featureArea;
        confidence = aiResult.confidence;
        rationale = aiResult.rationale;
        highlightPhrase = aiResult.highlightPhrase;
        entities = aiResult.entities;

        let matchedTheme = workspaceThemes.find(
          (t) =>
            t.id === aiResult.themeId ||
            t.name.toLowerCase() === aiResult.themeName.toLowerCase()
        );
        if (!matchedTheme) {
          matchedTheme = {
            id: aiResult.themeId || `theme-${Date.now()}`,
            workspaceId: ctx.workspaceId,
            name: aiResult.themeName,
            shortName: aiResult.featureArea || aiResult.themeName,
            description: aiResult.rationale,
            rootCause: aiResult.featureArea,
            color: sentiment === 'NEG' ? '#ba1a1a' : sentiment === 'POS' ? '#006b2c' : '#1d4ed8',
            mentions: 0,
            deltaPct: 12,
            statusBadge: 'SPIKING',
            posPct: sentiment === 'POS' ? 100 : 0,
            neuPct: sentiment === 'NEU' ? 100 : 0,
            negPct: sentiment === 'NEG' ? 100 : 0,
            weeklySeries: [0, 0, 0, 0, 0, 0, 0, 1],
          };
          db.themes.push(matchedTheme);
        }
        theme = matchedTheme;
      } catch (err) {
        aiError = err instanceof Error ? err.message : 'AI classification failed.';
      }
    }

    const codeNum = 8960 + db.signals.length;
    const safeAuthor = authorName?.trim() || 'Customer Contact';
    const newSignal: FeedbackSignal = {
      id: `sig_${Date.now()}`,
      code: `#FB-${codeNum}`,
      workspaceId: ctx.workspaceId,
      authorName: safeAuthor,
      company: company?.trim() || 'Enterprise Account',
      customerTier: customerTier || 'Tier 1',
      initials: makeInitials(safeAuthor),
      channel: safeChannel,
      channelLabel: CHANNEL_LABELS[safeChannel],
      sourceRef: `${CHANNEL_LABELS[safeChannel]} #${49100 + db.signals.length}`,
      content: content.trim(),
      sentiment,
      sentimentScore,
      themeId: theme?.id || 'general',
      themeName: theme?.name || 'General Feedback',
      featureArea,
      status: 'NEW',
      confidence,
      rationale,
      highlightPhrase,
      entities,
      createdAt: new Date().toISOString(),
      relativeTime: 'Just now',
      weekIndex: 8,
    };

    db.signals.unshift(newSignal);
    if (theme) {
      theme.mentions += 1;
      theme.weeklySeries[7] = (theme.weeklySeries[7] || 0) + 1;
      recalculateThemeStats(ctx.workspaceId, theme.id);
    }

    const wsConnectors = db.connectors[ctx.workspaceId];
    const conn = wsConnectors?.find((c) => c.id === safeChannel);
    if (conn) {
      conn.ingestedCount += 1;
      conn.lastSyncAt = new Date().toISOString();
    }

    res.status(201).json({
      signal: newSignal,
      aiError,
    });
  });

  // CSV Bulk Upload
  app.post('/api/feedback/csv', getContext, requireRole(['ADMIN', 'ANALYST']), async (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { csvText } = req.body as { csvText?: string };
    if (!csvText || !csvText.trim()) {
      res.status(400).json({ error: 'CSV content is empty.' });
      return;
    }

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      res.status(400).json({ error: 'CSV must include a header row and at least one feedback row.' });
      return;
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
    const contentIdx = headers.indexOf('content');
    const channelIdx = headers.indexOf('channel');
    const customerIdx = headers.indexOf('customer_label');

    if (contentIdx === -1) {
      res.status(400).json({ error: 'CSV header must include a "content" column.' });
      return;
    }

    const workspaceThemes = db.themes.filter((t) => t.workspaceId === ctx.workspaceId);
    let imported = 0;
    let failed = 0;
    const errors: string[] = [];
    const createdSignals: FeedbackSignal[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g)?.map((c) => c.trim().replace(/^"|"$/g, '')) || [];
      const content = cols[contentIdx] || '';
      if (content.length < 5) {
        failed += 1;
        errors.push(`Row ${i + 1}: content missing or shorter than 5 characters.`);
        continue;
      }
      const rawCh = (cols[channelIdx] || 'zendesk').toLowerCase();
      const ch: ChannelId = VALID_CHANNELS.includes(rawCh as ChannelId) ? (rawCh as ChannelId) : 'zendesk';
      const customerLabel = cols[customerIdx] || 'CSV Account';

      // Lightweight keyword routing for bulk CSV speed, then AI can refine any item
      const lower = content.toLowerCase();
      const defaultTheme =
        workspaceThemes.find((t) =>
          lower.includes('sso') || lower.includes('saml') || lower.includes('okta')
            ? t.id === 'sso-okta'
            : lower.includes('invoice') || lower.includes('billing') || lower.includes('vat')
            ? t.id === 'billing-invoice'
            : lower.includes('push') || lower.includes('mobile')
            ? t.id === 'mobile-push'
            : lower.includes('fast') || lower.includes('speed') || lower.includes('gorgeous')
            ? t.id === 'dashboard-speed'
            : lower.includes('onboard') || lower.includes('invite')
            ? t.id === 'onboarding-flow'
            : false
        ) || workspaceThemes[0];

      const isPos = /love|fast|great|smooth|awesome|gorgeous|saved/i.test(lower);
      const isNeg = /fail|timeout|error|slow|broken|locked|issue|forever|bug/i.test(lower);
      const sentiment: SentimentLabel = isPos && !isNeg ? 'POS' : isNeg ? 'NEG' : 'NEU';
      const sentimentScore = sentiment === 'POS' ? 0.76 : sentiment === 'NEG' ? -0.71 : 0.04;

      const sig: FeedbackSignal = {
        id: `sig_csv_${Date.now()}_${i}`,
        code: `#FB-${9100 + db.signals.length + imported}`,
        workspaceId: ctx.workspaceId,
        authorName: customerLabel,
        company: customerLabel,
        customerTier: 'Tier 1',
        initials: makeInitials(customerLabel),
        channel: ch,
        channelLabel: CHANNEL_LABELS[ch],
        sourceRef: `CSV Import Row ${i + 1}`,
        content,
        sentiment,
        sentimentScore,
        themeId: defaultTheme?.id || 'general',
        themeName: defaultTheme?.name || 'General Feedback',
        featureArea: defaultTheme?.shortName || 'Imported',
        status: 'NEW',
        confidence: 88.5,
        rationale: `Imported via CSV bulk ingestion and routed to ${defaultTheme?.name || 'General Feedback'}.`,
        entities: [{ label: 'Ingestion', value: 'CSV Bulk' }],
        createdAt: new Date().toISOString(),
        relativeTime: 'Just now',
        weekIndex: 8,
      };

      db.signals.unshift(sig);
      createdSignals.push(sig);
      if (defaultTheme) {
        defaultTheme.mentions += 1;
        recalculateThemeStats(ctx.workspaceId, defaultTheme.id);
      }
      imported += 1;
    }

    res.status(201).json({ imported, failed, errors, createdSignals });
  });

  // Simulated Channel Sync
  app.post('/api/feedback/sync', getContext, requireRole(['ADMIN', 'ANALYST']), (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { channel } = req.body as { channel?: ChannelId };
    const safeChannel: ChannelId = channel && VALID_CHANNELS.includes(channel) ? channel : 'zendesk';
    const workspaceThemes = db.themes.filter((t) => t.workspaceId === ctx.workspaceId);
    const primaryTheme = workspaceThemes[0];

    const simulatedBatch: Array<{ author: string; company: string; content: string; sentiment: SentimentLabel; score: number }> = [
      {
        author: 'Soren Lindberg',
        company: 'Klarna Ops',
        content: 'SAML relay state dropped during Okta identity refresh after the morning deploy.',
        sentiment: 'NEG',
        score: -0.79,
      },
      {
        author: 'Aisha Khan',
        company: 'Monzo',
        content: 'New weekly cluster breakdown saved our PM team 40 minutes ahead of product review.',
        sentiment: 'POS',
        score: 0.82,
      },
    ];

    const added: FeedbackSignal[] = simulatedBatch.map((item, idx) => {
      const theme =
        item.sentiment === 'POS'
          ? workspaceThemes.find((t) => t.id === 'dashboard-speed') || primaryTheme
          : primaryTheme;
      const sig: FeedbackSignal = {
        id: `sig_sync_${Date.now()}_${idx}`,
        code: `#FB-${9200 + db.signals.length + idx}`,
        workspaceId: ctx.workspaceId,
        authorName: item.author,
        company: item.company,
        customerTier: 'Enterprise Priority',
        initials: makeInitials(item.author),
        channel: safeChannel,
        channelLabel: CHANNEL_LABELS[safeChannel],
        sourceRef: `${CHANNEL_LABELS[safeChannel]} Live Sync`,
        content: item.content,
        sentiment: item.sentiment,
        sentimentScore: item.score,
        themeId: theme?.id || 'general',
        themeName: theme?.name || 'General Feedback',
        featureArea: theme?.shortName || 'Sync',
        status: 'NEW',
        confidence: 94.2,
        rationale: `Synced from ${CHANNEL_LABELS[safeChannel]} webhook stream and classified into ${theme?.name || 'General'}.`,
        entities: [{ label: 'Stream', value: CHANNEL_LABELS[safeChannel] }],
        createdAt: new Date().toISOString(),
        relativeTime: 'Just now',
        weekIndex: 8,
      };
      db.signals.unshift(sig);
      if (theme) {
        theme.mentions += 1;
        recalculateThemeStats(ctx.workspaceId, theme.id);
      }
      return sig;
    });

    const wsConnectors = db.connectors[ctx.workspaceId];
    const conn = wsConnectors?.find((c) => c.id === safeChannel);
    if (conn) {
      conn.lastSyncAt = new Date().toISOString();
      conn.ingestedCount += added.length;
    }

    res.json({ synced: added.length, items: added });
  });

  // Update Signal Status (NEW -> REVIEWED -> ACTIONED)
  app.patch('/api/feedback/:id/status', getContext, requireRole(['ADMIN', 'ANALYST']), (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { status } = req.body as { status?: SignalStatus };
    if (!status || !VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid status. Expected NEW, REVIEWED, or ACTIONED.' });
      return;
    }
    const signal = db.signals.find((s) => s.id === req.params.id && s.workspaceId === ctx.workspaceId);
    if (!signal) {
      res.status(404).json({ error: 'Signal not found in active workspace.' });
      return;
    }
    signal.status = status;
    res.json({ signal });
  });

  // Re-classify Signal with Gemini AI (AI1)
  app.post('/api/feedback/:id/reclassify', getContext, requireRole(['ADMIN', 'ANALYST']), async (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const signal = db.signals.find((s) => s.id === req.params.id && s.workspaceId === ctx.workspaceId);
    if (!signal) {
      res.status(404).json({ error: 'Signal not found in active workspace.' });
      return;
    }

    try {
      const workspaceThemes = db.themes.filter((t) => t.workspaceId === ctx.workspaceId);
      const aiResult = await classifyFeedbackWithGemini(signal.content, workspaceThemes);

      const matchedTheme =
        workspaceThemes.find(
          (t) =>
            t.id === aiResult.themeId ||
            t.name.toLowerCase() === aiResult.themeName.toLowerCase()
        ) || workspaceThemes[0];

      signal.sentiment = aiResult.sentiment;
      signal.sentimentScore = aiResult.sentimentScore;
      signal.themeId = matchedTheme ? matchedTheme.id : aiResult.themeId;
      signal.themeName = matchedTheme ? matchedTheme.name : aiResult.themeName;
      signal.featureArea = aiResult.featureArea;
      signal.confidence = aiResult.confidence;
      signal.rationale = aiResult.rationale;
      signal.highlightPhrase = aiResult.highlightPhrase;
      signal.entities = aiResult.entities;

      if (matchedTheme) {
        recalculateThemeStats(ctx.workspaceId, matchedTheme.id);
      }

      res.json({ signal });
    } catch (err) {
      res.status(503).json({
        error: err instanceof Error ? err.message : 'AI reclassification failed.',
      });
    }
  });

  // Batch Triage for Theme Cluster
  app.post('/api/feedback/batch-triage', getContext, requireRole(['ADMIN', 'ANALYST']), (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { themeId, status = 'REVIEWED' } = req.body as { themeId?: string; status?: SignalStatus };
    if (!themeId || !VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Valid themeId and status are required.' });
      return;
    }

    let updated = 0;
    for (const signal of db.signals) {
      if (signal.workspaceId === ctx.workspaceId && signal.themeId === themeId && signal.status !== status) {
        signal.status = status;
        updated += 1;
      }
    }

    res.json({ updated, status });
  });

  // Theme Clustering & Trends API (AI2)
  app.get('/api/themes', getContext, (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const sort = (req.query.sort as string) || 'severity';
    const themes = db.themes.filter((t) => t.workspaceId === ctx.workspaceId).map((t) => ({ ...t }));

    if (sort === 'volume') {
      themes.sort((a, b) => b.mentions - a.mentions);
    } else if (sort === 'velocity') {
      themes.sort((a, b) => b.deltaPct - a.deltaPct);
    } else {
      // Severity: spiking + high neg% + mentions
      themes.sort((a, b) => b.negPct * b.mentions - a.negPct * a.mentions);
    }

    const totalMentions = themes.reduce((acc, t) => acc + t.mentions, 0);
    res.json({
      themes,
      totalMentions,
      clusterCount: themes.length,
    });
  });

  // Ask LOOP Grounded Q&A API (AI3)
  app.post('/api/ask', getContext, async (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { question } = req.body as { question?: string };
    if (!question || question.trim().length < 3) {
      res.status(400).json({ error: 'Please enter a clear question (at least 3 characters).' });
      return;
    }

    const workspaceSignalsCount = db.signals.filter((s) => s.workspaceId === ctx.workspaceId).length;
    const retrieved = retrieveRelevantSignals(ctx.workspaceId, question.trim(), 8);

    if (retrieved.length === 0) {
      res.json({
        question: question.trim(),
        answer: 'There are no feedback signals in this workspace yet. Ingest feedback first so LOOP can ground answers in real customer quotes.',
        keyTakeaways: [],
        citations: [],
        searchedCount: 0,
        generatedAt: new Date().toISOString(),
      });
      return;
    }

    try {
      const aiResult = await answerAskLoopWithGemini(
        question.trim(),
        retrieved.map((r) => r.signal)
      );

      const citedSet = new Set(aiResult.citedCodes.map((c) => c.toUpperCase()));
      const citations = retrieved
        .filter((r) => citedSet.size === 0 || citedSet.has(r.signal.code.toUpperCase()))
        .slice(0, 6)
        .map((r) => ({
          signalId: r.signal.id,
          code: r.signal.code,
          authorName: r.signal.authorName,
          company: r.signal.company,
          channelLabel: r.signal.channelLabel,
          sentiment: r.signal.sentiment,
          sentimentScore: r.signal.sentimentScore,
          themeName: r.signal.themeName,
          content: r.signal.content,
          relativeTime: r.signal.relativeTime,
          relevanceScore: Math.min(99, Math.max(68, Math.round(70 + r.score * 4))),
        }));

      res.json({
        question: question.trim(),
        answer: aiResult.answer,
        keyTakeaways: aiResult.keyTakeaways,
        citations,
        searchedCount: workspaceSignalsCount,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(503).json({
        error: err instanceof Error ? err.message : 'Ask LOOP AI query failed.',
      });
    }
  });

  // Voice-of-Customer Reports API (AI4)
  app.get('/api/reports', getContext, (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const reports = db.reports
      .filter((r) => r.workspaceId === ctx.workspaceId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ reports });
  });

  app.post('/api/reports', getContext, requireRole(['ADMIN', 'ANALYST']), async (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { period = '30d' } = req.body as { period?: TimeRange };
    const safePeriod: TimeRange = period === '7d' || period === '90d' ? period : '30d';
    const periodLabel =
      safePeriod === '7d' ? 'Last 7 Days' : safePeriod === '90d' ? 'Last 90 Days' : 'Last 30 Days';

    const workspace = db.workspaces.find((w) => w.id === ctx.workspaceId)!;
    const dashboard = buildDashboardData(ctx.workspaceId, safePeriod, VALID_CHANNELS);
    const themes = db.themes.filter((t) => t.workspaceId === ctx.workspaceId);
    const sampleQuotes = db.signals
      .filter((s) => s.workspaceId === ctx.workspaceId)
      .slice(0, 8)
      .map((s) => ({
        code: s.code,
        author: s.authorName,
        company: s.company,
        sentiment: s.sentiment,
        quote: s.content,
      }));

    try {
      const aiNarrative = await generateVocReportWithGemini(
        workspace.name,
        periodLabel,
        {
          totalSignals: dashboard.totalSignals,
          negativePct: dashboard.negativeRatePct,
          positivePct: dashboard.sentimentBreakdown.positivePct,
        },
        themes,
        sampleQuotes
      );

      const newReport: VocReport = {
        id: `rep_${Date.now()}`,
        workspaceId: ctx.workspaceId,
        title: aiNarrative.title,
        period: safePeriod,
        periodLabel,
        createdBy: ctx.user.name,
        createdAt: new Date().toISOString(),
        stats: {
          totalSignals: dashboard.totalSignals,
          negativePct: dashboard.negativeRatePct,
          positivePct: dashboard.sentimentBreakdown.positivePct,
          topThemeName: themes[0]?.name || 'General Feedback',
          topThemeMentions: themes[0]?.mentions || 0,
        },
        executiveSummary: aiNarrative.executiveSummary,
        themeHighlights: aiNarrative.themeHighlights,
        notableQuotes: db.signals
          .filter((s) => s.workspaceId === ctx.workspaceId)
          .slice(0, 3)
          .map((s) => ({
            author: s.authorName,
            company: s.company,
            channel: s.channelLabel,
            sentiment: s.sentiment,
            quote: s.content,
          })),
        recommendedActions: aiNarrative.recommendedActions,
      };

      db.reports.unshift(newReport);
      res.status(201).json({ report: newReport });
    } catch (err) {
      res.status(503).json({
        error: err instanceof Error ? err.message : 'VoC report generation failed.',
      });
    }
  });

  // Settings & Connectors API
  app.get('/api/connectors', getContext, (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    res.json({ connectors: db.connectors[ctx.workspaceId] || [] });
  });

  app.patch('/api/connectors/:id', getContext, requireRole(['ADMIN']), (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { enabled } = req.body as { enabled?: boolean };
    const list = db.connectors[ctx.workspaceId] || [];
    const target = list.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Connector not found.' });
      return;
    }
    if (typeof enabled === 'boolean') {
      target.enabled = enabled;
    }
    res.json({ connector: target });
  });

  app.patch('/api/workspace', getContext, requireRole(['ADMIN']), (req: ContextualRequest, res: Response) => {
    const ctx = req.ctx!;
    const { alertThresholdPct, name } = req.body as { alertThresholdPct?: number; name?: string };
    const ws = db.workspaces.find((w) => w.id === ctx.workspaceId);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    if (typeof alertThresholdPct === 'number' && alertThresholdPct >= 5 && alertThresholdPct <= 200) {
      ws.alertThresholdPct = alertThresholdPct;
    }
    if (name && name.trim().length >= 2) {
      ws.name = name.trim();
    }
    res.json({ workspace: ws });
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LOOP server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LOOP server:', err);
  process.exit(1);
});
