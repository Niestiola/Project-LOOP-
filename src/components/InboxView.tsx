import type {
  ChannelId,
  FeedbackSignal,
  Role,
  SentimentLabel,
  SignalStatus,
  ThemeCluster,
  TimeRange,
} from '../types/loop';
import { Avatar } from './Avatar';

interface InboxViewProps {
  signals: FeedbackSignal[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  search: string;
  onSearchChange: (v: string) => void;
  channel: 'all' | ChannelId;
  onChannelChange: (c: 'all' | ChannelId) => void;
  sentiment: 'all' | SentimentLabel;
  onSentimentChange: (s: 'all' | SentimentLabel) => void;
  themeId: string;
  onThemeChange: (id: string) => void;
  status: 'all' | SignalStatus;
  onStatusChange: (st: 'all' | SignalStatus) => void;
  range: TimeRange;
  onRangeChange: (r: TimeRange) => void;
  themes: ThemeCluster[];
  userRole: Role;
  onPageChange: (p: number) => void;
  onOpenAddSignal: () => void;
  onSyncChannel: () => void;
  onSelectSignal: (signal: FeedbackSignal) => void;
  onInlineStatusUpdate: (signalId: string, status: SignalStatus) => Promise<void>;
  onResetFilters: () => void;
  onApplySavedSegment: (segment: {
    label: string;
    channel?: 'all' | ChannelId;
    sentiment?: 'all' | SentimentLabel;
    themeId?: string;
    status?: 'all' | SignalStatus;
    range?: TimeRange;
  }) => void;
}

const CHANNEL_TABS: Array<{ id: 'all' | ChannelId; label: string }> = [
  { id: 'all', label: 'All Channels' },
  { id: 'zendesk', label: 'Zendesk' },
  { id: 'gong', label: 'Gong' },
  { id: 'appstore', label: 'App Store' },
  { id: 'delighted', label: 'Delighted NPS' },
];

const SAVED_SEGMENTS: Array<{
  label: string;
  sentiment?: 'all' | SentimentLabel;
  themeId?: string;
  status?: 'all' | SignalStatus;
  channel?: 'all' | ChannelId;
}> = [
  { label: 'Urgent SSO & Okta Outage', sentiment: 'NEG', themeId: 'sso-okta' },
  { label: 'Negative Onboarding Feedback', sentiment: 'NEG', themeId: 'onboarding-flow' },
  { label: 'Untriaged New Signals', status: 'NEW' },
  { label: 'Billing & VAT Exports', themeId: 'billing-invoice' },
];

export function InboxView({
  signals,
  total,
  page,
  totalPages,
  loading,
  search,
  onSearchChange,
  channel,
  onChannelChange,
  sentiment,
  onSentimentChange,
  themeId,
  onThemeChange,
  status,
  onStatusChange,
  range,
  onRangeChange,
  themes,
  userRole,
  onPageChange,
  onOpenAddSignal,
  onSyncChannel,
  onSelectSignal,
  onInlineStatusUpdate,
  onResetFilters,
  onApplySavedSegment,
}: InboxViewProps) {
  return (
    <div className="flex flex-col w-full pb-12">
      {/* Top Command / Action Bar */}
      <div className="px-4 lg:px-6 py-5 flex flex-wrap items-center justify-between gap-4 bg-surface-container-lowest border-b border-outline-variant/20">
        <div>
          <h2 className="font-display text-[22px] md:text-[24px] text-on-surface font-semibold tracking-tight">
            Signal Inbox
          </h2>
          <p className="text-[14px] text-secondary pt-0.5 tabular-nums">
            {total.toLocaleString()} customer inputs matching active workspace filters
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onSyncChannel}
            className="h-10 px-3.5 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-lg text-[13px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">sync</span>
            <span>Sync Channel</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddSignal}
            className="h-10 px-4 bg-primary text-on-primary rounded-lg text-[13px] font-medium flex items-center gap-1.5 shadow-xs hover:opacity-95 transition-all whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Add Signal</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="px-4 lg:px-6 py-5 max-w-[1400px] w-full mx-auto flex flex-col gap-3.5">
        <div className="relative flex items-center w-full">
          <span className="material-symbols-outlined absolute left-3.5 text-secondary text-[20px] pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search feedback by keywords, customer, company, or tags..."
            className="w-full h-11 pl-11 pr-4 bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant text-[14px] rounded-xl shadow-xs border border-outline-variant/20 focus:outline-none focus:border-primary-container"
          />
        </div>

        {/* Saved Views / Quick Segments */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          <span className="font-metric text-[10px] uppercase text-secondary font-semibold shrink-0">
            Saved Views:
          </span>
          {SAVED_SEGMENTS.map((seg) => (
            <button
              key={seg.label}
              type="button"
              onClick={() => onApplySavedSegment(seg)}
              className="h-7 px-2.5 rounded-md bg-surface-container-lowest hover:bg-surface-container border border-outline-variant/25 text-[12px] text-on-surface font-medium whitespace-nowrap transition-colors shrink-0"
            >
              {seg.label}
            </button>
          ))}
          {(channel !== 'all' ||
            sentiment !== 'all' ||
            themeId !== 'all' ||
            status !== 'all' ||
            search !== '') && (
            <button
              type="button"
              onClick={onResetFilters}
              className="h-7 px-2.5 rounded-md text-[12px] text-primary font-semibold hover:underline whitespace-nowrap shrink-0"
            >
              Clear All
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Channel Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {CHANNEL_TABS.map((ch) => {
              const active = channel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onChannelChange(ch.id)}
                  className={`h-8 px-3.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'bg-surface-container-low text-secondary hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>

          {/* Right Filters: Date Range, Sentiment, Theme, Status */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-surface-container-low px-2.5 py-1 rounded-lg">
              <span className="font-metric text-[10px] text-secondary uppercase">Window</span>
              <select
                value={range}
                onChange={(e) => onRangeChange(e.target.value as TimeRange)}
                className="bg-transparent text-[12px] text-on-surface font-medium focus:outline-none cursor-pointer"
              >
                <option value="7d">Last 7D</option>
                <option value="30d">Last 30D</option>
                <option value="90d">Last 90D</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-surface-container-low px-2.5 py-1 rounded-lg">
              <span className="font-metric text-[10px] text-secondary uppercase">Sentiment</span>
              <select
                value={sentiment}
                onChange={(e) => onSentimentChange(e.target.value as 'all' | SentimentLabel)}
                className="bg-transparent text-[12px] text-on-surface font-medium focus:outline-none cursor-pointer"
              >
                <option value="all">All</option>
                <option value="NEG">Negative</option>
                <option value="NEU">Neutral</option>
                <option value="POS">Positive</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-surface-container-low px-2.5 py-1 rounded-lg">
              <span className="font-metric text-[10px] text-secondary uppercase">Theme</span>
              <select
                value={themeId}
                onChange={(e) => onThemeChange(e.target.value)}
                className="bg-transparent text-[12px] text-on-surface font-medium focus:outline-none cursor-pointer max-w-[160px]"
              >
                <option value="all">All themes</option>
                {themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-surface-container-low px-2.5 py-1 rounded-lg">
              <span className="font-metric text-[10px] text-secondary uppercase">Status</span>
              <select
                value={status}
                onChange={(e) => onStatusChange(e.target.value as 'all' | SignalStatus)}
                className="bg-transparent text-[12px] text-on-surface font-medium focus:outline-none cursor-pointer"
              >
                <option value="all">All statuses</option>
                <option value="NEW">New</option>
                <option value="REVIEWED">Reviewed</option>
                <option value="ACTIONED">Actioned</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Stream / Card List */}
      <div className="px-4 lg:px-6 max-w-[1400px] w-full mx-auto flex flex-col gap-4">
        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-surface-container-lowest" />
            ))}
          </div>
        ) : signals.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-2xl p-12 text-center shadow-xs flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[36px] text-secondary">inbox</span>
            <h3 className="font-display text-[17px] font-semibold text-on-surface">
              No matching feedback signals
            </h3>
            <p className="text-[14px] text-secondary max-w-md">
              Try adjusting your search keywords, channel filter, or ingest a new customer quote.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={onResetFilters}
                className="h-9 px-4 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-[13px] font-medium"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={onOpenAddSignal}
                className="h-9 px-4 rounded-lg bg-primary text-on-primary text-[13px] font-medium"
              >
                Add Signal
              </button>
            </div>
          </div>
        ) : (
          signals.map((sig) => {
            const scoreStr = `${sig.sentimentScore > 0 ? '+' : ''}${sig.sentimentScore.toFixed(
              2
            )} ${sig.sentiment}`;
            const badgeCls =
              sig.sentiment === 'NEG'
                ? 'bg-error-container text-on-error-container'
                : sig.sentiment === 'POS'
                ? 'bg-tertiary-container text-on-tertiary'
                : 'bg-surface-container text-on-surface-variant';

            return (
              <article
                key={sig.id}
                onClick={() => onSelectSignal(sig)}
                className="bg-surface-container-lowest rounded-2xl p-5 md:p-6 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col gap-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={sig.avatarUrl}
                      name={sig.authorName}
                      initials={sig.initials}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-[16px] text-on-surface font-semibold truncate">
                          {sig.authorName}
                        </span>
                        <span className="text-outline-variant">·</span>
                        <span className="text-[13px] text-secondary truncate">{sig.company}</span>
                        <span className="font-metric text-[11px] text-secondary">{sig.code}</span>
                      </div>
                      <div className="text-[12px] text-secondary pt-0.5">
                        {sig.channelLabel} · {sig.relativeTime}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full font-metric text-[11px] font-semibold shrink-0 ${badgeCls}`}
                  >
                    {scoreStr}
                  </span>
                </div>

                <p className="text-[15px] md:text-[16px] text-on-surface leading-relaxed">
                  “{sig.content}”
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-md bg-surface-container-low text-secondary text-[12px] font-medium">
                      {sig.featureArea || sig.themeName}
                    </span>

                    {/* Inline Status Workflow Selector */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 bg-surface-container-low px-2 py-1 rounded-md"
                    >
                      <span className="font-metric text-[10px] text-secondary uppercase">
                        Status:
                      </span>
                      <select
                        value={sig.status}
                        disabled={userRole === 'VIEWER'}
                        onChange={(e) =>
                          onInlineStatusUpdate(sig.id, e.target.value as SignalStatus)
                        }
                        className="bg-transparent font-metric text-[11px] font-semibold text-on-surface focus:outline-none cursor-pointer disabled:cursor-not-allowed"
                      >
                        <option value="NEW">NEW</option>
                        <option value="REVIEWED">REVIEWED</option>
                        <option value="ACTIONED">ACTIONED</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectSignal(sig);
                    }}
                    className="text-primary hover:text-on-primary-fixed-variant flex items-center gap-1 text-[13px] font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>AI Insight</span>
                    <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                  </button>
                </div>
              </article>
            );
          })
        )}

        {/* Pagination Footer */}
        {total > 0 && (
          <div className="mt-2 px-4 py-3 rounded-xl bg-surface-container-lowest shadow-xs flex items-center justify-between">
            <span className="font-metric text-[12px] text-secondary tabular-nums">
              Page {page} of {totalPages} · {total.toLocaleString()} total signals
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                className="h-8 px-3 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-[12px] font-medium disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                className="h-8 px-3 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-[12px] font-medium disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
