/**
 * Шукає в текстах згадки інших записів бази, щоб зробити з них посилання.
 * Зірочка в кінці слова означає будь-яке закінчення: «Такемур*» знайде «Такемуру» і «Такемурою».
 */
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toSource = (pattern) =>
  escape(pattern).replace(/\\\*/g, '\\p{L}*').replace(/['’]/g, "['’]").replace(/\s+/g, '\\s+');

export function createMatcher(entries) {
  const patterns = entries
    .flatMap((entry) => entry.patterns.map((pattern) => ({ entry, pattern })))
    // Довші назви перевіряємо першими: «Malorian Arms 3516» раніше за «Malorian».
    .sort((a, b) => b.pattern.length - a.pattern.length)
    .map(({ entry, pattern }) => ({ entry, exact: new RegExp(`^${toSource(pattern)}$`, 'u'), source: toSource(pattern) }));
  if (patterns.length === 0) return null;
  return {
    regex: new RegExp(`(?<![\\p{L}\\p{N}])(?:${patterns.map((p) => p.source).join('|')})(?![\\p{L}\\p{N}])`, 'gu'),
    find: (text) => patterns.find((p) => p.exact.test(text))?.entry,
  };
}

/**
 * Ділить текст на шматки: звичайні рядки та { text, entry }.
 * seen зберігає вже показані записи, тому в одному блоці кожен стає посиланням лише раз.
 */
export function splitMentions(text, matcher, { self, seen = new Set() } = {}) {
  if (!matcher || !text) return [text];
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(matcher.regex)) {
    const entry = matcher.find(match[0]);
    if (!entry || entry.id === self || seen.has(entry.id)) continue;
    seen.add(entry.id);
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ text: match[0], entry });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
