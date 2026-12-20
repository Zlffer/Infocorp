/**
 * npm run images — оновлює SCREENSHOTS.md: які скріншоти потрібні, як назвати файл і чи він уже на місці.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { readJson } from '../server/utils/storage.js';
import { listMedia } from '../server/utils/catalog.js';

const root = path.resolve(import.meta.dirname, '..');
const [weapons, cyberware, characters, quests, media] = await Promise.all([
  readJson('weapons.json'), readJson('cyberware.json'), readJson('characters.json'), readJson('quests.json'), listMedia(),
]);

const PLACES = ['find', 'buy', 'craft', 'loot'];
const groups = [
  ['Зброя', 'weapons', 'Горизонтально, 16:9. Відкрий інвентар, оглянь зброю й зроби скрін без інтерфейсу. Вистачить 1280×720.', weapons.map((w) => [w.image, `${w.name}, ${w.categoryUa.toLowerCase()}`])],
  ['Персонажі', 'characters', 'Вертикально, 4:5. Обличчя у верхній половині кадру, найзручніше у фоторежимі. Від 800×1000.', characters.map((c) => [c.image, `${c.nameUa} (${c.name})`])],
  ['Кібервироби', 'cyberware', 'Горизонтально, 16:9. Іконка або модель імпланта з екрана ріпердока.', cyberware.map((c) => [c.image, `${c.name}, слот «${c.slotUa}»`])],
  ['Сюжет', 'quests', 'Горизонтально, 16:9. Найвпізнаваніший момент завдання.', quests.map((q) => [q.image, `${q.title}: ${q.location}`])],
  ['Головна сторінка', 'site', 'Дуже широкий кадр, 2:1, від 2400×1200. Головне праворуч: ліворуч стоїть текст. Поки файлу немає, показується власна ілюстрація.', [['hero', 'Найт-Сіті вночі']]],
  ['Місця, де лежить зброя (за бажанням)', 'weapons', 'Горизонтально, 16:9. Кадр або мапа точного місця. Зʼявиться у вікні зброї в блоці «Як отримати».'.replace('ʼ', "'"), weapons.filter((w) => PLACES.includes(w.sources[0].type)).map((w) => [`${w.image}-location`, `${w.name}: ${w.sources[0].where}`])],
];

let total = 0;
let ready = 0;
let out = '# Скріншоти для INFOCORP\n\nПоклади файл у вказану теку під указаною назвою й онови сторінку: сайт знайде його сам, змінювати код не треба. Підходять jpg, png, webp та avif. Доки файлу немає, сайт показує іконку.\n\nСписок оновлює команда `npm run images`.\n';
for (const [title, folder, hint, rows] of groups) {
  out += `\n## ${title}: ${rows.length}\n\nТека \`public/images/${folder}/\`. ${hint}\n\n| Є | Назва файлу | Що на скріні |\n|---|---|---|\n`;
  for (const [slug, what] of rows) {
    const has = Boolean(media[folder]?.[slug]);
    total += 1;
    ready += has ? 1 : 0;
    out += `| ${has ? '✓' : ' '} | \`${slug}.jpg\` | ${what} |\n`;
  }
}
await fs.writeFile(path.join(root, 'SCREENSHOTS.md'), out, 'utf-8');
console.log(`Готово ${ready} з ${total}. Повний список: SCREENSHOTS.md`);
