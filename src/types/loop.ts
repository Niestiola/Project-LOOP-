export type Role = 'ADMIN' | 'ANALYST' | 'VIEWER';

export type ChannelId = 'zendesk' | 'gong' | 'delighted' | 'appstore';

export type SentimentLabel = 'POS' | 'NEU' | 'NEG';

export type SignalStatus = 'NEW' | 'REVIEWED' | 'ACTIONED';

export type TimeRange = '7d' | '30d' | '90d';

export type NavTab = 'dashboard' | 'inbox' | 'trends' | 'ask' | 'reports' | 'settings';

export interface Workspace {
  id: string;
  name: string;
  plan: string;
  alertThresholdPct: number;
  createdAt: string;
}

export interface User {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  title: string;
  role: Role;
  avatarUrl?: string;
}

export interface EntityToken {
  label: string;
  value: string;
}

export interface FeedbackSignal {
  id: string;
  code: string;
  workspaceId: string;
  authorName: string;
  company: string;
  customerTier: 'Tier 1' | 'Tier 2' | 'Enterprise Priority' | 'Growth';
  avatarUrl?: string;
  initials: string;
  channel: ChannelId;
  channelLabel: string;
  sourceRef: string;
  content: string;
  sentiment: SentimentLabel;
  sentimentScore: number; // -1.0 to +1.0
  themeId: string;
  themeName: string;
  featureArea: string;
  status: SignalStatus;
  confidence: number; // 0 to 100
  rationale: string;
  highlightPhrase?: string;
  entities: EntityToken[];
  createdAt: string;
  relativeTime: string;
  weekIndex: number; // 1..8 for 8-week chart alignment
}

export interface ThemeCluster {
  id: string;
  workspaceId: string;
  name: string;
  shortName: string;
  description: string;
  rootCause: string;
  color: string;
  mentions: number;
  deltaPct: number; // e.g. +38, +2, -15, +22
  statusBadge: 'SPIKING' | 'STEADY' | 'IMPROVING';
  posPct: number;
  neuPct: number;
  negPct: number;
  weeklySeries: number[]; // 8 points (W1..W8)
}

export interface DashboardData {
  totalSignals: number;
  totalChangePct: number;
  negativeRatePct: number;
  negativeChangePct: number;
  newThisWeek: number;
  unreadCount: number;
  avgPerWeek: number;
  weeklyVolume: {
    week: string;
    label: string;
    total: number;
    zendesk: number;
    delighted: number;
    gong: number;
    appstore: number;
    isSpike?: boolean;
  }[];
  sentimentBreakdown: {
    positiveCount: number;
    positivePct: number;
    positiveWow: number;
    neutralCount: number;
    neutralPct: number;
    neutralWow: number;
    negativeCount: number;
    negativePct: number;
    negativeWow: number;
  };
  topThemes: ThemeCluster[];
  spikeAlert: {
    active: boolean;
    title: string;
    subtitle: string;
    timeAgo: string;
    ticketCount: number;
    themeId: string;
    themeName: string;
  } | null;
  syncedAgo: string;
}

export interface AskLoopCitation {
  signalId: string;
  code: string;
  authorName: string;
  company: string;
  channelLabel: string;
  sentiment: SentimentLabel;
  sentimentScore: number;
  themeName: string;
  content: string;
  relativeTime: string;
  relevanceScore: number;
}

export interface AskLoopResponse {
  question: string;
  answer: string;
  keyTakeaways: string[];
  citations: AskLoopCitation[];
  searchedCount: number;
  generatedAt: string;
}

export interface VocReport {
  id: string;
  workspaceId: string;
  title: string;
  period: TimeRange;
  periodLabel: string;
  createdBy: string;
  createdAt: string;
  stats: {
    totalSignals: number;
    negativePct: number;
    positivePct: number;
    topThemeName: string;
    topThemeMentions: number;
  };
  executiveSummary: string;
  themeHighlights: {
    themeName: string;
    mentions: number;
    deltaLabel: string;
    summary: string;
  }[];
  notableQuotes: {
    author: string;
    company: string;
    channel: string;
    sentiment: SentimentLabel;
    quote: string;
  }[];
  recommendedActions: {
    priority: 'P0' | 'P1' | 'P2';
    action: string;
    owner: string;
    impact: string;
  }[];
}

export interface IntegrationConnector {
  id: ChannelId;
  name: string;
  description: string;
  enabled: boolean;
  lastSyncAt: string;
  ingestedCount: number;
}
