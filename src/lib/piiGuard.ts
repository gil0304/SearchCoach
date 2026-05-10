const PII_PATTERNS: Array<{ name: string; re: RegExp }> = [
  { name: 'email', re: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i },
  { name: 'phone-jp', re: /(?:^|\D)0\d{1,4}[-( ]?\d{1,4}[-) ]?\d{3,4}(?:\D|$)/ },
  { name: 'phone-intl', re: /\+\d{1,3}[\s-]?\d[\d\s-]{6,}/ },
  { name: 'credit-card', re: /\b(?:\d[ -]?){13,19}\b/ },
  { name: 'address-jp', re: /(都|道|府|県).{0,20}(市|区|町|村).{0,20}\d/ },
  { name: 'postcode-jp', re: /〒?\s?\d{3}-?\d{4}/ },
  { name: 'mynumber', re: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
];

const SENSITIVE_KEYWORDS = [
  '住所', '電話番号', 'パスワード', 'クレジットカード', 'マイナンバー',
  '保険証', '本籍', '口座番号',
  'password', 'credit card', 'social security', 'ssn',
];

export interface PiiResult {
  hasPii: boolean;
  reasons: string[];
}

export function detectPii(query: string): PiiResult {
  const reasons: string[] = [];
  for (const { name, re } of PII_PATTERNS) {
    if (re.test(query)) reasons.push(name);
  }
  const lower = query.toLowerCase();
  for (const kw of SENSITIVE_KEYWORDS) {
    if (lower.includes(kw.toLowerCase())) reasons.push(`keyword:${kw}`);
  }
  return { hasPii: reasons.length > 0, reasons };
}
