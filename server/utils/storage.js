import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// INFOCORP_DATA дає тестам окрему копію бази, щоб вони не чіпали справжню.
export const DATA_DIR = process.env.INFOCORP_DATA || path.resolve(__dirname, '../data');

const queues = new Map();

export async function readJson(filename) {
  return JSON.parse(await fs.readFile(path.join(DATA_DIR, filename), 'utf-8'));
}

export async function writeJson(filename, data) {
  const target = path.join(DATA_DIR, filename);
  await fs.writeFile(target, `${JSON.stringify(data, null, 2)}\n`, 'utf-8');
}

/**
 * Читає файл, змінює дані й записує назад. Зміни одного файлу йдуть по черзі,
 * тому одночасні запити не затирають дані одне одного.
 * Якщо mutate кидає помилку, файл не змінюється.
 */
export function updateJson(filename, mutate) {
  const previous = queues.get(filename) || Promise.resolve();
  const task = previous.then(async () => {
    const data = await readJson(filename);
    const result = await mutate(data);
    await writeJson(filename, data);
    return result;
  });
  queues.set(filename, task.catch(() => {}));
  return task;
}
