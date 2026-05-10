import type { SearchMode, Suggestion, SuggestionResult } from './types';

const PROGRAMMING_SIGNALS = [
  'react', 'vue', 'svelte', 'next.js', 'next', 'nuxt', 'rails', 'django', 'flask',
  'swift', 'swiftui', 'kotlin', 'java', 'python', 'typescript', 'javascript', 'ruby',
  'go', 'rust', 'unity', 'godot', 'docker', 'kubernetes', 'aws', 'gcp', 'azure',
  'sql', 'postgres', 'mysql', 'mongodb', 'redis', 'graphql', 'tailwind',
  'エラー', 'バグ', '動かない', '反応しない', '直らない',
];

export function ruleSuggest(query: string, mode: SearchMode): SuggestionResult {
  const tokens = query.split(/\s+/).filter((t) => t.length > 0);
  const lower = query.toLowerCase();
  const looksProgramming =
    mode === 'programming' || PROGRAMMING_SIGNALS.some((s) => lower.includes(s.toLowerCase()));

  let suggestions: Suggestion[] = [];
  let advice = '';

  if (looksProgramming) {
    suggestions = [
      {
        query: `${query} エラー文 原因 解決`,
        language: 'ja',
        reason: '具体的なエラー文と「原因」「解決」を加えると解決記事に近づきやすいです。',
      },
      {
        query: `${query} not working site:stackoverflow.com`,
        language: 'en',
        reason: 'Stack Overflowに絞ると質の高い解答が見つかりやすいです。',
      },
      {
        query: `${query} 公式 ドキュメント`,
        language: 'ja',
        reason: '公式ドキュメントは古びにくい一次情報です。',
      },
    ];
    advice =
      'プログラミング検索では「エラー文をそのまま入れる」「環境名(言語/フレームワーク/バージョン)を入れる」「英語で検索する」が効きます。';
  } else if (mode === 'study') {
    suggestions = [
      {
        query: `${query} 定義 例`,
        language: 'ja',
        reason: '定義と具体例を一緒に探すと理解が早いです。',
      },
      {
        query: `${query} 論文 PDF`,
        language: 'ja',
        reason: '論文PDFは一次情報として信頼性が高いです。',
      },
      {
        query: `${query} definition example`,
        language: 'en',
        reason: '英語で検索すると資料の量が大幅に増えます。',
      },
    ];
    advice =
      '学習系は「定義」「例」「proof」「academic paper」などの語を足すと精度が上がります。';
  } else if (mode === 'shopping') {
    suggestions = [
      {
        query: `${query} 比較 2026`,
        language: 'ja',
        reason: '年と「比較」を加えると最新の比較記事が見つかります。',
      },
      {
        query: `${query} デメリット 後悔`,
        language: 'ja',
        reason: '購入後の後悔ポイントは商品選びに直結します。',
      },
      {
        query: `${query} 用途別 おすすめ`,
        language: 'ja',
        reason: '自分の用途に合った候補を絞れます。',
      },
    ];
    advice =
      '商品検索では「サイズ」「予算」「用途」「年」「比較」「デメリット」を加えると失敗しにくくなります。';
  } else {
    suggestions = [
      {
        query: `${query} とは`,
        language: 'ja',
        reason: '概要を素早くつかみたいときに有効です。',
      },
      {
        query: `${query} 違い 比較`,
        language: 'ja',
        reason: '近い概念との違いを比べると理解が深まります。',
      },
      {
        query: `${query} 2026`,
        language: 'ja',
        reason: '年を入れると最新情報を優先表示できます。',
      },
    ];
    advice =
      tokens.length <= 2
        ? '検索ワードが少し短いです。「目的」「条件」「観点」などを1つ足すと精度が上がります。'
        : '検索意図を絞るキーワード（年・条件・観点）を足すと精度が上がります。';
  }

  return {
    originalQuery: query,
    suggestions,
    advice,
    source: 'rule',
    mode,
  };
}
