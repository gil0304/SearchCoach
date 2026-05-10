import { useEffect, useState } from 'react';
import { buildSearchUrl } from '../lib/extractQuery';
import {
  requestIncrementImprovement,
  requestSuggestions,
} from '../lib/messages';
import type { SearchMode, Suggestion, SuggestionResult } from '../lib/types';
import { SEARCH_MODE_LABELS } from '../lib/types';

interface Props {
  query: string;
  mode: SearchMode;
}

const SOURCE_LABEL: Record<SuggestionResult['source'], string> = {
  ai: 'AI',
  rule: 'ルールベース',
  'pii-blocked': 'ローカル(個人情報保護)',
};

export function Panel({ query, mode }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SuggestionResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setResult(null);

    requestSuggestions(query, mode)
      .then((res) => {
        if (cancelled) return;
        if (res.ok) setResult(res.result);
        else setError(res.error);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, mode]);

  function handleResearch(s: Suggestion) {
    requestIncrementImprovement(query, s.query, mode).catch(() => {});
    location.href = buildSearchUrl(s.query, location.hostname);
  }

  function handleCopy(s: Suggestion) {
    navigator.clipboard.writeText(s.query).catch(() => {});
  }

  if (collapsed) {
    return (
      <div className="sc-collapsed">
        <button
          className="sc-fab"
          onClick={() => setCollapsed(false)}
          title="Search Coach を開く"
        >
          🔍
        </button>
      </div>
    );
  }

  return (
    <div className="sc-panel" role="complementary" aria-label="Search Coach">
      <header className="sc-header">
        <span className="sc-title">検索ワード育成</span>
        <button
          className="sc-close"
          onClick={() => setCollapsed(true)}
          title="閉じる"
          aria-label="閉じる"
        >
          ×
        </button>
      </header>

      <div className="sc-original">
        <div className="sc-label">今の検索</div>
        <div className="sc-query">{query}</div>
        <div className="sc-mode">モード: {SEARCH_MODE_LABELS[mode]}</div>
      </div>

      {loading && <div className="sc-loading">考え中…</div>}

      {error && (
        <div className="sc-error">
          {error}
          <div style={{ marginTop: 6 }}>
            <button
              className="sc-link"
              onClick={() => chrome.runtime.openOptionsPage()}
            >
              設定を開く
            </button>
          </div>
        </div>
      )}

      {result && (
        <>
          {result.suggestions.length === 0 ? (
            <div className="sc-empty">提案を生成できませんでした。</div>
          ) : (
            <ol className="sc-suggestions">
              {result.suggestions.map((s, i) => (
                <li className="sc-item" key={`${i}-${s.query}`}>
                  <div className="sc-suggested">{s.query}</div>
                  {s.reason && <div className="sc-reason">{s.reason}</div>}
                  <div className="sc-actions">
                    <button className="sc-primary" onClick={() => handleResearch(s)}>
                      再検索
                    </button>
                    <button onClick={() => handleCopy(s)}>コピー</button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {result.advice && <div className="sc-advice">{result.advice}</div>}

          <div className="sc-source">提案元: {SOURCE_LABEL[result.source]}</div>
        </>
      )}
    </div>
  );
}
