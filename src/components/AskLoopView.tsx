import { useState, type FormEvent } from 'react';
import type { AskLoopResponse, FeedbackSignal } from '../types/loop';

interface AskLoopViewProps {
  onAsk: (question: string) => Promise<AskLoopResponse>;
  onSelectCitationSignal: (signalId: string) => void;
  signals: FeedbackSignal[];
}

const SUGGESTED_QUESTIONS = [
  'What are enterprise customers saying about SSO & Okta?',
  'Why are billing and invoice PDF exports failing?',
  'Which product improvements drove positive sentiment this month?',
  'What is causing drop-off during customer onboarding?',
];

export function AskLoopView({ onAsk, onSelectCitationSignal, signals }: AskLoopViewProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<AskLoopResponse[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 3) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await onAsk(trimmed);
      setHistory((prev) => [result, ...prev]);
      setQuestion('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to answer question.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runQuestion(question);
  };

  return (
    <div className="px-4 lg:px-6 py-6 max-w-[1200px] w-full mx-auto flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[22px] md:text-[24px] font-bold text-on-surface tracking-tight">
            Ask LOOP
          </h2>
          <p className="text-[14px] text-secondary">
            Ask plain-English questions across {signals.length} workspace signals. Every answer is
            strictly grounded in retrieved customer quotes.
          </p>
        </div>
      </div>

      {/* Query Box */}
      <section className="bg-surface-container-lowest rounded-xl p-5 shadow-xs space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 flex items-center">
            <span className="material-symbols-outlined absolute left-3.5 text-primary text-[20px] pointer-events-none">
              psychology
            </span>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask anything about customer feedback, pain points, or sentiment..."
              className="w-full h-11 pl-11 pr-4 rounded-xl bg-surface-container-low border border-outline-variant/30 text-[14px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary-container focus:bg-surface-container-lowest"
            />
          </div>
          <button
            type="submit"
            disabled={loading || question.trim().length < 3}
            className="h-11 px-5 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-[13px] font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
            <span>{loading ? 'Retrieving & Synthesizing...' : 'Ask LOOP'}</span>
          </button>
        </form>

        {/* Starter Prompts */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-metric text-[11px] text-secondary uppercase">Try asking:</span>
          {SUGGESTED_QUESTIONS.map((sq) => (
            <button
              key={sq}
              type="button"
              disabled={loading}
              onClick={() => {
                setQuestion(sq);
                void runQuestion(sq);
              }}
              className="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-[12px] text-on-surface font-medium transition-colors text-left"
            >
              {sq}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-[13px] flex items-start gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
            <span>{errorMsg}</span>
          </div>
        )}
      </section>

      {/* Answers Feed */}
      {history.length === 0 && !loading ? (
        <div className="bg-surface-container-lowest rounded-xl p-10 text-center shadow-xs flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[34px] text-primary">
            manage_search
          </span>
          <h3 className="font-display text-[16px] font-semibold text-on-surface">
            Retrieval-Grounded Feedback Q&amp;A
          </h3>
          <p className="text-[13px] text-secondary max-w-lg">
            Select a starter prompt above or type your own question. LOOP retrieves the most
            relevant feedback verbatims first, then synthesizes an answer citing exact ticket codes.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {history.map((item, idx) => (
            <article
              key={`${item.generatedAt}-${idx}`}
              className="bg-surface-container-lowest rounded-xl p-5 md:p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant/20">
                <h3 className="font-display text-[17px] font-bold text-on-surface">
                  {item.question}
                </h3>
                <span className="font-metric text-[11px] text-secondary">
                  Retrieved from {item.searchedCount} workspace signals · {item.citations.length}{' '}
                  citations
                </span>
              </div>

              <p className="text-[15px] text-on-surface leading-relaxed">{item.answer}</p>

              {item.keyTakeaways.length > 0 && (
                <div className="p-4 rounded-xl bg-surface-container-low space-y-2">
                  <div className="font-metric text-[11px] font-semibold uppercase text-primary">
                    Key Evidence Takeaways
                  </div>
                  <ul className="space-y-1.5 text-[13px] text-on-surface list-disc pl-5">
                    {item.keyTakeaways.map((tk, tIdx) => (
                      <li key={tIdx}>{tk}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Cited Verbatim Cards */}
              {item.citations.length > 0 && (
                <div className="space-y-2.5">
                  <div className="font-metric text-[11px] font-semibold uppercase text-secondary">
                    Cited Customer Verbatims
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {item.citations.map((cit) => (
                      <button
                        key={cit.signalId}
                        type="button"
                        onClick={() => onSelectCitationSignal(cit.signalId)}
                        className="p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-left transition-colors flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className="font-metric text-[11px] font-bold text-primary">
                            {cit.code} · {cit.authorName} ({cit.company})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-metric text-[10px] font-bold ${
                              cit.sentiment === 'NEG'
                                ? 'bg-error-container text-on-error-container'
                                : cit.sentiment === 'POS'
                                ? 'bg-secondary-fixed text-tertiary'
                                : 'bg-surface-container-high text-secondary'
                            }`}
                          >
                            {cit.sentimentScore > 0 ? '+' : ''}
                            {cit.sentimentScore.toFixed(2)} {cit.sentiment}
                          </span>
                        </div>
                        <p className="text-[13px] text-on-surface line-clamp-2">“{cit.content}”</p>
                        <div className="flex items-center justify-between w-full font-metric text-[10px] text-secondary pt-0.5">
                          <span>
                            {cit.channelLabel} · {cit.themeName}
                          </span>
                          <span>{cit.relevanceScore}% match</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
