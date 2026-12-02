import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ChannelId, SentimentLabel, ThemeCluster } from '../types/loop';

interface AddSignalModalProps {
  isOpen: boolean;
  themes: ThemeCluster[];
  onClose: () => void;
  onCreateSingle: (payload: {
    content: string;
    channel: ChannelId;
    authorName: string;
    company: string;
    customerTier: 'Tier 1' | 'Tier 2' | 'Enterprise Priority' | 'Growth';
    runAi: boolean;
    manualSentiment: SentimentLabel;
    manualThemeId: string;
  }) => Promise<{ aiError: string | null }>;
  onUploadCsv: (csvText: string) => Promise<{ imported: number; failed: number; errors: string[] }>;
}

const SAMPLE_CSV = `content,channel,customer_label,created_at
"Onboarding took forever — I couldn't figure out how to invite my team.",zendesk,Vanguard Ops,2026-12-01
"The new dashboard is gorgeous and finally fast. Huge improvement.",appstore,Linear Labs,2026-12-01
"Billing page keeps timing out when I try to download an invoice.",zendesk,Kite Fintech,2026-12-01`;

export function AddSignalModal({
  isOpen,
  themes,
  onClose,
  onCreateSingle,
  onUploadCsv,
}: AddSignalModalProps) {
  const [mode, setMode] = useState<'single' | 'csv'>('single');
  const [authorName, setAuthorName] = useState('');
  const [company, setCompany] = useState('');
  const [channel, setChannel] = useState<ChannelId>('zendesk');
  const [customerTier, setCustomerTier] = useState<
    'Tier 1' | 'Tier 2' | 'Enterprise Priority' | 'Growth'
  >('Enterprise Priority');
  const [content, setContent] = useState('');
  const [runAi, setRunAi] = useState(true);
  const [manualSentiment, setManualSentiment] = useState<SentimentLabel>('NEG');
  const [manualThemeId, setManualThemeId] = useState(themes[0]?.id || '');

  const [csvText, setCsvText] = useState('');
  const [csvSummary, setCsvSummary] = useState<{
    imported: number;
    failed: number;
    errors: string[];
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setCsvSummary(null);
    if (!manualThemeId && themes[0]?.id) {
      setManualThemeId(themes[0].id);
    }
  }, [isOpen, themes, manualThemeId]);

  if (!isOpen) return null;

  const handleSingleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (content.trim().length < 5) {
      setErrorMsg('Please enter at least 5 characters for the customer feedback quote.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await onCreateSingle({
        content: content.trim(),
        channel,
        authorName: authorName.trim() || 'Alex Rivera',
        company: company.trim() || 'Enterprise Account',
        customerTier,
        runAi,
        manualSentiment,
        manualThemeId: manualThemeId || themes[0]?.id || 'general',
      });
      setAuthorName('');
      setCompany('');
      setContent('');
      if (res.aiError) {
        setErrorMsg(`Signal saved, but AI auto-classification returned an error: ${res.aiError}`);
      } else {
        onClose();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to ingest signal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCsvFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleCsvSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) {
      setErrorMsg('Paste CSV rows or select a .csv file first.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const summary = await onUploadCsv(csvText);
      setCsvSummary(summary);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'CSV import failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add Customer Signal"
    >
      <div
        className="w-full max-w-xl bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between">
          <div>
            <h2 className="font-display text-[18px] font-bold text-on-surface">
              Ingest Customer Signal
            </h2>
            <p className="text-[13px] text-secondary">
              Add a single verbatim or bulk import via CSV into the active workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-surface-container-low rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('single');
                setErrorMsg(null);
              }}
              className={`py-2 px-3 rounded-md text-[13px] font-semibold transition-all whitespace-nowrap ${
                mode === 'single'
                  ? 'bg-surface-container-lowest text-primary shadow-xs'
                  : 'text-secondary hover:text-on-surface'
              }`}
            >
              Single Entry
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('csv');
                setErrorMsg(null);
              }}
              className={`py-2 px-3 rounded-md text-[13px] font-semibold transition-all whitespace-nowrap ${
                mode === 'csv'
                  ? 'bg-surface-container-lowest text-primary shadow-xs'
                  : 'text-secondary hover:text-on-surface'
              }`}
            >
              CSV Bulk Upload
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto">
          {mode === 'single' ? (
            <form onSubmit={handleSingleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Jordan Blake"
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px] text-on-surface focus:outline-none focus:border-primary-container"
                  />
                </div>
                <div>
                  <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                    Company / Account
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Stripe"
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px] text-on-surface focus:outline-none focus:border-primary-container"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                    Source Channel
                  </label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as ChannelId)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px] text-on-surface focus:outline-none focus:border-primary-container"
                  >
                    <option value="zendesk">Zendesk Support</option>
                    <option value="gong">Gong Call</option>
                    <option value="delighted">Delighted NPS</option>
                    <option value="appstore">App Store</option>
                  </select>
                </div>
                <div>
                  <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                    Account Tier
                  </label>
                  <select
                    value={customerTier}
                    onChange={(e) =>
                      setCustomerTier(
                        e.target.value as
                          | 'Tier 1'
                          | 'Tier 2'
                          | 'Enterprise Priority'
                          | 'Growth'
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px] text-on-surface focus:outline-none focus:border-primary-container"
                  >
                    <option value="Enterprise Priority">Enterprise Priority</option>
                    <option value="Tier 1">Tier 1</option>
                    <option value="Tier 2">Tier 2</option>
                    <option value="Growth">Growth</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                  Feedback Verbatim *
                </label>
                <textarea
                  rows={3}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste customer ticket, review, NPS comment, or call excerpt..."
                  className="w-full p-3 rounded-lg bg-surface-container-low border border-outline-variant/30 text-[14px] text-on-surface focus:outline-none focus:border-primary-container resize-none"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    auto_awesome
                  </span>
                  <div>
                    <div className="text-[13px] font-semibold text-on-surface">
                      Auto-classify with Gemini AI
                    </div>
                    <div className="text-[12px] text-secondary">
                      Extracts sentiment score, theme cluster, rationale, and entity tokens
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={runAi}
                  onChange={(e) => setRunAi(e.target.checked)}
                  className="w-4 h-4 accent-primary-container"
                />
              </label>

              {!runAi && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-surface-container-low">
                  <div>
                    <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                      Manual Sentiment
                    </label>
                    <select
                      value={manualSentiment}
                      onChange={(e) => setManualSentiment(e.target.value as SentimentLabel)}
                      className="w-full h-9 px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-[13px]"
                    >
                      <option value="NEG">Negative</option>
                      <option value="NEU">Neutral</option>
                      <option value="POS">Positive</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-metric text-[11px] uppercase text-secondary mb-1">
                      Theme Cluster
                    </label>
                    <select
                      value={manualThemeId}
                      onChange={(e) => setManualThemeId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-[13px]"
                    >
                      {themes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-error-container text-on-error-container text-[13px]">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-lg text-[13px] font-medium text-secondary hover:bg-surface-container-low"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 px-5 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-[13px] font-semibold flex items-center gap-1.5 shadow-sm disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  <span>{submitting ? 'Ingesting...' : 'Ingest Signal'}</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCsvSubmit} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] text-secondary">
                  Required column: <code className="font-metric text-on-surface">content</code>{' '}
                  (optional: <code className="font-metric">channel</code>,{' '}
                  <code className="font-metric">customer_label</code>)
                </span>
                <button
                  type="button"
                  onClick={() => setCsvText(SAMPLE_CSV)}
                  className="text-[12px] font-semibold text-primary hover:underline shrink-0"
                >
                  Load sample CSV
                </button>
              </div>

              <label className="flex items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-outline-variant bg-surface-container-low hover:bg-surface-container cursor-pointer transition-colors">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  upload_file
                </span>
                <span className="text-[13px] font-medium text-on-surface">
                  Choose a .csv file or paste rows below
                </span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFile}
                  className="hidden"
                />
              </label>

              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={SAMPLE_CSV}
                className="w-full p-3 rounded-lg bg-surface-container-low border border-outline-variant/30 font-metric text-[12px] text-on-surface focus:outline-none focus:border-primary-container"
              />

              {csvSummary && (
                <div className="p-3.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed text-[13px] space-y-1">
                  <div className="font-semibold">
                    Import Complete: {csvSummary.imported} imported · {csvSummary.failed} failed
                  </div>
                  {csvSummary.errors.length > 0 && (
                    <ul className="text-[12px] text-error list-disc pl-4">
                      {csvSummary.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-error-container text-on-error-container text-[13px]">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-lg text-[13px] font-medium text-secondary hover:bg-surface-container-low"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 px-5 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-[13px] font-semibold flex items-center gap-1.5 shadow-sm disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[16px]">publish</span>
                  <span>{submitting ? 'Importing...' : 'Import CSV Rows'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
