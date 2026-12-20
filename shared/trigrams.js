/**
 * Пошук трійками (триграмами).
 * Кожне слово ділиться на тріади з 3 сусідніх літер: «катана» → кат, ата, тан, ана.
 * Далі рахуємо, яка частка тріад запиту трапляється в назві або описі.
 * Модуль спільний для сервера й клієнта, тому результати завжди однакові.
 */
export const NAME_THRESHOLD = 0.34;
export const TEXT_THRESHOLD = 0.75;

export function normalizeText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/['’ʼ`]/g, '')
    .replace(/[^a-zа-яіїєґё0-9\s]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildTrigrams(text = '') {
  const grams = new Set();
  for (const word of normalizeText(text).split(' ').filter(Boolean)) {
    if (word.length <= 3) {
      grams.add(word);
      continue;
    }
    for (let i = 0; i <= word.length - 3; i += 1) grams.add(word.slice(i, i + 3));
  }
  return [...grams];
}

function overlap(queryGrams, text) {
  const norm = normalizeText(text);
  const target = new Set(buildTrigrams(norm));
  // Слова коротші за 3 літери не утворюють тріади, тож шукаємо їх на початку слів.
  const words = norm.split(' ');
  return queryGrams.filter((g) => target.has(g) || (g.length < 3 && words.some((w) => w.startsWith(g))));
}

/** Порівнює запит із назвою (важливіша) та рештою тексту. */
export function trigramMatch(query, { name = '', text = '' }) {
  const norm = normalizeText(query);
  const queryGrams = buildTrigrams(norm);
  if (queryGrams.length === 0) return { matched: true, percent: 100, queryGrams, matchedGrams: [] };

  const inName = overlap(queryGrams, name);
  const inText = overlap(queryGrams, text);
  const nameRatio = inName.length / queryGrams.length;
  const textRatio = inText.length / queryGrams.length;
  const exact = normalizeText(name).includes(norm) || normalizeText(text).includes(norm);

  const matched = exact || nameRatio >= NAME_THRESHOLD || textRatio >= TEXT_THRESHOLD;
  const matchedGrams = nameRatio >= textRatio * 0.8 ? inName : inText;
  return {
    matched,
    queryGrams,
    matchedGrams,
    percent: Math.round(Math.max(nameRatio, textRatio) * 100),
    score: nameRatio + textRatio * 0.4 + (normalizeText(name).includes(norm) ? 1 : 0),
  };
}

export function searchByTrigrams(items, query, getFields) {
  if (!normalizeText(query)) return items;
  return items
    .map((item) => ({ ...item, match: trigramMatch(query, getFields(item)) }))
    .filter((item) => item.match.matched)
    .sort((a, b) => b.match.score - a.match.score);
}

/** Які поля кожного типу беруть участь у пошуку. */
export const SEARCH_FIELDS = {
  weapons: (w) => ({
    name: `${w.name} ${w.nameUa} ${w.aliases || ''}`,
    text: `${w.manufacturer} ${w.categoryUa} ${w.techType} ${w.summary}`,
  }),
  cyberware: (c) => ({
    name: `${c.name} ${c.nameUa} ${c.aliases || ''}`,
    text: `${c.manufacturer} ${c.slotUa} ${c.summary} ${c.effect}`,
  }),
  characters: (c) => ({
    name: `${c.name} ${c.nameUa} ${c.aliases || ''}`,
    text: `${c.role} ${c.faction} ${c.summary}`,
  }),
  quests: (q) => ({
    name: `${q.title} ${q.titleUa}`,
    text: `${q.location} ${q.faction} ${q.summary} ${q.reward}`,
  }),
  builds: (b) => ({
    name: `${b.name} ${b.role}`,
    text: `${b.operatingSystem} ${b.playstyle}`,
  }),
};
