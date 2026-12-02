import { useMemo, useState } from 'react';
import type {
  ChannelId,
  DashboardData,
  FeedbackSignal,
  SentimentLabel,
  ThemeCluster,
  TimeRange,
} from '../types/loop';
import { Avatar } from './Avatar';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  range: TimeRange;
  onRangeChange: (r: TimeRange) => void;
  selectedChannels: ChannelId[];
  onToggleChannel: (ch: ChannelId) => void;
  onResetChannels: () => void;
  verbatims: FeedbackSignal[];
  onInspectSpike: (themeId: string) => void;
  onViewAllThemes: () => void;
  onOpenThemeDrawer: (theme: ThemeCluster) => void;
  onOpenSignalDrawer: (signal: FeedbackSignal) => void;
  onFilterBySentiment: (sentiment: SentimentLabel) => void;
  onRefreshSync: () => void;
}

const CHANNEL_OPTIONS: Array<{ id: ChannelId; label: string }> = [
  { id: 'zendesk', label: 'Customer Support Tickets (Zendesk)' },
  { id: 'delighted', label: 'Delighted NPS Surveys' },
  { id: 'gong', label: 'Recorded Gong / Zoom Calls' },
  { id: 'appstore', label: 'G2 & App Store Reviews' },
];

export function DashboardView({
  data,
  loading,
  range,
  onRangeChange,
  selectedChannels,
  onToggleChannel,
  onResetChannels,
  verbatims,
  onInspectSpike,
  onViewAllThemes,
  onOpenThemeDrawer,
  onOpenSignalDrawer,
  onFilterBySentiment,
  onRefreshSync,
}: DashboardViewProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [hoveredWeekIdx, setHoveredWeekIdx] = useState<number | null>(null);
  const [verbatimPage, setVerbatimPage] = useState(1);

  const pageSize = 3;
  const totalPages = Math.max(1, Math.ceil(verbatims.length / pageSize));
  const safePage = Math.min(verbatimPage, totalPages);
  const visibleVerbatims = verbatims.slice((safePage - 1) * pageSize, safePage * pageSize);

  const chartPoints = useMemo(() => {
    const series = data?.weeklyVolume ?? [];
    if (series.length === 0) return [];
    const maxVal = Math.max(10, ...series.map((w) => w.total));
    const width = 760;
    const padX = 20;
    const step = (width - padX * 2) / Math.max(1, series.length - 1);
    return series.map((w, idx) => {
      const x = padX + idx * step;
      const y = 185 - (w.total / maxVal) * 155;
      return { ...w, x, y };
    });
  }, [data]);

  const smoothLinePath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    return chartPoints
      .map((pt, i) => {
        if (i === 0) return `M ${pt.x},${pt.y}`;
        const prev = chartPoints[i - 1];
        const cx = (prev.x + pt.x) / 2;
        return `C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
      })
      .join(' ');
  }, [chartPoints]);

  const areaPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    const last = chartPoints[chartPoints.length - 1];
    const first = chartPoints[0];
    return `${smoothLinePath} L ${last.x},200 L ${first.x},200 Z`;
  }, [chartPoints, smoothLinePath]);

  const spikeAreaPath = useMemo(() => {
    if (chartPoints.length < 3) return '';
    const slice = chartPoints.slice(-4);
    const start = slice[0];
    const end = slice[slice.length - 1];
    const seg = slice
      .map((pt, i) => {
        if (i === 0) return `M ${pt.x},${pt.y}`;
        const prev = slice[i - 1];
        const cx = (prev.x + pt.x) / 2;
        return `C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
      })
      .join(' ');
    return `${seg} L ${end.x},200 L ${start.x},200 Z`;
  }, [chartPoints]);

  if (loading && !data) {
    return (
      <div className="px-4 lg:px-6 pt-6 max-w-[1600px] mx-auto space-y-6 animate-pulse">
        <div className="h-24 rounded-xl bg-surface-container-lowest" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 rounded-xl bg-surface-container-lowest" />
          <div className="h-32 rounded-xl bg-surface-container-lowest" />
          <div className="h-32 rounded-xl bg-surface-container-lowest" />
        </div>
        <div className="h-72 rounded-xl bg-surface-container-lowest" />
      </div>
    );
  }

  if (!data) return null;

  const activePoint =
    hoveredWeekIdx !== null ? chartPoints[hoveredWeekIdx] : chartPoints[chartPoints.length - 1];

  return (
    <div className="flex flex-col w-full pb-10">
      {/* Subheader Controls Bar */}
      <div className="px-4 lg:px-6 py-3 bg-surface-container-lowest border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Date Range Segmented Controller */}
          <div className="flex items-center p-0.5 rounded-lg bg-surface-container-low">
            {(['7d', '30d', '90d'] as TimeRange[]).map((r) => {
              const active = range === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => onRangeChange(r)}
                  className={`px-3 py-1 rounded-md font-metric text-[11px] font-semibold uppercase transition-colors ${
                    active
                      ? 'bg-surface-container-lowest text-primary-container shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {r.toUpperCase()}
                </button>
              );
            })}
          </div>

          {/* Omnichannel Ingestion Filter Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setSourcesOpen((o) => !o)}
              className="h-8 px-3 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-[13px] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
                hub
              </span>
              <span className="font-medium">
                {selectedChannels.length === 4
                  ? 'All Sources (4)'
                  : `${selectedChannels.length} Source${selectedChannels.length === 1 ? '' : 's'}`}
              </span>
              <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
                expand_more
              </span>
            </button>

            {sourcesOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setSourcesOpen(false)}
                />
                <div className="absolute left-0 mt-2 w-72 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/30 p-3 z-30 space-y-2">
                  <div className="flex items-center justify-between pb-1 border-b border-outline-variant/20">
                    <span className="font-metric text-[11px] uppercase text-secondary font-semibold">
                      Ingestion Sources
                    </span>
                    <button
                      type="button"
                      onClick={onResetChannels}
                      className="text-[12px] text-primary font-medium hover:underline"
                    >
                      Select All
                    </button>
                  </div>
                  {CHANNEL_OPTIONS.map((ch) => {
                    const checked = selectedChannels.includes(ch.id);
                    return (
                      <label
                        key={ch.id}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-surface-container-low cursor-pointer"
                      >
                        <span className="text-[13px] text-on-surface">{ch.label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleChannel(ch.id)}
                          className="w-4 h-4 accent-primary-container"
                        />
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Sync Status */}
        <button
          type="button"
          onClick={onRefreshSync}
          title="Refresh live signal sync"
          className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface-container-low hover:bg-surface-container transition-colors ml-auto"
        >
          <span className="inline-flex rounded-full h-2 w-2 bg-tertiary-container" />
          <span className="font-metric text-[11px] text-on-surface-variant font-medium">
            Synced {data.syncedAgo}
          </span>
        </button>
      </div>

      {/* Canvas Body */}
      <div className="px-4 lg:px-6 mt-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        {/* Urgent Anomaly Spike Banner */}
        {data.spikeAlert && !bannerDismissed && (
          <section className="w-full bg-surface-container-lowest rounded-xl shadow-xs p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-error-container/20 via-surface-container-lowest to-surface-container-lowest border border-error/10">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-error-container text-error flex items-center justify-center shrink-0 mt-0.5">
                <span className="material-symbols-filled text-[20px]">warning</span>
              </div>
              <div className="min-w-0 space-y-1">
                <span className="px-2 py-0.5 rounded-full font-metric text-[10px] uppercase bg-error-container text-on-error-container font-semibold tracking-wider inline-block">
                  URGENT SPIKE · {data.spikeAlert.timeAgo}
                </span>
                <h2 className="font-display text-[17px] md:text-[18px] font-bold text-on-surface tracking-tight">
                  {data.spikeAlert.title}
                </h2>
                <p className="text-[14px] text-on-surface-variant max-w-2xl">
                  {data.spikeAlert.subtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
              <button
                type="button"
                onClick={() => onInspectSpike(data.spikeAlert!.themeId)}
                className="h-9 px-4 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-[12px] font-semibold flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap"
              >
                <span>Inspect {data.spikeAlert.ticketCount} Verbatims</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss anomaly banner"
                className="h-9 w-9 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </section>
        )}

        {/* Horizontal 3-Stat KPI Strip */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1 */}
          <div className="bg-surface-container-lowest rounded-xl p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="font-metric text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                TOTAL INGESTED SIGNALS
              </span>
              <span className="px-2 py-0.5 rounded-full font-metric text-[11px] bg-secondary-fixed text-tertiary font-semibold flex items-center gap-0.5 shrink-0">
                <span className="material-symbols-outlined text-[12px]">trending_up</span>+
                {data.totalChangePct}% MoM
              </span>
            </div>
            <div className="my-2">
              <span className="font-metric text-[32px] leading-tight text-on-surface font-bold tracking-tight tabular-nums">
                {data.totalSignals.toLocaleString()}
              </span>
            </div>
            <p className="text-[13px] text-on-surface-variant flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-container shrink-0" />
              Aggregated across {selectedChannels.length} omnichannel integrations
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-surface-container-lowest rounded-xl p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="font-metric text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                % NEGATIVE SENTIMENT
              </span>
              <span className="px-2 py-0.5 rounded-full font-metric text-[11px] bg-secondary-fixed text-tertiary font-semibold flex items-center gap-0.5 shrink-0">
                <span className="material-symbols-outlined text-[12px]">trending_down</span>
                {data.negativeChangePct}% MoM
              </span>
            </div>
            <div className="my-2">
              <span className="font-metric text-[32px] leading-tight text-on-surface font-bold tracking-tight tabular-nums">
                {data.negativeRatePct.toFixed(1)}%
              </span>
            </div>
            <p className="text-[13px] text-on-surface-variant flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary-container shrink-0" />
              Benchmarked against SaaS median (28.0%)
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-surface-container-lowest rounded-xl p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="font-metric text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                NEW THIS WEEK
              </span>
              <span className="px-2 py-0.5 rounded-full font-metric text-[11px] bg-primary-fixed text-on-primary-fixed-variant font-semibold shrink-0">
                {data.unreadCount} Unread
              </span>
            </div>
            <div className="my-2">
              <span className="font-metric text-[32px] leading-tight text-on-surface font-bold tracking-tight tabular-nums">
                {data.newThisWeek.toLocaleString()}
              </span>
            </div>
            <p className="text-[13px] text-on-surface-variant flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0" />8 automated AI
              triage batches queued
            </p>
          </div>
        </section>

        {/* Main Visualization Section (2-Column Grid) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left Column (8 cols): Charts & Sentiment Shift */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {/* Feedback Volume & Ingestion Velocity Area Chart */}
            <div className="bg-surface-container-lowest rounded-xl p-5 shadow-xs flex flex-col">
              <div className="flex flex-wrap items-center justify-between pb-4 gap-3">
                <div>
                  <h3 className="font-display text-[18px] font-semibold text-on-surface tracking-tight">
                    Feedback Volume &amp; Ingestion Velocity
                  </h3>
                  <p className="text-[13px] text-on-surface-variant">
                    Omnichannel weekly trend over the past 8 weeks
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="flex items-center gap-1.5 font-metric text-[10px] text-on-surface-variant">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary-container" /> Zendesk
                    </span>
                    <span className="flex items-center gap-1.5 font-metric text-[10px] text-on-surface-variant">
                      <span className="w-2.5 h-2.5 rounded-full bg-tertiary-container" /> Delighted
                      NPS
                    </span>
                    <span className="flex items-center gap-1.5 font-metric text-[10px] text-on-surface-variant">
                      <span className="w-2.5 h-2.5 rounded-full bg-secondary" /> Gong Calls
                    </span>
                    <span className="flex items-center gap-1.5 font-metric text-[10px] text-on-surface-variant">
                      <span className="w-2.5 h-2.5 rounded-full bg-inverse-primary" /> App Store
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded font-metric text-[11px] bg-surface-container-low text-on-surface-variant font-medium tabular-nums">
                    Avg {data.avgPerWeek}/wk
                  </span>
                </div>
              </div>

              {/* SVG Chart Area */}
              <div className="relative w-full h-60 pt-2">
                <svg
                  className="w-full h-full overflow-visible"
                  preserveAspectRatio="none"
                  viewBox="0 0 760 210"
                >
                  <defs>
                    <linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.32" />
                      <stop offset="60%" stopColor="#1D4ED8" stopOpacity="0.08" />
                      <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.0" />
                    </linearGradient>
                    <linearGradient id="spikeGradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#BA1A1A" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#BA1A1A" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {[30, 80, 130, 180].map((y) => (
                    <line
                      key={y}
                      stroke="#E2E7FF"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                      x1="0"
                      x2="760"
                      y1={y}
                      y2={y}
                    />
                  ))}

                  {areaPath && <path d={areaPath} fill="url(#areaGradient)" />}
                  {spikeAreaPath && <path d={spikeAreaPath} fill="url(#spikeGradient)" />}
                  {smoothLinePath && (
                    <path
                      d={smoothLinePath}
                      fill="none"
                      stroke="#1D4ED8"
                      strokeLinecap="round"
                      strokeWidth="2.5"
                    />
                  )}

                  {chartPoints.map((pt, idx) => {
                    const isLast = idx === chartPoints.length - 1;
                    const isHovered = hoveredWeekIdx === idx;
                    return (
                      <g
                        key={pt.week}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredWeekIdx(idx)}
                        onMouseLeave={() => setHoveredWeekIdx(null)}
                      >
                        <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                        {isLast ? (
                          <>
                            <circle cx={pt.x} cy={pt.y} fill="#BA1A1A" r="6" />
                            <circle cx={pt.x} cy={pt.y} fill="#FFFFFF" r="2.8" />
                          </>
                        ) : (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            fill="#FFFFFF"
                            r={isHovered ? 5 : 3.5}
                            stroke="#1D4ED8"
                            strokeWidth="2"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Floating Spike / Active Point Callout */}
                {activePoint && (
                  <div className="absolute right-2 top-0 bg-surface-container-lowest shadow-md border border-outline-variant/20 rounded-lg px-3 py-1.5 flex flex-col pointer-events-none">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          activePoint.isSpike ? 'bg-error' : 'bg-primary-container'
                        }`}
                      />
                      <span
                        className={`font-metric text-[10px] font-bold uppercase ${
                          activePoint.isSpike ? 'text-error' : 'text-primary-container'
                        }`}
                      >
                        {activePoint.isSpike ? 'Spike' : activePoint.week} · {activePoint.total}{' '}
                        Signals
                      </span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant">
                      {activePoint.isSpike
                        ? 'SSO Okta Cluster (+78%)'
                        : `ZD ${activePoint.zendesk} · NPS ${activePoint.delighted} · Gong ${activePoint.gong}`}
                    </span>
                  </div>
                )}
              </div>

              {/* X-Axis Labels */}
              <div className="flex items-center justify-between pt-2 font-metric text-[11px] text-on-surface-variant">
                {chartPoints.map((pt) => (
                  <span
                    key={pt.week}
                    className={pt.isSpike ? 'text-error font-bold flex items-center gap-0.5' : ''}
                  >
                    <span>{pt.label}</span>
                    {pt.isSpike && (
                      <span className="material-symbols-outlined text-[14px]">bolt</span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Semantic Sentiment Shift Card */}
            <div className="bg-surface-container-lowest rounded-xl p-5 shadow-xs flex flex-col">
              <div className="flex items-center justify-between pb-2 gap-2">
                <div>
                  <h3 className="font-display text-[18px] font-semibold text-on-surface tracking-tight">
                    Semantic Sentiment Shift
                  </h3>
                  <p className="text-[13px] text-on-surface-variant">
                    Continuous classification across NLP sentiment pipeline
                  </p>
                </div>
                <span className="font-metric text-[12px] text-on-surface-variant font-medium tabular-nums">
                  N={data.totalSignals.toLocaleString()} Total
                </span>
              </div>

              {/* Multi-colored Continuous Bar */}
              <div className="w-full h-4 rounded-full overflow-hidden flex bg-surface-container mt-2 mb-4">
                <button
                  type="button"
                  onClick={() => onFilterBySentiment('POS')}
                  style={{ width: `${data.sentimentBreakdown.positivePct}%` }}
                  title={`Positive: ${data.sentimentBreakdown.positivePct}% (Click to filter Inbox)`}
                  className="h-full bg-tertiary-container hover:opacity-90 transition-opacity cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => onFilterBySentiment('NEU')}
                  style={{ width: `${data.sentimentBreakdown.neutralPct}%` }}
                  title={`Neutral: ${data.sentimentBreakdown.neutralPct}% (Click to filter Inbox)`}
                  className="h-full bg-secondary hover:opacity-90 transition-opacity cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => onFilterBySentiment('NEG')}
                  style={{ width: `${data.sentimentBreakdown.negativePct}%` }}
                  title={`Negative: ${data.sentimentBreakdown.negativePct}% (Click to filter Inbox)`}
                  className="h-full bg-error hover:opacity-90 transition-opacity cursor-pointer"
                />
              </div>

              {/* Sentiment Breakdown Metric Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => onFilterBySentiment('POS')}
                  className="p-3 rounded-lg bg-surface-container-low hover:bg-surface-container text-left flex flex-col transition-colors"
                >
                  <span className="font-metric text-[11px] text-tertiary flex items-center gap-1.5 font-semibold uppercase">
                    <span className="w-2 h-2 rounded-full bg-tertiary-container" />
                    Positive ({data.sentimentBreakdown.positivePct}%)
                  </span>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-metric text-[18px] text-on-surface font-bold tabular-nums">
                      {data.sentimentBreakdown.positiveCount.toLocaleString()}
                    </span>
                    <span className="font-metric text-[11px] text-tertiary font-medium">
                      +{data.sentimentBreakdown.positiveWow}% WoW
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onFilterBySentiment('NEU')}
                  className="p-3 rounded-lg bg-surface-container-low hover:bg-surface-container text-left flex flex-col transition-colors"
                >
                  <span className="font-metric text-[11px] text-secondary flex items-center gap-1.5 font-semibold uppercase">
                    <span className="w-2 h-2 rounded-full bg-secondary" />
                    Neutral ({data.sentimentBreakdown.neutralPct}%)
                  </span>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-metric text-[18px] text-on-surface font-bold tabular-nums">
                      {data.sentimentBreakdown.neutralCount.toLocaleString()}
                    </span>
                    <span className="font-metric text-[11px] text-on-surface-variant font-medium">
                      {data.sentimentBreakdown.neutralWow}% WoW
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onFilterBySentiment('NEG')}
                  className="p-3 rounded-lg bg-surface-container-low hover:bg-surface-container text-left flex flex-col transition-colors"
                >
                  <span className="font-metric text-[11px] text-error flex items-center gap-1.5 font-semibold uppercase">
                    <span className="w-2 h-2 rounded-full bg-error" />
                    Negative ({data.sentimentBreakdown.negativePct}%)
                  </span>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-metric text-[18px] text-on-surface font-bold tabular-nums">
                      {data.sentimentBreakdown.negativeCount.toLocaleString()}
                    </span>
                    <span className="font-metric text-[11px] text-error font-medium">
                      +{data.sentimentBreakdown.negativeWow}% WoW
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column (4 cols): Top Customer Themes */}
          <div className="lg:col-span-4 flex flex-col">
            <div className="bg-surface-container-lowest rounded-xl p-5 shadow-xs flex flex-col h-full">
              <div className="flex items-center justify-between pb-3 gap-2">
                <div>
                  <h3 className="font-display text-[18px] font-semibold text-on-surface tracking-tight">
                    Top Customer Themes
                  </h3>
                  <p className="text-[13px] text-on-surface-variant">Ranked by volume &amp; impact</p>
                </div>
                <button
                  type="button"
                  onClick={onViewAllThemes}
                  className="text-[12px] text-primary-container font-semibold hover:underline flex items-center gap-0.5 whitespace-nowrap shrink-0"
                >
                  <span>View all</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </button>
              </div>

              <div className="flex flex-col gap-3 mt-1 flex-1">
                {data.topThemes.map((theme, idx) => {
                  const isFirst = idx === 0 && theme.statusBadge === 'SPIKING';
                  const isImproving = theme.statusBadge === 'IMPROVING';
                  const maxMentions = Math.max(1, data.topThemes[0]?.mentions || 1);
                  const barWidth = Math.max(16, Math.round((theme.mentions / maxMentions) * 84));

                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onOpenThemeDrawer(theme)}
                      className="p-3.5 rounded-lg bg-surface-container-low hover:bg-surface-container transition-colors flex flex-col gap-2 text-left group"
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded font-metric text-[11px] font-bold flex items-center justify-center shrink-0 ${
                              isFirst
                                ? 'bg-error-container text-error'
                                : isImproving
                                ? 'bg-secondary-fixed text-tertiary'
                                : 'bg-surface-container-high text-on-surface'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="font-display text-[14px] font-semibold text-on-surface group-hover:text-primary-container transition-colors truncate">
                            {theme.name}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full font-metric text-[10px] font-bold shrink-0 ${
                            isFirst
                              ? 'bg-error-container text-on-error-container'
                              : isImproving
                              ? 'bg-secondary-fixed text-tertiary'
                              : 'bg-secondary-fixed text-on-secondary-container'
                          }`}
                        >
                          {theme.deltaPct > 0 ? `+${theme.deltaPct}%` : `${theme.deltaPct}%`}
                        </span>
                      </div>

                      <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isFirst
                              ? 'bg-error'
                              : isImproving
                              ? 'bg-tertiary-container'
                              : idx === 1
                              ? 'bg-secondary'
                              : 'bg-primary-container'
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between font-metric text-[11px] text-on-surface-variant w-full">
                        <span className="tabular-nums">{theme.mentions} mentions</span>
                        <span
                          className={`font-medium ${
                            isFirst
                              ? 'text-error'
                              : isImproving
                              ? 'text-tertiary'
                              : 'text-secondary'
                          }`}
                        >
                          {theme.negPct}% Neg
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Section: Latest Live Verbatim Triage */}
        <section className="bg-surface-container-lowest rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-[18px] font-semibold text-on-surface tracking-tight">
              Latest Verbatims
            </h3>
            <span className="text-[13px] text-on-surface-variant tabular-nums">
              Showing {visibleVerbatims.length} of {data.totalSignals.toLocaleString()} signals
            </span>
          </div>

          <div className="flex flex-col divide-y divide-outline-variant/20">
            {visibleVerbatims.map((sig, idx) => {
              const scoreText = `${sig.sentimentScore > 0 ? '+' : ''}${sig.sentimentScore.toFixed(
                2
              )} ${sig.sentiment}`;
              const badgeCls =
                sig.sentiment === 'NEG'
                  ? 'bg-error-container text-on-error-container'
                  : sig.sentiment === 'POS'
                  ? 'bg-secondary-fixed text-tertiary'
                  : 'bg-surface-container text-on-surface-variant';

              return (
                <article
                  key={sig.id}
                  onClick={() => onOpenSignalDrawer(sig)}
                  className="p-5 hover:bg-surface-container-low/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <Avatar
                      src={sig.avatarUrl}
                      name={sig.authorName}
                      initials={sig.initials}
                      tone={idx === 0 ? 'primary' : idx === 1 ? 'secondary' : 'neutral'}
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-[14px] font-bold text-on-surface">
                          {sig.authorName}
                        </span>
                        <span className="text-on-surface-variant text-[12px]">·</span>
                        <span className="text-[12px] text-on-surface-variant font-medium">
                          {sig.company}
                        </span>
                        <span className="font-metric text-[11px] text-on-surface-variant">
                          {sig.channelLabel} · {sig.relativeTime}
                        </span>
                      </div>
                      <blockquote className="text-[14px] text-on-surface leading-relaxed">
                        “{sig.content}”
                      </blockquote>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
                    <span
                      className={`px-2.5 py-1 rounded-full font-metric text-[11px] font-bold ${badgeCls}`}
                    >
                      {scoreText}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="px-5 py-3 bg-surface-container-low flex items-center justify-between">
            <span className="font-metric text-[11px] text-on-surface-variant tabular-nums">
              Page {safePage} of {totalPages} ({verbatims.length} loaded)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setVerbatimPage((p) => Math.max(1, p - 1))}
                className="h-8 px-3 rounded-lg bg-surface-container-lowest hover:bg-surface-container text-on-surface text-[12px] font-medium transition-colors shadow-xs disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setVerbatimPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 px-3 rounded-lg bg-surface-container-lowest hover:bg-surface-container text-on-surface text-[12px] font-medium transition-colors shadow-xs disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
