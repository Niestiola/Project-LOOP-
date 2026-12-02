import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { FeedbackSignal, ThemeCluster } from '../src/types/loop.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to enable AI classification, Ask LOOP Q&A, and VoC report generation.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface ClassificationResult {
  sentiment: 'POS' | 'NEU' | 'NEG';
  sentimentScore: number;
  themeId: string;
  themeName: string;
  featureArea: string;
  confidence: number;
  rationale: string;
  highlightPhrase: string;
  entities: Array<{ label: string; value: string }>;
}

export async function classifyFeedbackWithGemini(
  content: string,
  existingThemes: ThemeCluster[]
): Promise<ClassificationResult> {
  const ai = getClient();
  const themeCatalog = existingThemes
    .map((t) => `- id: "${t.id}", name: "${t.name}", description: "${t.description}"`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze this customer feedback verbatim and classify it against the workspace theme catalog.

Existing Theme Catalog:
${themeCatalog}

Customer Feedback:
"""
${content}
"""

Instructions:
- Assign the closest matching themeId and themeName from the Existing Theme Catalog if it fits (or propose a concise new kebab-case themeId and Title Case themeName only if none of the existing themes fit).
- Score sentiment strictly between -1.0 (very negative) and +1.0 (very positive). Set sentiment to "NEG" if score <= -0.25, "POS" if score >= 0.25, else "NEU".
- Set confidence between 75 and 99.5.
- Write a crisp 1-sentence extraction rationale referencing specific keywords or technical signals in the quote.
- Extract 2 to 3 concise key-value entity tokens (e.g., Claim Type, Impact, Error Code, Workflow).
- Pick a short 2–5 word verbatim substring from the quote for highlightPhrase.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          sentiment: { type: Type.STRING, enum: ['POS', 'NEU', 'NEG'] },
          sentimentScore: { type: Type.NUMBER },
          themeId: { type: Type.STRING },
          themeName: { type: Type.STRING },
          featureArea: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          rationale: { type: Type.STRING },
          highlightPhrase: { type: Type.STRING },
          entities: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                value: { type: Type.STRING },
              },
              required: ['label', 'value'],
            },
          },
        },
        required: [
          'sentiment',
          'sentimentScore',
          'themeId',
          'themeName',
          'featureArea',
          'confidence',
          'rationale',
          'highlightPhrase',
          'entities',
        ],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw) as ClassificationResult;
  return {
    sentiment: parsed.sentiment,
    sentimentScore: Number(Math.max(-1, Math.min(1, parsed.sentimentScore)).toFixed(2)),
    themeId: parsed.themeId,
    themeName: parsed.themeName,
    featureArea: parsed.featureArea,
    confidence: Number(Math.max(50, Math.min(99.9, parsed.confidence)).toFixed(1)),
    rationale: parsed.rationale,
    highlightPhrase: parsed.highlightPhrase,
    entities: Array.isArray(parsed.entities) ? parsed.entities.slice(0, 4) : [],
  };
}

export interface AskLoopAiOutput {
  answer: string;
  keyTakeaways: string[];
  citedCodes: string[];
}

export async function answerAskLoopWithGemini(
  question: string,
  retrievedSignals: FeedbackSignal[]
): Promise<AskLoopAiOutput> {
  const ai = getClient();
  const contextBlock = retrievedSignals
    .map(
      (s) =>
        `[${s.code}] (${s.authorName} · ${s.company} · ${s.channelLabel} · ${s.sentiment} ${s.sentimentScore} · Theme: ${s.themeName}): "${s.content}"`
    )
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `You are LOOP, an evidence-grounded Voice-of-Customer analyst.
Answer the user's question ONLY using the retrieved customer feedback records below.
NEVER invent customers, quotes, ticket numbers, or metrics not present in the retrieved records.
If the retrieved records do not contain enough evidence to answer, state that explicitly.
Cite specific record codes (like #FB-8942) inline in your answer and list them in citedCodes.

Retrieved Customer Feedback Records:
${contextBlock}

User Question:
${question}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: {
            type: Type.STRING,
            description: 'Direct, evidence-grounded synthesis citing record codes.',
          },
          keyTakeaways: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 concise bullet takeaways grounded in the retrieved items.',
          },
          citedCodes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'List of feedback codes referenced, e.g. ["#FB-8942"].',
          },
        },
        required: ['answer', 'keyTakeaways', 'citedCodes'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw) as AskLoopAiOutput;
}

export interface VocReportNarrative {
  title: string;
  executiveSummary: string;
  themeHighlights: Array<{
    themeName: string;
    mentions: number;
    deltaLabel: string;
    summary: string;
  }>;
  recommendedActions: Array<{
    priority: 'P0' | 'P1' | 'P2';
    action: string;
    owner: string;
    impact: string;
  }>;
}

export async function generateVocReportWithGemini(
  workspaceName: string,
  periodLabel: string,
  stats: { totalSignals: number; negativePct: number; positivePct: number },
  themes: ThemeCluster[],
  sampleQuotes: Array<{ code: string; author: string; company: string; sentiment: string; quote: string }>
): Promise<VocReportNarrative> {
  const ai = getClient();
  const themeLines = themes
    .map(
      (t) =>
        `- ${t.name}: ${t.mentions} mentions, WoW delta ${t.deltaPct >= 0 ? '+' : ''}${t.deltaPct}%, ${t.negPct}% negative, root cause: ${t.rootCause}`
    )
    .join('\n');
  const quoteLines = sampleQuotes
    .map((q) => `- [${q.code}] ${q.author} (${q.company}, ${q.sentiment}): "${q.quote}"`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Generate an executive Voice-of-Customer (VoC) leadership digest for ${workspaceName} (${periodLabel}).
Ground every figure and claim strictly in the computed statistics and quotes below.

Computed Period Metrics:
- Total Signals: ${stats.totalSignals}
- Positive Sentiment: ${stats.positivePct}%
- Negative Sentiment: ${stats.negativePct}%

Ranked Themes:
${themeLines}

Representative Verbatim Quotes:
${quoteLines}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          executiveSummary: { type: Type.STRING },
          themeHighlights: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                themeName: { type: Type.STRING },
                mentions: { type: Type.INTEGER },
                deltaLabel: { type: Type.STRING },
                summary: { type: Type.STRING },
              },
              required: ['themeName', 'mentions', 'deltaLabel', 'summary'],
            },
          },
          recommendedActions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                priority: { type: Type.STRING, enum: ['P0', 'P1', 'P2'] },
                action: { type: Type.STRING },
                owner: { type: Type.STRING },
                impact: { type: Type.STRING },
              },
              required: ['priority', 'action', 'owner', 'impact'],
            },
          },
        },
        required: ['title', 'executiveSummary', 'themeHighlights', 'recommendedActions'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw) as VocReportNarrative;
}
