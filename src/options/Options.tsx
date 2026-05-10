import { useEffect, useState } from 'react';
import { getSettings, saveSettings } from '../lib/storage';
import type { UserSettings } from '../lib/types';

type Banner = { kind: 'success' | 'error' | 'info'; text: string } | null;

export function Options() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [modelDraft, setModelDraft] = useState('');
  const [banner, setBanner] = useState<Banner>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    void getSettings().then((s) => {
      setSettings(s);
      setKeyDraft(s.apiKey);
      setModelDraft(s.model);
    });
  }, []);

  async function update(patch: Partial<UserSettings>) {
    const next = await saveSettings(patch);
    setSettings(next);
    return next;
  }

  async function handleSaveKey() {
    if (!settings) return;
    await update({ apiKey: keyDraft.trim(), model: modelDraft.trim() || 'gpt-4o-mini' });
    setBanner({ kind: 'success', text: 'APIキーとモデルを保存しました。' });
  }

  async function handleClearKey() {
    if (!confirm('APIキーを削除しますか？ AI改善は使えなくなります。')) return;
    await update({ apiKey: '' });
    setKeyDraft('');
    setBanner({ kind: 'info', text: 'APIキーを削除しました。' });
  }

  async function handleTestKey() {
    if (!keyDraft.trim()) {
      setBanner({ kind: 'error', text: 'APIキーが空です。' });
      return;
    }
    setTesting(true);
    setBanner(null);
    try {
      const res = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${keyDraft.trim()}` },
      });
      if (res.ok) {
        setBanner({ kind: 'success', text: 'APIキーは有効です。' });
      } else {
        const data = await res.json().catch(() => ({}));
        setBanner({
          kind: 'error',
          text: `エラー: ${data?.error?.message ?? `HTTP ${res.status}`}`,
        });
      }
    } catch (e) {
      setBanner({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setTesting(false);
    }
  }

  async function handleClearHistory() {
    if (!confirm('検索履歴と学習レベルをすべて削除しますか？')) return;
    await chrome.storage.local.remove(['history', 'stats']);
    setBanner({ kind: 'info', text: '履歴とレベルを削除しました。' });
  }

  if (!settings) {
    return <div className="options">読み込み中…</div>;
  }

  return (
    <div className="options">
      <h1>Search Coach 設定</h1>
      <p className="options-sub">
        Googleで検索したときに、より良い検索ワードを提案する拡張機能の設定です。
      </p>

      {banner && <div className={`banner ${banner.kind}`}>{banner.text}</div>}

      <section className="card">
        <h2>OpenAI APIキー</h2>
        <p className="field-help" style={{ marginTop: 0, marginBottom: 14 }}>
          APIキーは <code>chrome.storage.local</code> にこの端末ローカルでのみ保存されます。
          外部サーバーには送信されません（OpenAI APIの呼び出し時を除く）。
          キーは{' '}
          <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">
            OpenAI のダッシュボード
          </a>
          から取得できます。
        </p>

        <div className="field">
          <label className="field-label" htmlFor="apiKey">APIキー</label>
          <div className="row">
            <input
              id="apiKey"
              className="text-input"
              type={showKey ? 'text' : 'password'}
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder="sk-..."
              autoComplete="off"
              spellCheck={false}
            />
            <button className="button" onClick={() => setShowKey((v) => !v)}>
              {showKey ? '隠す' : '表示'}
            </button>
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="model">モデル</label>
          <input
            id="model"
            className="text-input"
            type="text"
            value={modelDraft}
            onChange={(e) => setModelDraft(e.target.value)}
            placeholder="gpt-4o-mini"
            spellCheck={false}
          />
          <div className="field-help">
            おすすめ: <code>gpt-4o-mini</code>（安く速い）。品質重視なら <code>gpt-4o</code>。
          </div>
        </div>

        <div className="row">
          <button className="button primary" onClick={handleSaveKey}>保存</button>
          <button className="button" onClick={handleTestKey} disabled={testing}>
            {testing ? '確認中…' : 'キーをテスト'}
          </button>
          {settings.apiKey && (
            <button className="button danger" onClick={handleClearKey}>削除</button>
          )}
        </div>
      </section>

      <section className="card">
        <h2>動作設定</h2>
        <div className="toggle-row">
          <label htmlFor="showPanel">Google検索結果ページに改善パネルを表示</label>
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

      <section className="card">
        <h2>プライバシー</h2>
        <p className="field-help" style={{ marginTop: 0 }}>
          検索ワードに個人情報（メール、電話番号、住所、パスワード等）が含まれていると判定された場合は、AIには送信されず、ローカルのルールベースで提案を生成します。
        </p>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="button danger" onClick={handleClearHistory}>
            検索履歴とレベルをリセット
          </button>
        </div>
      </section>
    </div>
  );
}
