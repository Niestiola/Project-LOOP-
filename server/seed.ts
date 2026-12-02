import type {
  ChannelId,
  FeedbackSignal,
  IntegrationConnector,
  ThemeCluster,
  User,
  VocReport,
  Workspace,
} from '../src/types/loop.ts';

export interface AppDatabase {
  workspaces: Workspace[];
  users: User[];
  themes: ThemeCluster[];
  signals: FeedbackSignal[];
  reports: VocReport[];
  connectors: Record<string, IntegrationConnector[]>;
}

const AVATAR_SARAH_LIN =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuADav-7rQb_jJFaJc1vfsbP16e-FM6wUGpgiHsQuzh-8y42sMCn-XYPcB3bZ7yGM64xzE1r0xHt1V1Xta0PxIqAElZf_v8CQ1Y9I3ynIBE-lp60xGlkbwVFRxMoQUaEgQ8-9l72CY09eRD_VCkhGJcwZ5fBo-MeTx_fxCgTrn7yrHSZbJfDYxuz0DgqKjHJFxngvTLuYFek3-Ds5rIQu1oE9eQ29HMgmMm-HhFPXKUm';
const AVATAR_MARCUS_VANCE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBfzi3ycm6RFz3qHePICK5mVcL2xuHoOu6w47xVuzPSNKJNeXgGxYhRHYthF3WHay9PNbnCK0SI5C80y8o3TzNdqLpujupMynwPkiG_hPYCJYAxlsSj9BcxONAN2TBTu7AkUGHRU3OcF7SfzoBp0wbR38bVmbII_9GH74t5IZHHe4SxWCdXi11mxRMbGOvhXwNVwkQTwEOe2VftybtnOSy3LJ1tcAyeXvksfGTuq5yj';
const AVATAR_ELENA_ROSTOVA =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuD5HYJh19PJ4HsCs6eSjxs5O-BDZg99ZC085qb3d0mQMpu6J-kL4-bfSYuge8EG8mhL8OaSz4Ozgbx4K4QMrtjJKzc7FilpaqhbUXLXWS-7mY1R_HtRjK6DoFYGPnx1PGBDrWullCAx-Nq6fQXEBjwCMqUNO_C_MBBc5BKdKghXFbcmP_Y1lQbL54asQXwlUxRpbRos8e8lTOflvGl5mT6mvzlwEUMGZjLfJf0Xp4MJ';
const AVATAR_MARCUS_CISO =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuADH_ff4iycYVNJh9d5KeLywOEhCPO989Wg63-587v7T4fE229phzT6a-7mfs5Tu-DrMo6ShrfBHqu1QSZUkmi_9uTVQi2Chtw2U8WHfV7R_W8IQlNh6DjEQP1tcxL8lM1rqHdRqbHaYJnzy-hwBWCdl3AqAqZm4Pmhe6Sz7-KawgpU4qlJqY7HyHuily2NOpNAucPYHV4G4t_tcUupaJfQQcB4PC1x9aTciM8Vn-Jm';
const AVATAR_ELENA_DEVOPS =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAck7p1bXB1WryCzqZp-h9wAvgIjqUe49ggR3qKKdjw2vqUXdF2ixx9LshMexUkeut1E0S_PQdX5y_lGjOtnGEN_Php1HBZTvlD23arRcjkj3iRu5lAL-fbY3v7IEqDmgzN8aVM7e9BfUOxP0T3QJEwrwvYgc5pdFg5m3HBDA_Jf10N0Jji1grL6LlJoEs8OWB4bzYvXFGqeyfEVdqBx-xaSJ9CU89J_bggTaogl_ez';
const AVATAR_DAVID_THORNE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAhNQgFQCfaMjOmZ8-baF8EP0IQFjCVDo8vJdDXkU_v_U7OWFokVrMHutqVlVPAAQm1gDMgiUyYfcemlzHkfBhJIhlumphBiqbRRHfunpNXlAT9cFZjVuEAdgdXmaHkTdMyVNl1G5zqUMZw1eDv-v1e8m1gQdsWEax7JEA6B7KJ1-zO3DpauOQ4FaysKDKx1AFBCz3uE92-qoKzzDxECliX7P_YxK7sWdU6WqE-dYAx';
const AVATAR_PROFILE =
  'https://lh3.googleusercontent.com/aida/ALJJyrBh1-C6T3MzGMjeDCLIyAbXuT9pExUSXldIelvrxiUR8YZKU7Vfh8iK_9Tc10q71MOygiUYNbz9IRg8yxOynLhF72pSXPCbPGmCFd-9p33P1k8g4Gy4Mo70KwgSwB51th6QbvS8ugoTMJ5kXY91wtJJ0zykzHVcfUL9vXii6qnVLjQGbzwSXPIMhzO2IMSWSq-ToL6TGSg9a1TMzgg3oUA8EH3nogVJNO8d2PoskuFT';

const CHANNEL_LABELS: Record<ChannelId, string> = {
  zendesk: 'Zendesk',
  gong: 'Gong Call',
  delighted: 'Delighted NPS',
  appstore: 'App Store',
};

function makeInitials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function createSeedDatabase(): AppDatabase {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
  const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

  const workspaces: Workspace[] = [
    {
      id: 'ws_acme',
      name: 'Acme Corp',
      plan: 'Enterprise VoC',
      alertThresholdPct: 25,
      createdAt: daysAgo(120),
    },
    {
      id: 'ws_finova',
      name: 'Finova Global',
      plan: 'Growth Workspace',
      alertThresholdPct: 20,
      createdAt: daysAgo(64),
    },
  ];

  const users: User[] = [
    {
      id: 'usr_elena',
      workspaceId: 'ws_acme',
      name: 'Elena Vance',
      email: 'elena@acmecorp.io',
      title: 'Product Lead',
      role: 'ADMIN',
      avatarUrl: AVATAR_PROFILE,
    },
    {
      id: 'usr_liam',
      workspaceId: 'ws_acme',
      name: 'Liam Chen',
      email: 'liam@acmecorp.io',
      title: 'VoC Research Analyst',
      role: 'ANALYST',
    },
    {
      id: 'usr_maya',
      workspaceId: 'ws_acme',
      name: 'Maya Patel',
      email: 'maya@acmecorp.io',
      title: 'Executive Stakeholder',
      role: 'VIEWER',
    },
    {
      id: 'usr_finova_admin',
      workspaceId: 'ws_finova',
      name: 'Henrik Lindqvist',
      email: 'henrik@finova.io',
      title: 'VP Product',
      role: 'ADMIN',
    },
  ];

  const themes: ThemeCluster[] = [
    {
      id: 'sso-okta',
      workspaceId: 'ws_acme',
      name: 'SSO & SAML Provisioning',
      shortName: 'SSO / Okta',
      description:
        'High volume of IdP metadata sync failures and SAML assertion 401 timeouts following v4.12 release.',
      rootCause: 'SAML Handshake Timeout',
      color: '#ba1a1a',
      mentions: 342,
      deltaPct: 48,
      statusBadge: 'SPIKING',
      posPct: 12,
      neuPct: 18,
      negPct: 70,
      weeklySeries: [18, 22, 24, 28, 34, 48, 66, 102],
    },
    {
      id: 'billing-invoice',
      workspaceId: 'ws_acme',
      name: 'Billing & Invoice PDF Export',
      shortName: 'Billing & Invoice',
      description: 'Key issue: Multi-currency tax breakdowns missing on quarterly VAT PDF exports.',
      rootCause: 'PDF VAT Generation',
      color: '#1d4ed8',
      mentions: 289,
      deltaPct: 2,
      statusBadge: 'STEADY',
      posPct: 25,
      neuPct: 30,
      negPct: 45,
      weeklySeries: [34, 35, 36, 37, 36, 38, 37, 36],
    },
    {
      id: 'mobile-push',
      workspaceId: 'ws_acme',
      name: 'Mobile Push Latency',
      shortName: 'Mobile Push',
      description: 'Delayed APNS and FCM webhook delivery for real-time escalation alerts on iOS.',
      rootCause: 'APNS background throttle',
      color: '#515f74',
      mentions: 214,
      deltaPct: 11,
      statusBadge: 'STEADY',
      posPct: 38,
      neuPct: 27,
      negPct: 35,
      weeklySeries: [20, 22, 24, 25, 27, 29, 32, 35],
    },
    {
      id: 'dashboard-speed',
      workspaceId: 'ws_acme',
      name: 'Dashboard Performance & Load Time',
      shortName: 'VoC Reports',
      description: 'Recent caching patch decreased p95 query latency by 410ms across QBR exports.',
      rootCause: 'BigQuery partition cache',
      color: '#006b2c',
      mentions: 198,
      deltaPct: -15,
      statusBadge: 'IMPROVING',
      posPct: 62,
      neuPct: 24,
      negPct: 14,
      weeklySeries: [42, 38, 32, 27, 22, 16, 12, 9],
    },
    {
      id: 'onboarding-flow',
      workspaceId: 'ws_acme',
      name: 'Onboarding Checklist Flow',
      shortName: 'Onboarding',
      description: 'Drop-off on role assignment modal step during self-serve team invitations.',
      rootCause: 'Role assignment modal',
      color: '#747686',
      mentions: 164,
      deltaPct: 22,
      statusBadge: 'SPIKING',
      posPct: 35,
      neuPct: 15,
      negPct: 50,
      weeklySeries: [10, 12, 14, 18, 21, 24, 29, 36],
    },
    // Isolated Finova Global tenant theme
    {
      id: 'finova-api',
      workspaceId: 'ws_finova',
      name: 'Webhook Rate Limits & Retries',
      shortName: 'Webhook Limits',
      description: 'Burst traffic exceeding 500 req/min webhook ingestion quota.',
      rootCause: 'Token bucket cap',
      color: '#1d4ed8',
      mentions: 48,
      deltaPct: 19,
      statusBadge: 'SPIKING',
      posPct: 18,
      neuPct: 22,
      negPct: 60,
      weeklySeries: [4, 5, 6, 7, 6, 8, 9, 12],
    },
  ];

  // Primary featured Stitch verbatims (exact content & avatars from design/*.html)
  const featuredSignals: FeedbackSignal[] = [
    {
      id: 'sig_8941',
      code: '#FB-8941',
      workspaceId: 'ws_acme',
      authorName: 'Alex Mercer',
      company: 'Stripe',
      customerTier: 'Enterprise Priority',
      initials: 'AM',
      channel: 'zendesk',
      channelLabel: 'Zendesk',
      sourceRef: 'Ticket #ZD-49018',
      content:
        "Our entire security team was just locked out after today's 2.4 update. SAML handshake keeps throwing a 504 on Okta redirect.",
      sentiment: 'NEG',
      sentimentScore: -0.84,
      themeId: 'sso-okta',
      themeName: 'SSO & SAML Provisioning',
      featureArea: 'Enterprise Auth',
      status: 'NEW',
      confidence: 97.2,
      rationale:
        'Classified under SSO & SAML Provisioning due to explicit 504 gateway timeout during Okta SAML redirect handshake after v2.4 update.',
      highlightPhrase: 'SAML handshake keeps throwing a 504',
      entities: [
        { label: 'Identity Provider', value: 'Okta SAML' },
        { label: 'Error Code', value: '504 Gateway' },
        { label: 'Release', value: 'v2.4' },
      ],
      createdAt: hoursAgo(0.15),
      relativeTime: '8m ago',
      weekIndex: 8,
    },
    {
      id: 'sig_8942',
      code: '#FB-8942',
      workspaceId: 'ws_acme',
      authorName: 'Sarah Lin',
      company: 'Stripe',
      customerTier: 'Enterprise Priority',
      avatarUrl: AVATAR_SARAH_LIN,
      initials: 'SL',
      channel: 'zendesk',
      channelLabel: 'Zendesk',
      sourceRef: 'Zendesk Ticket #ZD-49021',
      content:
        'SSO login loop fails when SAML response contains custom claims. Blocking 400 team seats.',
      sentiment: 'NEG',
      sentimentScore: -0.84,
      themeId: 'sso-okta',
      themeName: 'SSO & SAML Provisioning',
      featureArea: 'SSO / Okta',
      status: 'NEW',
      confidence: 96.4,
      rationale:
        'Classified as SSO / Okta due to explicit mention of SAML assertion claims and authentication redirects causing seat access blockage.',
      highlightPhrase: 'SAML response contains custom claims',
      entities: [
        { label: 'Claim Type', value: 'SAML 2.0' },
        { label: 'Impact', value: '400 Seats' },
        { label: 'Vector', value: 'Enterprise Auth' },
      ],
      createdAt: hoursAgo(0.35),
      relativeTime: 'Today 10:24 AM',
      weekIndex: 8,
    },
    {
      id: 'sig_8943',
      code: '#FB-8943',
      workspaceId: 'ws_acme',
      authorName: 'Sarah Lin',
      company: 'Datadog',
      customerTier: 'Enterprise Priority',
      avatarUrl: AVATAR_SARAH_LIN,
      initials: 'SL',
      channel: 'gong',
      channelLabel: 'Gong Call',
      sourceRef: 'Gong Call #GC-2019',
      content:
        'The new live ingestion query speed is absurdly fast. We built our entire QBR deck in under 15 minutes.',
      sentiment: 'POS',
      sentimentScore: 0.78,
      themeId: 'dashboard-speed',
      themeName: 'Dashboard Performance & Load Time',
      featureArea: 'Query Engine',
      status: 'REVIEWED',
      confidence: 95.8,
      rationale:
        'Positive customer validation of recent caching optimization improving live ingestion query latency and executive QBR prep time.',
      highlightPhrase: 'live ingestion query speed is absurdly fast',
      entities: [
        { label: 'Workflow', value: 'QBR Deck Prep' },
        { label: 'Latency Impact', value: '<15 min' },
      ],
      createdAt: hoursAgo(0.4),
      relativeTime: '21m ago',
      weekIndex: 8,
    },
    {
      id: 'sig_8944',
      code: '#FB-8944',
      workspaceId: 'ws_acme',
      authorName: 'Marcus Vance',
      company: 'Canva',
      customerTier: 'Tier 1',
      avatarUrl: AVATAR_MARCUS_VANCE,
      initials: 'MV',
      channel: 'delighted',
      channelLabel: 'Delighted NPS',
      sourceRef: 'NPS Survey #NP-7811',
      content:
        'Exporting monthly PDF summary reports fails when our organization VAT numbers include punctuation marks.',
      sentiment: 'NEU',
      sentimentScore: -0.12,
      themeId: 'billing-invoice',
      themeName: 'Billing & Invoice PDF Export',
      featureArea: 'PDF Export',
      status: 'NEW',
      confidence: 93.1,
      rationale:
        'Neutral-leaning bug report highlighting input sanitization error on VAT tax identifiers during monthly PDF export.',
      highlightPhrase: 'VAT numbers include punctuation marks',
      entities: [
        { label: 'Format', value: 'PDF Summary' },
        { label: 'Field', value: 'VAT Tax ID' },
      ],
      createdAt: hoursAgo(0.8),
      relativeTime: '47m ago',
      weekIndex: 8,
    },
    {
      id: 'sig_8945',
      code: '#FB-8945',
      workspaceId: 'ws_acme',
      authorName: 'Marcus Vance',
      company: 'Datadog',
      customerTier: 'Enterprise Priority',
      avatarUrl: AVATAR_MARCUS_VANCE,
      initials: 'MV',
      channel: 'gong',
      channelLabel: 'Gong Call',
      sourceRef: 'Gong Call #GC-2014',
      content:
        'Executive reporting export to PDF works smoothly now, leadership loved the weekly breakdown.',
      sentiment: 'POS',
      sentimentScore: 0.78,
      themeId: 'dashboard-speed',
      themeName: 'Dashboard Performance & Load Time',
      featureArea: 'VoC Reports',
      status: 'ACTIONED',
      confidence: 94.5,
      rationale:
        'High positive sentiment praising executive PDF report stability and weekly breakdown readability.',
      highlightPhrase: 'Executive reporting export to PDF works smoothly',
      entities: [
        { label: 'Feature', value: 'VoC Reports' },
        { label: 'Audience', value: 'Leadership' },
      ],
      createdAt: hoursAgo(22),
      relativeTime: 'Yesterday',
      weekIndex: 8,
    },
    {
      id: 'sig_8946',
      code: '#FB-8946',
      workspaceId: 'ws_acme',
      authorName: 'Elena Rostova',
      company: 'Fintech Analyst',
      customerTier: 'Tier 2',
      avatarUrl: AVATAR_ELENA_ROSTOVA,
      initials: 'ER',
      channel: 'appstore',
      channelLabel: 'App Store',
      sourceRef: 'App Store Review #AS-402',
      content: 'Invoice downloads trigger a timeout error intermittently at end of quarter.',
      sentiment: 'NEG',
      sentimentScore: -0.62,
      themeId: 'billing-invoice',
      themeName: 'Billing & Invoice PDF Export',
      featureArea: 'Billing & Invoice',
      status: 'REVIEWED',
      confidence: 92.8,
      rationale:
        'Negative reliability report tied to end-of-quarter batch invoice export timeout errors.',
      highlightPhrase: 'Invoice downloads trigger a timeout error',
      entities: [
        { label: 'Peak Window', value: 'End of Quarter' },
        { label: 'Error', value: 'Timeout' },
      ],
      createdAt: hoursAgo(48),
      relativeTime: '2 days ago',
      weekIndex: 8,
    },
    {
      id: 'sig_8947',
      code: '#FB-8947',
      workspaceId: 'ws_acme',
      authorName: 'Marcus Vance',
      company: 'CloudScale Systems',
      customerTier: 'Tier 1',
      avatarUrl: AVATAR_MARCUS_CISO,
      initials: 'MV',
      channel: 'zendesk',
      channelLabel: 'Zendesk',
      sourceRef: 'Ticket #41829',
      content:
        'Our whole IT team has been locked out after the last release due to recurring SAML timeout loops during certificate handshakes. This is halting our migration.',
      sentiment: 'NEG',
      sentimentScore: -0.92,
      themeId: 'sso-okta',
      themeName: 'SSO & SAML Provisioning',
      featureArea: 'Certificate Handshake',
      status: 'NEW',
      confidence: 98.1,
      rationale:
        'Critical severity ticket reporting complete IT team lockout caused by certificate handshake SAML timeout loop.',
      highlightPhrase: 'SAML timeout',
      entities: [
        { label: 'Tier', value: 'Tier 1' },
        { label: 'Blocker', value: 'Migration Halted' },
      ],
      createdAt: hoursAgo(0.37),
      relativeTime: '22m ago',
      weekIndex: 8,
    },
    {
      id: 'sig_8948',
      code: '#FB-8948',
      workspaceId: 'ws_acme',
      authorName: 'Elena Rostova',
      company: 'Finova Global',
      customerTier: 'Tier 1',
      avatarUrl: AVATAR_ELENA_DEVOPS,
      initials: 'ER',
      channel: 'zendesk',
      channelLabel: 'Zendesk',
      sourceRef: 'Slack Community Sync #SC-912',
      content:
        'Over 120 developers cannot access dashboards today. The identity console repeatedly throws Okta error 401 on token exchange. Urgent rollback requested.',
      sentiment: 'NEG',
      sentimentScore: -0.86,
      themeId: 'sso-okta',
      themeName: 'SSO & SAML Provisioning',
      featureArea: 'Token Exchange',
      status: 'NEW',
      confidence: 97.6,
      rationale:
        'High-impact authentication outage affecting 120 developers with recurring Okta HTTP 401 token exchange failures.',
      highlightPhrase: 'Okta error 401',
      entities: [
        { label: 'Affected Users', value: '120 Developers' },
        { label: 'Status Code', value: 'HTTP 401' },
      ],
      createdAt: hoursAgo(1),
      relativeTime: '1h ago',
      weekIndex: 8,
    },
    {
      id: 'sig_8949',
      code: '#FB-8949',
      workspaceId: 'ws_acme',
      authorName: 'David Thorne',
      company: 'Nordic Logistics',
      customerTier: 'Tier 2',
      avatarUrl: AVATAR_DAVID_THORNE,
      initials: 'DT',
      channel: 'delighted',
      channelLabel: 'Delighted NPS',
      sourceRef: 'In-App NPS Survey #NP-8840',
      content:
        'Automatic user de-provisioning has ceased working since Thursday. The background IdP sync worker process fails silently without diagnostic logs.',
      sentiment: 'NEG',
      sentimentScore: -0.81,
      themeId: 'sso-okta',
      themeName: 'SSO & SAML Provisioning',
      featureArea: 'SCIM / IdP Sync',
      status: 'NEW',
      confidence: 95.2,
      rationale:
        'Security compliance issue identifying silent failures in automated SCIM / IdP de-provisioning background jobs.',
      highlightPhrase: 'IdP sync',
      entities: [
        { label: 'Subsystem', value: 'De-provisioning' },
        { label: 'Logging', value: 'Silent Failure' },
      ],
      createdAt: hoursAgo(3),
      relativeTime: '3h ago',
      weekIndex: 8,
    },
    {
      id: 'sig_8950',
      code: '#FB-8950',
      workspaceId: 'ws_acme',
      authorName: 'Priya Nair',
      company: 'LinearFlow',
      customerTier: 'Tier 1',
      initials: 'PN',
      channel: 'appstore',
      channelLabel: 'App Store',
      sourceRef: 'iOS Review #AS-918',
      content:
        'Push notifications for critical alert spikes arrive 12–15 minutes late on iOS 18 when the app is backgrounded.',
      sentiment: 'NEG',
      sentimentScore: -0.58,
      themeId: 'mobile-push',
      themeName: 'Mobile Push Latency',
      featureArea: 'iOS Notifications',
      status: 'REVIEWED',
      confidence: 91.4,
      rationale:
        'Mobile reliability feedback describing APNS background delivery lag on iOS 18 devices.',
      highlightPhrase: '12–15 minutes late on iOS 18',
      entities: [
        { label: 'Platform', value: 'iOS 18' },
        { label: 'Delay', value: '15m' },
      ],
      createdAt: hoursAgo(6),
      relativeTime: '6h ago',
      weekIndex: 8,
    },
    {
      id: 'sig_8951',
      code: '#FB-8951',
      workspaceId: 'ws_acme',
      authorName: 'Lucas Meyer',
      company: 'ScaleGrid',
      customerTier: 'Growth',
      initials: 'LM',
      channel: 'gong',
      channelLabel: 'Gong Call',
      sourceRef: 'Gong Discovery #GC-1994',
      content:
        'Onboarding took forever — our ops manager could not figure out how to invite teammates from the role assignment modal.',
      sentiment: 'NEG',
      sentimentScore: -0.65,
      themeId: 'onboarding-flow',
      themeName: 'Onboarding Checklist Flow',
      featureArea: 'Team Invites',
      status: 'NEW',
      confidence: 94.0,
      rationale:
        'Usability friction during initial workspace setup specifically targeting the role assignment modal step.',
      highlightPhrase: 'role assignment modal',
      entities: [
        { label: 'Step', value: 'Team Invites' },
        { label: 'Friction', value: 'High' },
      ],
      createdAt: hoursAgo(9),
      relativeTime: '9h ago',
      weekIndex: 8,
    },
    {
      id: 'sig_8952',
      code: '#FB-8952',
      workspaceId: 'ws_acme',
      authorName: 'Hannah Brooks',
      company: 'Retool Ops',
      customerTier: 'Enterprise Priority',
      initials: 'HB',
      channel: 'delighted',
      channelLabel: 'Delighted NPS',
      sourceRef: 'NPS Survey #NP-8812',
      content:
        'The new dashboard is genuinely fast after last week’s update. Switching between 7D and 90D cohorts feels instantaneous.',
      sentiment: 'POS',
      sentimentScore: 0.89,
      themeId: 'dashboard-speed',
      themeName: 'Dashboard Performance & Load Time',
      featureArea: 'Analytics Canvas',
      status: 'ACTIONED',
      confidence: 96.7,
      rationale:
        'Strong positive sentiment confirming sub-second cohort switching performance on the analytics dashboard.',
      highlightPhrase: 'Switching between 7D and 90D cohorts feels instantaneous',
      entities: [
        { label: 'Area', value: 'Dashboard' },
        { label: 'Metric', value: 'Cohort Speed' },
      ],
      createdAt: hoursAgo(14),
      relativeTime: '14h ago',
      weekIndex: 8,
    },
  ];

  // Generate 116 additional realistic signals over the past 8 weeks (total 128 for Acme Corp!)
  const templates: Array<{
    themeId: string;
    themeName: string;
    featureArea: string;
    sentiment: 'POS' | 'NEU' | 'NEG';
    scoreRange: [number, number];
    channel: ChannelId;
    quotes: string[];
    highlight?: string;
  }> = [
    {
      themeId: 'sso-okta',
      themeName: 'SSO & SAML Provisioning',
      featureArea: 'Okta SAML',
      sentiment: 'NEG',
      scoreRange: [-0.94, -0.55],
      channel: 'zendesk',
      highlight: 'Okta redirect',
      quotes: [
        'Okta redirect URI mismatch keeps locking out our newly onboarded engineering hires.',
        'SCIM group sync dropped 18 contractor accounts after the morning metadata refresh.',
        'SAML assertion signature validation fails whenever RelayState exceeds 256 characters.',
        'Enterprise SSO login requires clearing cookies twice before the session token sticks.',
      ],
    },
    {
      themeId: 'billing-invoice',
      themeName: 'Billing & Invoice PDF Export',
      featureArea: 'Tax & Invoicing',
      sentiment: 'NEG',
      scoreRange: [-0.72, -0.35],
      channel: 'zendesk',
      highlight: 'multi-currency tax',
      quotes: [
        'Our EU finance team needs multi-currency tax breakdowns included on every monthly PDF invoice.',
        'Bulk CSV invoice download silently drops line items when billing cycles span leap days.',
        'Need an option to attach PO numbers automatically to recurring enterprise receipts.',
      ],
    },
    {
      themeId: 'billing-invoice',
      themeName: 'Billing & Invoice PDF Export',
      featureArea: 'Billing Portal',
      sentiment: 'POS',
      scoreRange: [0.45, 0.85],
      channel: 'delighted',
      quotes: [
        'Self-serve seat upgrades prorated accurately on our latest billing cycle.',
        'Finance appreciated the updated quarterly usage breakdown appendix.',
      ],
    },
    {
      themeId: 'mobile-push',
      themeName: 'Mobile Push Latency',
      featureArea: 'Mobile Alerts',
      sentiment: 'NEG',
      scoreRange: [-0.68, -0.25],
      channel: 'appstore',
      highlight: 'push latency',
      quotes: [
        'Mobile push latency spikes during Monday morning traffic; alerts land 10 minutes late.',
        'Android notification grouping collapses urgent spike alerts into a single silent summary.',
        'Deep links from push alerts sometimes open the inbox instead of the flagged cluster.',
      ],
    },
    {
      themeId: 'mobile-push',
      themeName: 'Mobile Push Latency',
      featureArea: 'Mobile UX',
      sentiment: 'NEU',
      scoreRange: [-0.15, 0.2],
      channel: 'appstore',
      quotes: [
        'Mobile inbox triage works well, though push notification badges take a few seconds to clear.',
        'It does the job on mobile, but offline draft queuing would help on flights.',
      ],
    },
    {
      themeId: 'dashboard-speed',
      themeName: 'Dashboard Performance & Load Time',
      featureArea: 'Analytics Velocity',
      sentiment: 'POS',
      scoreRange: [0.58, 0.94],
      channel: 'gong',
      quotes: [
        'The new dashboard is gorgeous and finally fast. Huge improvement for our Monday standups.',
        'Love the new VoC export feature, saved our PM ops team over an hour today.',
        'Filtering 1,800 signals by channel now responds instantaneously.',
        'Our VP of Product opened the weekly cluster chart right inside the board review.',
      ],
    },
    {
      themeId: 'onboarding-flow',
      themeName: 'Onboarding Checklist Flow',
      featureArea: 'Workspace Setup',
      sentiment: 'NEG',
      scoreRange: [-0.75, -0.32],
      channel: 'gong',
      highlight: 'role assignment',
      quotes: [
        'Prospects paused during trial because the role assignment modal does not explain Analyst vs Viewer.',
        'CSV import template error message did not highlight which column header was misspelled.',
        'New workspace checklist stays stuck at 80% even after connecting Zendesk webhook.',
      ],
    },
    {
      themeId: 'onboarding-flow',
      themeName: 'Onboarding Checklist Flow',
      featureArea: 'Guided Setup',
      sentiment: 'POS',
      scoreRange: [0.48, 0.82],
      channel: 'delighted',
      quotes: [
        'Guided CSV importer mapped our legacy Intercom tags cleanly on the first attempt.',
        'Inviting our 12-person PM team took under two minutes.',
      ],
    },
  ];

  const sampleAuthors = [
    ['Chloe Bennett', 'Vercel'],
    ['Noah Takahashi', 'Figma'],
    ['Sofia Alvarez', 'Notion'],
    ['Ethan Gallagher', 'Ramp'],
    ['Amara Okafor', 'Paystack'],
    ['Liam O’Connor', 'Intercom'],
    ['Mei-Ling Zhou', 'Brex'],
    ['Oliver Lind', 'Klarna'],
    ['Rachel Foster', 'Loom'],
    ['Carlos Mendez', 'Plaid'],
    ['Zara Ahmed', 'Monzo'],
    ['Julian Vance', 'PostHog'],
  ];

  const generatedSignals: FeedbackSignal[] = [];
  for (let i = 0; i < 116; i++) {
    const tpl = templates[i % templates.length];
    const [authorName, company] = sampleAuthors[i % sampleAuthors.length];
    const quote = tpl.quotes[i % tpl.quotes.length];
    const weekIndex = Math.min(8, Math.max(1, 8 - Math.floor((i * 7.5) / 116)));
    const daysOffset = (8 - weekIndex) * 7 + (i % 6);
    const score = Number(
      (tpl.scoreRange[0] + ((i * 17) % 100) / 100 * (tpl.scoreRange[1] - tpl.scoreRange[0])).toFixed(2)
    );
    const statuses: Array<'NEW' | 'REVIEWED' | 'ACTIONED'> = ['NEW', 'REVIEWED', 'ACTIONED'];
    const status = weekIndex >= 7 && i % 3 === 0 ? 'NEW' : statuses[i % statuses.length];
    const codeNum = 8820 + i;

    generatedSignals.push({
      id: `sig_${codeNum}`,
      code: `#FB-${codeNum}`,
      workspaceId: 'ws_acme',
      authorName,
      company,
      customerTier: i % 3 === 0 ? 'Enterprise Priority' : i % 2 === 0 ? 'Tier 1' : 'Tier 2',
      initials: makeInitials(authorName),
      channel: tpl.channel,
      channelLabel: CHANNEL_LABELS[tpl.channel],
      sourceRef: `${CHANNEL_LABELS[tpl.channel]} #${10200 + i}`,
      content: quote,
      sentiment: tpl.sentiment,
      sentimentScore: score,
      themeId: tpl.themeId,
      themeName: tpl.themeName,
      featureArea: tpl.featureArea,
      status,
      confidence: Number((89 + (i % 10) * 0.9).toFixed(1)),
      rationale: `Classified as ${tpl.themeName} based on semantic match to ${tpl.featureArea} signals.`,
      highlightPhrase: tpl.highlight,
      entities: [
        { label: 'Area', value: tpl.featureArea },
        { label: 'Channel', value: CHANNEL_LABELS[tpl.channel] },
      ],
      createdAt: daysAgo(daysOffset),
      relativeTime: daysOffset === 0 ? 'Today' : daysOffset === 1 ? '1d ago' : `${daysOffset}d ago`,
      weekIndex,
    });
  }

  // Isolated Finova tenant signals
  const finovaSignals: FeedbackSignal[] = [
    {
      id: 'sig_fin_1',
      code: '#FN-1041',
      workspaceId: 'ws_finova',
      authorName: 'Klara Lindholm',
      company: 'NordPay',
      customerTier: 'Enterprise Priority',
      initials: 'KL',
      channel: 'zendesk',
      channelLabel: 'Zendesk',
      sourceRef: 'Zendesk #FN-991',
      content: 'Webhook ingestion drops events when burst traffic exceeds 500 req/min during payroll runs.',
      sentiment: 'NEG',
      sentimentScore: -0.79,
      themeId: 'finova-api',
      themeName: 'Webhook Rate Limits & Retries',
      featureArea: 'Webhook Gateway',
      status: 'NEW',
      confidence: 95.1,
      rationale: 'Identifies webhook rate limiting under peak payroll load.',
      highlightPhrase: 'exceeds 500 req/min',
      entities: [{ label: 'Limit', value: '500 req/min' }],
      createdAt: hoursAgo(2),
      relativeTime: '2h ago',
      weekIndex: 8,
    },
    {
      id: 'sig_fin_2',
      code: '#FN-1042',
      workspaceId: 'ws_finova',
      authorName: 'Jonas Berg',
      company: 'SveaTech',
      customerTier: 'Tier 1',
      initials: 'JB',
      channel: 'gong',
      channelLabel: 'Gong Call',
      sourceRef: 'Gong #FG-112',
      content: 'Retry backoff headers are super clear now; our integration team resolved dead-letter queues quickly.',
      sentiment: 'POS',
      sentimentScore: 0.74,
      themeId: 'finova-api',
      themeName: 'Webhook Rate Limits & Retries',
      featureArea: 'Developer Docs',
      status: 'REVIEWED',
      confidence: 92.4,
      rationale: 'Positive developer experience feedback on retry headers.',
      entities: [{ label: 'Feature', value: 'Retry Headers' }],
      createdAt: daysAgo(2),
      relativeTime: '2d ago',
      weekIndex: 8,
    },
  ];

  const reports: VocReport[] = [
    {
      id: 'rep_weekly_01',
      workspaceId: 'ws_acme',
      title: 'Weekly Voice-of-Customer Digest — Enterprise Identity & QBR Velocity',
      period: '30d',
      periodLabel: 'Last 30 Days',
      createdBy: 'Elena Vance',
      createdAt: daysAgo(1),
      stats: {
        totalSignals: 1842,
        negativePct: 22.4,
        positivePct: 54.0,
        topThemeName: 'SSO & SAML Provisioning',
        topThemeMentions: 342,
      },
      executiveSummary:
        'Overall positive sentiment improved to 54.0% (+6.2% WoW) driven by BigQuery partition caching gains that reduced dashboard load times. However, an urgent +48% spike in SSO & SAML Provisioning complaints over the past 72 hours requires immediate hotfix prioritization for Enterprise Okta tenants.',
      themeHighlights: [
        {
          themeName: 'SSO & SAML Provisioning',
          mentions: 342,
          deltaLabel: '+48% SPIKE',
          summary:
            '70% negative sentiment centered on SAML 2.0 custom claim redirects and HTTP 401/504 timeouts following v2.4/v4.12 updates.',
        },
        {
          themeName: 'Billing & Invoice PDF Export',
          mentions: 289,
          deltaLabel: '+2% STEADY',
          summary:
            'Recurring requests for multi-currency VAT breakdown support and punctuation sanitization in tax IDs.',
        },
        {
          themeName: 'Dashboard Performance & Load Time',
          mentions: 198,
          deltaLabel: '-15% IMPROVING',
          summary:
            '62% positive sentiment validating 410ms latency reduction on QBR export workflows.',
        },
      ],
      notableQuotes: [
        {
          author: 'Sarah Lin',
          company: 'Stripe',
          channel: 'Zendesk',
          sentiment: 'NEG',
          quote:
            'SSO login loop fails when SAML response contains custom claims. Blocking 400 team seats.',
        },
        {
          author: 'Marcus Vance',
          company: 'Datadog',
          channel: 'Gong Call',
          sentiment: 'POS',
          quote:
            'Executive reporting export to PDF works smoothly now, leadership loved the weekly breakdown.',
        },
      ],
      recommendedActions: [
        {
          priority: 'P0',
          action: 'Patch SAML custom claim redirect handler & roll back strict RelayState length check',
          owner: 'Platform Auth Squad',
          impact: 'Unblocks 400+ Enterprise Priority seats at Stripe, CloudScale, and Finova',
        },
        {
          priority: 'P1',
          action: 'Sanitize punctuation in VAT tax IDs prior to PDF invoice generation',
          owner: 'Billing Core',
          impact: 'Eliminates end-of-quarter export failures for EU/UK accounts',
        },
        {
          priority: 'P2',
          action: 'Add inline role permission tooltips inside Onboarding Checklist modal',
          owner: 'Growth Activation',
          impact: 'Reduces self-serve team invite drop-off (+22% WoW theme growth)',
        },
      ],
    },
  ];

  const connectors: Record<string, IntegrationConnector[]> = {
    ws_acme: [
      {
        id: 'zendesk',
        name: 'Zendesk Support',
        description: 'Support tickets, priority escalations, and SAML outage threads',
        enabled: true,
        lastSyncAt: hoursAgo(0.06),
        ingestedCount: 742,
      },
      {
        id: 'delighted',
        name: 'Delighted NPS',
        description: 'In-app NPS/CSAT verbatim responses and quarterly account pulse',
        enabled: true,
        lastSyncAt: hoursAgo(0.12),
        ingestedCount: 468,
      },
      {
        id: 'gong',
        name: 'Gong Calls',
        description: 'Customer discovery call transcripts and QBR executive highlights',
        enabled: true,
        lastSyncAt: hoursAgo(0.2),
        ingestedCount: 384,
      },
      {
        id: 'appstore',
        name: 'App Store & G2',
        description: 'Public iOS/Android mobile reviews and verified G2 SaaS ratings',
        enabled: true,
        lastSyncAt: hoursAgo(0.5),
        ingestedCount: 248,
      },
    ],
    ws_finova: [
      {
        id: 'zendesk',
        name: 'Zendesk Support',
        description: 'Developer & enterprise support tickets',
        enabled: true,
        lastSyncAt: hoursAgo(1),
        ingestedCount: 31,
      },
      {
        id: 'gong',
        name: 'Gong Calls',
        description: 'Sales engineering call notes',
        enabled: true,
        lastSyncAt: hoursAgo(4),
        ingestedCount: 17,
      },
      {
        id: 'delighted',
        name: 'Delighted NPS',
        description: 'Quarterly customer NPS stream',
        enabled: false,
        lastSyncAt: daysAgo(12),
        ingestedCount: 0,
      },
      {
        id: 'appstore',
        name: 'App Store & G2',
        description: 'Mobile & marketplace reviews',
        enabled: false,
        lastSyncAt: daysAgo(30),
        ingestedCount: 0,
      },
    ],
  };

  return {
    workspaces,
    users,
    themes,
    signals: [...featuredSignals, ...generatedSignals, ...finovaSignals],
    reports,
    connectors,
  };
}
