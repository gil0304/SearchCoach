import { callOpenAI } from '../lib/openai';
import { detectPii } from '../lib/piiGuard';
import { ruleSuggest } from '../lib/ruleSuggest';
import {
  appendHistory,
  getSettings,
  incrementImprovementCount,
} from '../lib/storage';
import type {
  GetSuggestionsRequest,
  GetSuggestionsResponse,
  IncrementImprovementRequest,
  IncrementImprovementResponse,
  Request,
} from '../lib/messages';
import type { SuggestionResult } from '../lib/types';

async function handleGetSuggestions(req: GetSuggestionsRequest): Promise<GetSuggestionsResponse> {
  const { query, mode } = req;
  const settings = await getSettings();

  const pii = detectPii(query);
  if (pii.hasPii) {
    const ruleResult = ruleSuggest(query, mode);
    const result: SuggestionResult = {
      ...ruleResult,
      source: 'pii-blocked',
      advice:
        '個人情報が含まれている可能性があるため、AIには送らずローカルで提案を生成しました。' +
        (ruleResult.advice ? ' ' + ruleResult.advice : ''),
    };
    return { ok: true, result };
  }

  if (!settings.apiKey) {
    return { ok: true, result: ruleSuggest(query, mode) };
  }

  try {
    const aiResult = await callOpenAI({
      apiKey: settings.apiKey,
      model: settings.model,
      query,
      mode,
      suggestEnglish: settings.suggestEnglishQuery,
    });
    if (aiResult.suggestions.length === 0) {
      return { ok: true, result: ruleSuggest(query, mode) };
    }
    return { ok: true, result: aiResult };
  } catch (e) {
    console.warn('[SearchCoach] OpenAI call failed, falling back to rules:', e);
    const fallback = ruleSuggest(query, mode);
    return {
      ok: true,
      result: {
        ...fallback,
        advice: `AIへの接続に失敗したためルールベースの提案を表示しています。${fallback.advice}`,
      },
    };
  }
}

async function handleIncrement(
  req: IncrementImprovementRequest,
): Promise<IncrementImprovementResponse> {
  try {
    await incrementImprovementCount();
    await appendHistory({
      originalQuery: req.originalQuery,
      selectedSuggestion: req.selectedSuggestion,
      mode: req.mode,
      createdAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

chrome.runtime.onMessage.addListener((rawMsg, _sender, sendResponse) => {
  const msg = rawMsg as Request;
  if (!msg || typeof msg !== 'object' || !('type' in msg)) {
    sendResponse({ ok: false, error: 'invalid message' });
    return false;
  }
  if (msg.type === 'GET_SUGGESTIONS') {
    handleGetSuggestions(msg).then(sendResponse).catch((e) => {
      sendResponse({ ok: false, error: e instanceof Error ? e.message : String(e) });
    });
    return true;
  }
  if (msg.type === 'INCREMENT_IMPROVEMENT') {
    handleIncrement(msg).then(sendResponse).catch((e) => {
      sendResponse({ ok: false, error: e instanceof Error ? e.message : String(e) });
    });
    return true;
  }
  sendResponse({ ok: false, error: 'unknown message type' });
  return false;
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason !== 'install') return;
  const fallback = () => {
    chrome.tabs
      .create({ url: chrome.runtime.getURL('src/options/index.html') })
      .catch((e) => console.warn('[SearchCoach] open options fallback failed:', e));
  };
  try {
    const ret = chrome.runtime.openOptionsPage();
    if (ret && typeof (ret as Promise<void>).catch === 'function') {
      (ret as Promise<void>).catch(fallback);
    }
  } catch {
    fallback();
  }
});
