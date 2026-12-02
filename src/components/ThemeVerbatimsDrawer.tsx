import { useEffect, useMemo, useState } from 'react';
import type { FeedbackSignal, Role, ThemeCluster } from '../types/loop';
import { Avatar } from './Avatar';

interface ThemeVerbatimsDrawerProps {
  theme: ThemeCluster | null;
  signals: FeedbackSignal[];
  userRole: Role;
  onClose: () => void;
  onSelectSignal: (signal: FeedbackSignal) => void;
  onBatchTriage: (themeId: string) => Promise<void>;
}

type QuickFilter = 'all' | 'negative' | 'enterprise' | 'zendesk';

function renderHighlightedQuote(content: string, phrase?: string) {
  if (!phrase) return <>“{content}”</>;
  const idx = content.toLowerCase().indexOf(phrase.toLowerCase());
  if (idx === -1) return <>“{content}”</>;

  const before = content.slice(0, idx);
  const match = content.slice(idx, idx + phrase.length);
  const after = content.slice(idx + phrase.length);

  return (
    <>
      “{before}
      <mark className="bg-error-container text-on-error-container px-1 py-0.5 rounded font-medium">
        {match}
      </mark>
      {after}”
    </>
  );
}

export function ThemeVerbatimsDrawer({
  theme,
  signals,
  userRole,
  onClose,
  onSelectSignal,
  onBatchTriage,
}: ThemeVerbatimsDrawerProps) {
  const [filter, setFilter] = useState<QuickFilter>('all');
  const [triaging, setTriaging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setFilter('all');
    setErrorMsg(null);
  }, [theme?.id]);

  useEffect(() => {
    if (!theme) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [theme, onClose]);

  const themeSignals = useMemo(() => {
    if (!theme) return [];
    return signals.filter((s) => s.themeId === theme.id);
  }, [signals, theme]);

  const filteredSignals = useMemo(() => {
    if (filter === 'negative') return themeSignals.filter((s) => s.sentiment === 'NEG');
    if (filter === 'enterprise')
      return themeSignals.filter(
        (s) => s.customerTier === 'Enterprise Priority' || s.customerTier === 'Tier 1'
      );
    if (filter === 'zendesk') return themeSignals.filter((s) => s.channel === 'zendesk');
    return themeSignals;
  }, [themeSignals, filter]);

  if (!theme) return null;

  const negCount = themeSignals.filter((s) => s.sentiment === 'NEG').length;
  const enterpriseCount = themeSignals.filter(
    (s) => s.customerTier === 'Enterprise Priority' || s.customerTier === 'Tier 1'
  ).length;
  const zendeskCount = themeSignals.filter((s) => s.channel === 'zendesk').length;

  const handleBatchTriage = async () => {
    setTriaging(true);
    setErrorMsg(null);
    try {
      await onBatchTriage(theme.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Batch triage failed.');
    } finally {
      setTriaging(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-sm flex items-end md:items-stretch md:justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Customer Verbatims: ${theme.name}`}
    >
      <div
        className="w-full md:max-w-[540px] max-h-[88vh] md:max-h-full bg-surface-container-lowest rounded-t-2xl md:rounded-t-none md:rounded-l-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet Handle on mobile */}
        <div className="w-full flex items-center justify-center pt-3 pb-1 md:hidden">
          <div className="w-10 h-1.5 rounded-full bg-outline-variant" />
        </div>

        {/* Drawer Header */}
        <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-outline-variant/20">
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`px-2 py-0.5 rounded-full font-metric text-[10px] font-bold uppercase ${
                  theme.statusBadge === 'SPIKING'
                    ? 'bg-error-container text-on-error-container'
                    : theme.statusBadge === 'IMPROVING'
                    ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                    : 'bg-secondary-container text-on-secondary-container'
                }`}
              >
                {theme.statusBadge === 'SPIKING' ? 'CRITICAL SIGNAL' : theme.statusBadge}
              </span>
              <span className="font-metric text-[11px] text-secondary uppercase">
                {theme.mentions} Raw Quotes
              </span>
            </div>
            <h2 className="font-display text-[18px] font-bold text-on-surface leading-tight">
              Customer Verbatims: {theme.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verbatim drawer"
            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary hover:text-on-surface transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Quick Filter Chips */}
        <div className="px-5 py-3 flex gap-2 overflow-x-auto no-scrollbar border-b border-outline-variant/15">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-full font-metric text-[11px] font-semibold shrink-0 transition-colors whitespace-nowrap ${
              filter === 'all'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
            }`}
          >
            All ({themeSignals.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('negative')}
            className={`px-3 py-1.5 rounded-full font-metric text-[11px] font-semibold shrink-0 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              filter === 'negative'
                ? 'bg-error text-on-error'
                : 'bg-error-container text-on-error-container hover:opacity-90'
            }`}
          >
            Negative Only ({negCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('enterprise')}
            className={`px-3 py-1.5 rounded-full font-metric text-[11px] font-medium shrink-0 transition-colors whitespace-nowrap ${
              filter === 'enterprise'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
            }`}
          >
            Enterprise Tier ({enterpriseCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('zendesk')}
            className={`px-3 py-1.5 rounded-full font-metric text-[11px] font-medium shrink-0 transition-colors whitespace-nowrap ${
              filter === 'zendesk'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
            }`}
          >
            Zendesk Sync ({zendeskCount})
          </button>
        </div>

        {/* Scrollable Verbatim Cards */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {filteredSignals.length === 0 ? (
            <div className="py-12 text-center text-secondary text-[14px]">
              No verbatims match this filter yet.
            </div>
          ) : (
            filteredSignals.map((sig) => {
              const normalizedScore = ((sig.sentimentScore + 1) / 2).toFixed(2);
              return (
                <article
                  key={sig.id}
                  onClick={() => onSelectSignal(sig)}
                  className="p-4 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        src={sig.avatarUrl}
                        name={sig.authorName}
                        initials={sig.initials}
                        size="sm"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="text-[14px] font-semibold text-on-surface truncate">
                          {sig.authorName}
                        </span>
                        <span className="font-metric text-[10px] text-secondary truncate">
                          {sig.company} · {sig.customerTier}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full font-metric text-[11px] font-bold shrink-0 ${
                        sig.sentiment === 'NEG'
                          ? 'bg-error-container text-on-error-container'
                          : sig.sentiment === 'POS'
                          ? 'bg-secondary-fixed text-tertiary'
                          : 'bg-surface-container-high text-on-surface-variant'
                      }`}
                    >
                      {normalizedScore} SCORE
                    </span>
                  </div>

                  <p className="text-[14px] text-on-surface leading-relaxed pt-0.5">
                    {renderHighlightedQuote(sig.content, sig.highlightPhrase)}
                  </p>

                  <div className="flex items-center justify-between text-secondary pt-1 font-metric text-[10px] uppercase">
                    <span>VIA {sig.sourceRef}</span>
                    <span>
                      {sig.relativeTime} · {sig.status}
                    </span>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {errorMsg && (
          <div className="mx-5 mb-2 p-2.5 rounded-lg bg-error-container text-on-error-container text-[12px]">
            {errorMsg}
          </div>
        )}

        {/* Drawer Fixed Bottom Bar */}
        <div className="p-4 bg-surface-container-lowest border-t border-outline-variant/20 flex items-center justify-between gap-3 pb-safe">
          <button
            type="button"
            disabled={triaging}
            onClick={handleBatchTriage}
            className="w-full h-11 px-4 rounded-lg bg-primary hover:bg-on-primary-fixed-variant text-on-primary text-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">done_all</span>
            <span>
              {triaging
                ? 'Marking Reviewed...'
                : userRole === 'VIEWER'
                ? `Batch Triage (${theme.mentions}) · Read-Only`
                : `Batch Triage (${theme.mentions})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
