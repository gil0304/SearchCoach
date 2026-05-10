import type { SearchMode, SuggestionResult } from './types';

export type GetSuggestionsRequest = {
  type: 'GET_SUGGESTIONS';
  query: string;
  mode: SearchMode;
};

export type IncrementImprovementRequest = {
  type: 'INCREMENT_IMPROVEMENT';
  originalQuery: string;
  selectedSuggestion: string;
  mode: SearchMode;
};

export type Request = GetSuggestionsRequest | IncrementImprovementRequest;

export type GetSuggestionsResponse =
  | { ok: true; result: SuggestionResult }
  | { ok: false; error: string };

export type IncrementImprovementResponse = { ok: true } | { ok: false; error: string };

export async function requestSuggestions(
  query: string,
  mode: SearchMode,
): Promise<GetSuggestionsResponse> {
  return chrome.runtime.sendMessage({ type: 'GET_SUGGESTIONS', query, mode } satisfies GetSuggestionsRequest);
}

export async function requestIncrementImprovement(
  originalQuery: string,
  selectedSuggestion: string,
  mode: SearchMode,
): Promise<IncrementImprovementResponse> {
  return chrome.runtime.sendMessage({
    type: 'INCREMENT_IMPROVEMENT',
    originalQuery,
    selectedSuggestion,
    mode,
  } satisfies IncrementImprovementRequest);
}
