import { buildSystemPrompt, buildUserPrompt } from './prompts';
import type { SearchMode, Suggestion, SuggestionResult } from './types';

interface OpenAIChatResponse {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
}

export interface CallOpenAIArgs {
  apiKey: string;
  model: string;
  query: string;
  mode: SearchMode;
  suggestEnglish: boolean;
}

export async function callOpenAI(args: CallOpenAIArgs): Promise<SuggestionResult> {
  const body = {
    model: args.model,
    messages: [
      { role: 'system' as const, content: buildSystemPrompt(args.mode, args.suggestEnglish) },
      { role: 'user' as const, content: buildUserPrompt(args.query) },
    ],
    response_format: { type: 'json_object' as const },
    temperature: 0.4,
  };

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${args.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as OpenAIChatResponse;

  if (!res.ok) {
    const msg = data?.error?.message ?? `HTTP ${res.status}`;
    throw new Error(`OpenAI API error: ${msg}`);
  }

  const content = data.choices?.[0]?.message?.content ?? '';
  return parseAiContent(args.query, args.mode, content);
}

function parseAiContent(originalQuery: string, mode: SearchMode, content: string): SuggestionResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('AIの応答を解析できませんでした');
  }

  const root = (parsed as Record<string, unknown>) ?? {};
  const rawSuggestions = Array.isArray(root.suggestions) ? root.suggestions : [];
  const suggestions: Suggestion[] = rawSuggestions
    .filter(
      (s): s is Record<string, unknown> =>
        typeof s === 'object' && s !== null && typeof (s as Record<string, unknown>).query === 'string',
    )
    .slice(0, 5)
    .map((s): Suggestion => {
      const lang = s.language;
      const language: Suggestion['language'] =
        lang === 'ja' || lang === 'en' || lang === 'mixed' ? lang : 'mixed';
      return {
        query: String(s.query).trim(),
        language,
        reason: typeof s.reason === 'string' ? s.reason : '',
      };
    })
    .filter((s) => s.query.length > 0);

  const advice = typeof root.advice === 'string' ? root.advice : '';

  return {
    originalQuery,
    suggestions,
    advice,
    source: 'ai',
    mode,
  };
}
