import type { SearchHistoryItem, UsageStats, UserSettings } from './types';

const DEFAULT_SETTINGS: UserSettings = {
  apiKey: '',
  model: 'gpt-4o-mini',
  mode: 'general',
  showPanel: true,
  suggestEnglishQuery: true,
  gentleExplanation: true,
};

const DEFAULT_STATS: UsageStats = {
  improvementCount: 0,
  level: 1,
};

const HISTORY_LIMIT = 200;

export async function getSettings(): Promise<UserSettings> {
  const data = await chrome.storage.local.get(['settings']);
  return { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) };
}

export async function saveSettings(patch: Partial<UserSettings>): Promise<UserSettings> {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await chrome.storage.local.set({ settings: next });
  return next;
}

export async function getHistory(): Promise<SearchHistoryItem[]> {
  const data = await chrome.storage.local.get(['history']);
  return (data.history as SearchHistoryItem[] | undefined) ?? [];
}

export async function appendHistory(item: SearchHistoryItem): Promise<void> {
  const history = await getHistory();
  history.push(item);
  const trimmed = history.slice(-HISTORY_LIMIT);
  await chrome.storage.local.set({ history: trimmed });
}

export async function getStats(): Promise<UsageStats> {
  const data = await chrome.storage.local.get(['stats']);
  return { ...DEFAULT_STATS, ...(data.stats ?? {}) };
}

export async function incrementImprovementCount(): Promise<UsageStats> {
  const stats = await getStats();
  const improvementCount = stats.improvementCount + 1;
  const level = computeLevel(improvementCount);
  const next: UsageStats = { improvementCount, level };
  await chrome.storage.local.set({ stats: next });
  return next;
}

function computeLevel(count: number): number {
  return Math.floor(Math.log2(count + 1)) + 1;
}
