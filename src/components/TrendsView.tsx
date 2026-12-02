import { useMemo, useState } from 'react';
import type { ThemeCluster } from '../types/loop';

interface TrendsViewProps {
  themes: ThemeCluster[];
  totalMentions: number;
  sort: 'severity' | 'volume' | 'velocity';
  onSortChange: (sort: 'severity' | 'volume' | 'velocity') => void;
  onInspectTheme: (theme: ThemeCluster) => void;
}

export function TrendsView({
  themes,
  totalMentions,
  sort,
  onSortChange,
  onInspectTheme,
}: TrendsViewProps) {
  const [hiddenSeries, setHiddenSeries] = useState<Record<string, boolean>>({});
  const [hoveredWeek, setHoveredWeek] = useState<number | null>(null);

  const toggleSeries = (id: string) => {
    setHiddenSeries((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const chartThemes = useMemo(() => themes.slice(0, 4), [themes]);

  const maxSeriesValue = useMemo(() => {
    const vals = chartThemes
      .filter((t) => !hiddenSeries[t.id])
      .flatMap((t) => t.weeklySeries);
    return Math.max(20, ...vals);
  }, [chartThemes, hiddenSeries]);

  const buildPolyline = (series: number[]) => {
    const pts = series.map((val, idx) => {
      const x = (idx / Math.max(1, series.length - 1)) * 320;
      const y = 100 - (val / maxSeriesValue) * 86;
      return { x, y, val };
    });
    const path = pts
      .map((p, i) => {
        if (i === 0) return `M ${p.x},${p.y}`;
        const prev = pts[i - 1];
        const cx = (prev.x + p.x) / 2;
        return `C ${cx},${prev.y} ${cx},${p.y} ${p.x},${p.y}`;
      })
      .join(' ');
    const area = `${path} L 320,110 L 0,110 Z`;
    return { pts, path, area };
  };

  const spikingTheme = themes.find((t) => t.statusBadge === 'SPIKING');

  return (
    <div className="px-4 lg:px-6 pb-12 max-w-[1400px] w-full mx-auto flex flex-col">
      {/* Top Command & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex flex-col min-w-0">
          <h2 className="font-display text-[22px] text-on-surface font-bold tracking-tight">
            Theme Clusters
          </h2>
          <p className="text-[13px] text-secondary tabular-nums">
            {totalMentions.toLocaleString()} signals · {themes.length} clusters
          </p>
        </div>
        <div className="flex items-center gap-2 bg-surface-container-lowest px-3 py-1.5 rounded-lg shadow-xs">
          <span className="material-symbols-outlined text-[16px] text-secondary">tune</span>
          <span className="font-metric text-[11px] text-secondary uppercase">Sort:</span>
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as 'severity' | 'volume' | 'velocity')}
            className="bg-transparent font-metric text-[11px] font-semibold text-on-surface uppercase focus:outline-none cursor-pointer"
          >
            <option value="severity">Severity</option>
            <option value="volume">Volume</option>
            <option value="velocity">Velocity</option>
          </select>
        </div>
      </div>

      {/* Multi-series Trend Chart Tile */}
      <section className="w-full bg-surface-container-lowest rounded-xl p-4 md:p-5 shadow-xs mb-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">ssid_chart</span>
            <h3 className="font-display text-[16px] text-on-surface font-semibold">
              Volume Trajectory
            </h3>
          </div>
          {spikingTheme && (
            <div className="flex items-center gap-1.5 bg-error-container/60 px-2.5 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-error" />
              <span className="font-metric text-[11px] text-on-error-container font-semibold uppercase">
                {spikingTheme.shortName} SPIKE DETECTED
              </span>
            </div>
          )}
        </div>

        {/* Chart SVG Container */}
        <div className="relative w-full h-52 bg-surface-container-low rounded-lg p-3 flex flex-col justify-between overflow-hidden">
          <div className="absolute inset-0 flex flex-col justify-between p-4 pointer-events-none opacity-40">
            <div className="w-full border-t border-dashed border-outline-variant" />
            <div className="w-full border-t border-dashed border-outline-variant" />
            <div className="w-full border-t border-dashed border-outline-variant" />
          </div>

          <svg
            className="w-full h-36 overflow-visible relative z-10"
            preserveAspectRatio="none"
            viewBox="0 0 320 110"
          >
            <defs>
              <linearGradient id="trendSpikeGrad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#ba1a1a" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#ba1a1a" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {chartThemes.map((t, idx) => {
              if (hiddenSeries[t.id]) return null;
              const { pts, path, area } = buildPolyline(t.weeklySeries);
              const stroke = t.color || '#1d4ed8';
              const isDashed = idx === 1 || idx === 3;
              const lastPt = pts[pts.length - 1];

              return (
                <g key={t.id}>
                  {idx === 0 && <path d={area} fill="url(#trendSpikeGrad)" />}
                  <path
                    d={path}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={idx === 0 ? 2.5 : 2}
                    strokeDasharray={isDashed ? '3,3' : undefined}
                    strokeLinecap="round"
                  />
                  {idx === 0 && lastPt && (
                    <circle cx={lastPt.x} cy={lastPt.y} fill={stroke} r="4" />
                  )}
                  {hoveredWeek !== null && pts[hoveredWeek] && (
                    <circle
                      cx={pts[hoveredWeek].x}
                      cy={pts[hoveredWeek].y}
                      r="3"
                      fill="#ffffff"
                      stroke={stroke}
                      strokeWidth="2"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* Time Axis Labels (interactive hover) */}
          <div className="flex justify-between items-center z-10 pt-1 text-secondary font-metric text-[11px]">
            {['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8 (NOW)'].map((lbl, idx) => (
              <button
                key={lbl}
                type="button"
                onMouseEnter={() => setHoveredWeek(idx)}
                onMouseLeave={() => setHoveredWeek(null)}
                className={`transition-colors ${
                  idx === 7 || hoveredWeek === idx
                    ? 'text-on-surface font-bold'
                    : 'text-secondary hover:text-on-surface'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Series Legend Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
          {chartThemes.map((t) => {
            const isHidden = Boolean(hiddenSeries[t.id]);
            const weekVal = hoveredWeek !== null ? t.weeklySeries[hoveredWeek] : null;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleSeries(t.id)}
                className={`flex items-center gap-2 p-2 rounded-lg bg-surface-container-low hover:bg-surface-container transition-all text-left min-w-0 ${
                  isHidden ? 'opacity-45' : ''
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: t.color }}
                />
                <span className="text-[13px] text-on-surface truncate font-medium">
                  {t.shortName}
                </span>
                <span
                  className={`font-metric text-[11px] ml-auto shrink-0 font-semibold ${
                    t.deltaPct > 10
                      ? 'text-error'
                      : t.deltaPct < 0
                      ? 'text-tertiary-container'
                      : 'text-secondary'
                  }`}
                >
                  {weekVal !== null
                    ? `${weekVal} sigs`
                    : `${t.deltaPct > 0 ? '+' : ''}${t.deltaPct}%`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Ranked Clusters Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-[17px] text-on-surface font-bold">
            Ranked Theme Clusters
          </h3>
          <span className="w-5 h-5 rounded-full bg-surface-container-high text-secondary flex items-center justify-center font-metric text-[10px] font-semibold">
            {themes.length}
          </span>
        </div>
        <span className="font-metric text-[11px] text-secondary uppercase">
          SORT: {sort.toUpperCase()}
        </span>
      </div>

      {/* Theme Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {themes.map((theme) => {
          const isSpiking = theme.statusBadge === 'SPIKING';
          const isImproving = theme.statusBadge === 'IMPROVING';

          return (
            <div
              key={theme.id}
              onClick={() => onInspectTheme(theme)}
              className="bg-surface-container-lowest rounded-xl p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col gap-3.5 cursor-pointer border border-outline-variant/15"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-metric text-[10px] font-bold flex items-center gap-1 ${
                        isSpiking
                          ? 'bg-error-container text-on-error-container'
                          : isImproving
                          ? 'bg-tertiary-container text-on-tertiary'
                          : 'bg-surface-container text-secondary'
                      }`}
                    >
                      {isSpiking && <span className="material-symbols-outlined text-[13px]">bolt</span>}
                      {isImproving && (
                        <span className="material-symbols-outlined text-[13px]">trending_down</span>
                      )}
                      {theme.statusBadge}{' '}
                      {theme.deltaPct > 0 ? `+${theme.deltaPct}%` : `${theme.deltaPct}%`} WoW
                    </span>
                  </div>
                  <h4 className="font-display text-[16px] text-on-surface font-bold tracking-tight">
                    {theme.name}
                  </h4>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`font-metric text-[22px] font-bold tabular-nums ${
                      isImproving ? 'text-tertiary-container' : 'text-on-surface'
                    }`}
                  >
                    {theme.mentions}
                  </div>
                  <div className="font-metric text-[10px] text-secondary uppercase">MENTIONS</div>
                </div>
              </div>

              {/* Sentiment Distribution Split Bar */}
              <div className="flex flex-col gap-1.5">
                <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden flex">
                  <div className="h-full bg-tertiary-container" style={{ width: `${theme.posPct}%` }} />
                  <div
                    className="h-full bg-secondary-fixed-dim"
                    style={{ width: `${theme.neuPct}%` }}
                  />
                  <div className="h-full bg-error" style={{ width: `${theme.negPct}%` }} />
                </div>
                <div className="flex justify-between items-center font-metric text-[10px] text-secondary">
                  <span className="text-tertiary-container font-medium">{theme.posPct}% POS</span>
                  <span>{theme.neuPct}% NEU</span>
                  <span className="text-error font-semibold">{theme.negPct}% NEG</span>
                </div>
              </div>

              <p className="text-[13px] text-on-surface-variant leading-relaxed">
                {theme.description}
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectTheme(theme);
                }}
                className={`mt-auto w-full h-10 px-4 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  isSpiking
                    ? 'bg-primary text-on-primary shadow-xs hover:bg-on-primary-fixed-variant'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">format_quote</span>
                <span>Inspect {theme.mentions} Verbatims</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
