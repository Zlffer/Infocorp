import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildTrigrams, searchByTrigrams, SEARCH_FIELDS } from '../shared/trigrams.js';
import { attributeBudget, calculateWeaponDps, evaluateBuildMetrics, perkBudget, perkState, validateBuildPayload } from '../shared/metrics.js';

const load = (name) => JSON.parse(fs.readFileSync(new URL(`../server/data/${name}.json`, import.meta.url), 'utf-8'));
const weapons = load('weapons');
const attributes = load('attributes');
const builds = load('builds');
const base = { name: 'Тест', level: 60, skillPoints: 21, attributes: { body: 3, reflexes: 20, technical: 9, intelligence: 3, cool: 20 }, perks: ['pk-dash'], weaponIds: ['wpn-malorian'] };

test('слово ділиться на трійки сусідніх літер', () => {
  assert.deepEqual(buildTrigrams('Катана'), ['кат', 'ата', 'тан', 'ана']);
});
test('пошук знаходить зброю попри пропущену літеру', () => {
  assert.equal(searchByTrigrams(weapons, 'malorin', SEARCH_FIELDS.weapons)[0].id, 'wpn-malorian');
});
test('випадковий набір літер нічого не знаходить', () => {
  assert.equal(searchByTrigrams(weapons, 'щщщхх', SEARCH_FIELDS.weapons).length, 0);
});
test('пошук знаходить зброю за категорією', () => {
  const found = searchByTrigrams(weapons, 'дробовик', SEARCH_FIELDS.weapons);
  assert.ok(found.length > 0 && found.every((w) => w.categoryUa === 'Дробовик'));
});
test('слова з опису та виробника не дають збігу', () => {
  // Arasaka трапляється в описах і серед виробників, але не в назвах чи категоріях зброї.
  const inName = (w) => /arasaka/i.test(`${w.name} ${w.nameUa} ${w.aliases || ''}`);
  assert.ok(weapons.some((w) => /arasaka/i.test(`${w.manufacturer} ${w.summary}`) && !inName(w)));
  assert.ok(searchByTrigrams(weapons, 'arasaka', SEARCH_FIELDS.weapons).every(inName));
});
test('запас очок відповідає рівню персонажа', () => {
  assert.equal(attributeBudget(1), 22);
  assert.equal(attributeBudget(60), 81);
  assert.equal(perkBudget(60, 21), 80);
});
test('стан перка залежить від атрибута й вільних очок', () => {
  const perk = { requiredLevel: 15, perkCost: 2 };
  assert.equal(perkState(perk, { attributeValue: 14, freePoints: 9 }), 'locked-attribute');
  assert.equal(perkState(perk, { attributeValue: 15, freePoints: 1 }), 'locked-points');
  assert.equal(perkState(perk, { attributeValue: 15, freePoints: 2 }), 'available');
});
test('DPS рахується за формулою', () => {
  const w = weapons.find((x) => x.id === 'wpn-malorian');
  const expected = w.damage * (1 + (w.critChance / 100) * (w.critDamage / 100)) * (1 + (w.headshotMult / 100) * 0.35) * w.attackSpeed;
  assert.equal(calculateWeaponDps(w), Math.round(expected));
});
test('правильний білд проходить перевірку', () => {
  assert.equal(validateBuildPayload(base, attributes, weapons).valid, true);
});
test('зайві очки атрибутів дають помилку', () => {
  const bad = { ...base, level: 1 };
  assert.match(validateBuildPayload(bad, attributes, weapons).errors.join(' '), /Забагато очок атрибутів/);
});
test('перк без потрібного атрибута дає помилку', () => {
  const bad = { ...base, attributes: { ...base.attributes, reflexes: 3 } };
  assert.match(validateBuildPayload(bad, attributes, weapons).errors.join(' '), /потребує/);
});
test('усі готові білди відповідають правилам', () => {
  for (const b of builds) assert.deepEqual(validateBuildPayload(b, attributes, weapons).errors, [], b.name);
});
test('синергія лишається в межах 20–100', () => {
  for (const b of builds) {
    const { synergy } = evaluateBuildMetrics(b, weapons, attributes);
    assert.ok(synergy >= 20 && synergy <= 100);
  }
});
