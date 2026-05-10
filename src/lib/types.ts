export type SearchMode = 'general' | 'programming' | 'study' | 'shopping';

export interface UserSettings {
  apiKey: string;
  model: string;
  mode: SearchMode;
  showPanel: boolean;
  suggestEnglishQuery: boolean;
  gentleExplanation: boolean;
}

export interface Suggestion {
  query: string;
  language: 'ja' | 'en' | 'mixed';
  reason: string;
}

export type SuggestionSource = 'ai' | 'rule' | 'pii-blocked';

export interface SuggestionResult {
  originalQuery: string;
  suggestions: Suggestion[];
  advice: string;
  source: SuggestionSource;
  mode: SearchMode;
}

export interface SearchHistoryItem {
  originalQuery: string;
  selectedSuggestion?: string;
  mode: SearchMode;
  createdAt: string;
}

export interface UsageStats {
  improvementCount: number;
  level: number;
}

export const SEARCH_MODE_LABELS: Record<SearchMode, string> = {
  general: '一般',
  programming: 'プログラミング',
  study: '勉強',
  shopping: '買い物',
};
