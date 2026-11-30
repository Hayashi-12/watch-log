// ============================================
// searchText.ts - 検索キーワードを「ゆるく」扱うための文字処理
//
// 【解説】なぜ必要か
// TMDB の検索は、タイトルと区切り方が違うだけでヒットしません。
//   ・「ストレンジャーシングス」→ ×（正式名は「ストレンジャー・シングス」）
//   ・「イカ・ゲーム」→ ×（正式名は「イカゲーム」）
//   ・「すとれんじゃー」（ひらがな）→ ×
// そこで、入力をいくつかの書き方に言い換えて検索し（variants）、
// 集まった結果を「入力にどれだけ近いか」（score）で並べ替えます。
//
// ここにあるのは、通信をしない「純粋な関数」だけなので、テストしやすくなっています。
// ============================================

// 区切りとして扱う文字（空白・中黒・記号など）
const SEPARATORS = /[\s・･\-‐–—~〜:：;；,，、.。!！?？'"「」『』（）()[\]&＆/／]+/g;

// 空白の整理と、全角・半角のゆれをそろえる
// 【解説】normalize('NFKC'): 「ﾍﾟｰﾊﾟｰ」→「ペーパー」、「ＡＢＣ」→「ABC」のように統一する
export function cleanQuery(text: string): string {
  return text.normalize('NFKC').trim().replace(/\s+/g, ' ');
}

// ひらがなをカタカナに変換（「すとれんじゃー」→「ストレンジャー」）
// 【解説】Unicode ではひらがなとカタカナが 0x60 ずつずれて並んでいるので、足すだけで変換できる
export function toKatakana(text: string): string {
  return text.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
}

// 比較用のキー：表記ゆれ（全角半角・大文字小文字・ひらがな/カタカナ・区切り）を取り除く
export function matchKey(text: string): string {
  return toKatakana(text.normalize('NFKC').toLowerCase()).replace(SEPARATORS, '');
}

// ------------------------------------------
// 文字列の近さ（0〜1）
// 【解説】バイグラムの Dice 係数
// 「ストレ」「トレン」… のように2文字ずつに区切って、共通する組の割合を計算します。
// 打ち間違いや入力途中でも「だいたい同じ」を判定できます。
// ------------------------------------------
function bigrams(text: string): string[] {
  const result: string[] = [];
  for (let i = 0; i < text.length - 1; i++) result.push(text.slice(i, i + 2));
  return result;
}

export function similarity(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const counts = new Map<string, number>();
  bigrams(b).forEach((g) => counts.set(g, (counts.get(g) ?? 0) + 1));
  let hits = 0;
  bigrams(a).forEach((g) => {
    const c = counts.get(g);
    if (c) {
      hits++;
      counts.set(g, c - 1);
    }
  });
  return (2 * hits) / (a.length - 1 + b.length - 1);
}

// ------------------------------------------
// 検索結果1件が、入力にどれだけ近いか（0〜1）
// 日本語タイトル・原題の両方と比べて、いちばん近いものを使う
// ------------------------------------------
export interface Titled {
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
}

export function relevanceScore(query: string, item: Titled): number {
  const q = matchKey(query);
  if (!q) return 0;
  let best = 0;
  for (const t of [item.title, item.name, item.original_title, item.original_name]) {
    if (!t) continue;
    const k = matchKey(t);
    const score =
      k === q ? 1 // 完全一致
        : k.startsWith(q) ? 0.95 // 前方一致（入力途中）
          : k.includes(q) ? 0.9 // 部分一致
            : similarity(q, k) * 0.8; // だいたい同じ
    best = Math.max(best, score);
  }
  return best;
}

// 「十分に近い」とみなす基準
export const STRONG_MATCH = 0.9;
export const MIN_RELEVANCE = 0.4;

// ------------------------------------------
// 最初に試す言い換え
// 例:「イカ・ゲーム」→ ['イカ・ゲーム', 'イカゲーム', 'イカ ゲーム']
// ------------------------------------------
export function primaryQueries(query: string): string[] {
  const cleaned = cleanQuery(query);
  const kana = toKatakana(cleaned);
  const variants = [cleaned, kana, kana.replace(SEPARATORS, ''), kana.replace(SEPARATORS, ' ').trim()];
  return [...new Set(variants)].filter(Boolean);
}

// ------------------------------------------
// 見つからなかったときに試す言い換え
// ・「ー」の直後で区切る:「ストレンジャーシングス」→「ストレンジャー シングス」
// ・前半だけで探す:「トップガンマーヴェリック」→「トップガン」
// ------------------------------------------
export function fallbackQueries(query: string): string[] {
  const text = toKatakana(cleanQuery(query)).replace(SEPARATORS, '');
  const splits: string[] = [];
  for (let i = 1; i < text.length - 1; i++) {
    if (text[i - 1] === 'ー') splits.push(`${text.slice(0, i)} ${text.slice(i)}`);
  }
  const prefixes: string[] = [];
  if (text.length >= 4) prefixes.push(text.slice(0, Math.max(3, Math.ceil(text.length * 0.6))));
  if (text.length >= 7) prefixes.push(text.slice(0, Math.max(3, Math.ceil(text.length * 0.4))));
  return [...new Set([...splits.slice(0, 2), ...prefixes])];
}

// ------------------------------------------
// 集まった結果を「近い順 → 人気順」に並べ、関係の薄いものを除く
// 近いものが1件も無ければ、元の順番のまま返す
// ------------------------------------------
export function rankByRelevance<T extends Titled & { popularity?: number }>(query: string, items: T[]): T[] {
  const scored = items.map((item, index) => ({ item, index, score: relevanceScore(query, item) }));
  const relevant = scored.filter((s) => s.score >= MIN_RELEVANCE);
  if (relevant.length === 0) return items;
  return relevant
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.item.popularity ?? 0) - (a.item.popularity ?? 0) ||
        a.index - b.index
    )
    .map((s) => s.item);
}
