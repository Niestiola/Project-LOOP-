import { useEffect, useState } from 'react';
import type { FeedbackSignal, Role, SignalStatus } from '../types/loop';
import { Avatar } from './Avatar';

interface SignalDetailDrawerProps {
  signal: FeedbackSignal | null;
  userRole: Role;
  onClose: () => void;
  onStatusChange: (signalId: string, status: SignalStatus) => Promise<void>;
  onReclassify: (signalId: string) => Promise<void>;
}

export function SignalDetailDrawer({
  signal,
  userRole,
  onClose,
  onStatusChange,
  onReclassify,
}: SignalDetailDrawerProps) {
  const [reclassifying, setReclassifying] = useState(false);
  const [reclassifySuccess, setReclassifySuccess] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<SignalStatus | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    setReclassifySuccess(false);
  }, [signal?.id]);

  useEffect(() => {
    if (!signal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [signal, onClose]);

  if (!signal) return null;

  const isViewer = userRole === 'VIEWER';

  const handleReclassify = async () => {
    setReclassifying(true);
    setErrorMsg(null);
    setReclassifySuccess(false);
    try {
      await onReclassify(signal.id);
      setReclassifySuccess(true);
      setTimeout(() => setReclassifySuccess(false), 2600);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to re-classify signal.');
    } finally {
      setReclassifying(false);
    }
  };

  const handleStatus = async (status: SignalStatus) => {
    if (status === signal.status) return;
    setUpdatingStatus(status);
    setErrorMsg(null);
    try {
      await onStatusChange(signal.id, status);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const scoreLabel = `${signal.sentimentScore > 0 ? '+' : ''}${signal.sentimentScore.toFixed(2)}`;
  const sentimentBadgeClass =
    signal.sentiment === 'NEG'
      ? 'bg-error-container text-on-error-container'
      : signal.sentiment === 'POS'
      ? 'bg-secondary-fixed text-tertiary'
      : 'bg-surface-container text-on-surface-variant';

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-xs flex items-end md:items-stretch md:justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Signal AI Diagnostics"
    >
      <div
        className="w-full md:max-w-[480px] max-h-[88vh] md:max-h-full overflow-y-auto bg-surface-container-lowest rounded-t-2xl md:rounded-t-none md:rounded-l-2xl p-5 md:p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on mobile */}
        <div className="w-12 h-1 bg-outline-variant rounded-full mx-auto -mt-1 md:hidden" />

        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-metric text-[11px] font-semibold uppercase tracking-wider">
              LOOP AI Diagnostics
            </span>
            <span className="font-metric text-[11px] text-secondary font-semibold">
              {signal.code}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diagnostics drawer"
            className="w-8 h-8 flex items-center justify-center rounded-full bg-surface-container text-secondary hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* User Meta Header */}
        <div className="flex items-center gap-3 bg-surface-container-low p-3.5 rounded-xl">
          <Avatar
            src={signal.avatarUrl}
            name={signal.authorName}
            initials={signal.initials}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display text-[15px] font-semibold text-on-surface truncate">
                {signal.authorName} ({signal.company})
              </span>
              <span
                className={`font-metric text-[11px] px-2 py-0.5 rounded font-bold ${sentimentBadgeClass}`}
              >
                {scoreLabel} {signal.sentiment}
              </span>
            </div>
            <p className="font-metric text-[11px] text-secondary mt-0.5 truncate">
              {signal.sourceRef} · Tier: {signal.customerTier}
            </p>
          </div>
        </div>

        {/* Raw Customer Quote */}
        <div className="flex flex-col gap-1.5">
          <span className="font-metric text-[11px] font-semibold uppercase tracking-wider text-secondary">
            Raw Customer Quote
          </span>
          <blockquote className="bg-surface-container p-4 rounded-xl text-[14px] leading-relaxed text-on-surface italic">
            “{signal.content}”
          </blockquote>
        </div>

        {/* Workflow Status Controls */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="font-metric text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Triage Workflow
            </span>
            {isViewer && (
              <span className="text-[11px] text-secondary font-medium">
                Read-only (Viewer)
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-surface-container-low rounded-lg">
            {(['NEW', 'REVIEWED', 'ACTIONED'] as SignalStatus[]).map((st) => {
              const active = signal.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={updatingStatus !== null}
                  onClick={() => handleStatus(st)}
                  className={`py-2 px-3 rounded-md font-metric text-[11px] font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-primary-container text-on-primary shadow-xs'
                      : 'text-secondary hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {updatingStatus === st ? 'Saving...' : st}
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Extraction Rationale */}
        <div className="bg-surface-container-low p-4 rounded-xl flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[18px]">
                auto_awesome
              </span>
              <span className="font-metric text-[11px] uppercase tracking-wider text-primary font-semibold">
                Extraction Rationale
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-surface-container-lowest px-2.5 py-1 rounded shadow-xs">
              <span className="font-metric text-[10px] uppercase text-secondary">
                Confidence:
              </span>
              <span className="font-metric text-[13px] font-bold text-tertiary">
                {signal.confidence.toFixed(1)}%
              </span>
            </div>
          </div>

          <p className="text-[13px] text-on-surface leading-relaxed">
            Classified as <strong className="font-semibold">{signal.themeName}</strong> —{' '}
            {signal.rationale}
          </p>

          <div className="pt-1 flex flex-wrap gap-1.5">
            <span className="font-metric text-[10px] bg-surface-container px-2 py-1 rounded text-on-surface-variant font-medium">
              Area: {signal.featureArea}
            </span>
            {signal.entities.map((ent, idx) => (
              <span
                key={idx}
                className="font-metric text-[10px] bg-surface-container px-2 py-1 rounded text-on-surface-variant font-medium"
              >
                {ent.label}: {ent.value}
              </span>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-error-container text-on-error-container text-[13px] flex items-start gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Reclassify CTA */}
        <div className="pt-1 mt-auto pb-safe">
          <button
            type="button"
            disabled={reclassifying}
            onClick={handleReclassify}
            className={`w-full h-11 rounded-lg font-medium text-[14px] flex items-center justify-center gap-2 shadow-sm transition-all ${
              reclassifySuccess
                ? 'bg-tertiary-container text-on-tertiary'
                : 'bg-primary hover:bg-on-primary-fixed-variant text-on-primary'
            } ${reclassifying ? 'opacity-75 cursor-wait' : ''}`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {reclassifySuccess ? 'check_circle' : 'psychology'}
            </span>
            <span>
              {reclassifying
                ? 'Analyzing with Gemini...'
                : reclassifySuccess
                ? `Classification Updated (${signal.confidence.toFixed(1)}%)`
                : 'Re-classify with AI'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
