import { useEffect, useState } from 'react';
import { getSettings, getStats, saveSettings } from '../lib/storage';
import { SEARCH_MODE_LABELS } from '../lib/types';
import type { SearchMode, UsageStats, UserSettings } from '../lib/types';

const MODES: SearchMode[] = ['general', 'programming', 'study', 'shopping'];

export function Popup() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [stats, setStats] = useState<UsageStats | null>(null);

  useEffect(() => {
    void getSettings().then(setSettings);
    void getStats().then(setStats);
  }, []);

  async function update(patch: Partial<UserSettings>) {
    const next = await saveSettings(patch);
    setSettings(next);
  }

  if (!settings || !stats) {
    return <div className="popup">読み込み中…</div>;
  }

  const noKey = !settings.apiKey;

  return (
    <div className="popup">
      <header className="popup-header">
        <span className="popup-title">Search Coach</span>
      </header>

      {noKey && (
        <div className="warning">
          OpenAI APIキーが未設定です。今はルールベースの提案のみ表示されます。
          <div style={{ marginTop: 6 }}>
            <button
              className="link-button"
              onClick={() => chrome.runtime.openOptionsPage()}
            >
              設定でAPIキーを入力する
            </button>
          </div>
        </div>
      )}

      <section className="popup-section">
        <div className="popup-section-label">検索モード</div>
        <div className="mode-grid">
          {MODES.map((m) => (
            <button
              key={m}
              className={`mode-button${settings.mode === m ? ' active' : ''}`}
              onClick={() => update({ mode: m })}
            >
              {SEARCH_MODE_LABELS[m]}
            </button>
          ))}
        </div>
      </section>

      <section className="popup-section">
        <div className="popup-section-label">表示設定</div>
        <div className="toggle-row">
          <label htmlFor="showPanel">Google検索で改善案を表示</label>
          <input
            id="showPanel"
            type="checkbox"
            checked={settings.showPanel}
            onChange={(e) => update({ showPanel: e.target.checked })}
          />
        </div>
        <div className="toggle-row">
          <label htmlFor="suggestEnglishQuery">英語の検索ワードも提案</label>
          <input
            id="suggestEnglishQuery"
            type="checkbox"
            checked={settings.suggestEnglishQuery}
            onChange={(e) => update({ suggestEnglishQuery: e.target.checked })}
          />
        </div>
        <div className="toggle-row">
          <label htmlFor="gentleExplanation">やさしく解説する</label>
          <input
            id="gentleExplanation"
            type="checkbox"
            checked={settings.gentleExplanation}
            onChange={(e) => update({ gentleExplanation: e.target.checked })}
          />
        </div>
      </section>

      <section className="popup-section">
        <div className="popup-section-label">今日の検索力</div>
        <div className="stats">
          <div className="stats-level">
            レベル
            <strong>Lv. {stats.level}</strong>
          </div>
          <div className="stats-count">
            検索改善回数
            <strong>{stats.improvementCount} 回</strong>
          </div>
        </div>
      </section>

      <footer className="popup-footer">
        <button
          className="link-button"
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          詳細設定
        </button>
        <span style={{ fontSize: 11, color: '#6a737d' }}>v0.1.0</span>
      </footer>
    </div>
  );
}
