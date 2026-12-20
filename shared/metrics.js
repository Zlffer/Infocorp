export const ATTRIBUTE_KEYS = ['body', 'reflexes', 'technical', 'intelligence', 'cool'];
export const MIN_ATTRIBUTE = 3;
export const MAX_ATTRIBUTE = 20;
export const OPERATING_SYSTEMS = ['Cyberdeck', 'Sandevistan', 'Berserk'];
export const MAX_LEVEL = 60;
export const MAX_SKILL_POINTS = 21; // бонусні очки перків за прокачку навичок

export const ATTR_LABELS_UA = {
  body: 'Тіло',
  reflexes: 'Рефлекси',
  technical: 'Техніка',
  intelligence: 'Інтелект',
  cool: 'Холоднокровність',
};

/** На 1 рівні Ві має 22 очки атрибутів (5 × 3 + 7), далі +1 за рівень. На 60 рівні їх 81. */
export function attributeBudget(level) {
  return 21 + level;
}

/** +1 очко перків за кожен рівень після першого та до 21 за навички. На 60 рівні їх 80. */
export function perkBudget(level, skillPoints = 0) {
  return level - 1 + skillPoints;
}

export function sumAttributes(attributes) {
  return ATTRIBUTE_KEYS.reduce((sum, key) => sum + (Number(attributes?.[key]) || 0), 0);
}

export function perkIndex(attributesData) {
  return new Map(
    attributesData.flatMap((attr) =>
      attr.perks.map((perk) => [perk.id, { ...perk, attrKey: attr.id, attrName: attr.nameUa }]),
    ),
  );
}

export function perkCostTotal(perkIds, index) {
  return perkIds.reduce((sum, id) => sum + (index.get(id)?.perkCost || 0), 0);
}

/**
 * Стан перка: спершу має вистачати рівня атрибута, потім вільних очок перків.
 * Повертає learned | locked-attribute | locked-points | available.
 */
export function perkState(perk, { attributeValue, learned, freePoints }) {
  if (learned) return 'learned';
  if (attributeValue < perk.requiredLevel) return 'locked-attribute';
  if (freePoints < perk.perkCost) return 'locked-points';
  return 'available';
}

const clampInt = (value, min, max, fallback) => {
  const n = Number(value);
  return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/**
 * Обчислює ефективний DPS зброї з урахуванням модифікаторів критів, голови та типу технології.
 */
export function calculateWeaponDps(weapon) {
  if (!weapon) return 0;
  const baseDamage = Number(weapon.damage) || 0;
  const attackSpeed = Number(weapon.attackSpeed) || 1;
  const critChance = (Number(weapon.critChance) || 0) / 100;
  const critDamage = (Number(weapon.critDamage) || 0) / 100;
  const headshotBonus = weapon.category === 'Melee' ? 1 : 1 + ((Number(weapon.headshotMult) || 0) / 100) * 0.35;
  const techBonus = weapon.techType === 'Tech' ? 1.12 : weapon.techType === 'Smart' ? 1.05 : 1;

  const expectedHit = baseDamage * (1 + critChance * critDamage) * headshotBonus * techBonus;
  return Math.round(expectedHit * attackSpeed);
}

/**
 * Валідує розподіл атрибутів і вибрані перки для білду.
 */
export function validateBuildPayload(payload, attributesData, weaponsData) {
  const errors = [];
  const level = clampInt(payload.level, 1, MAX_LEVEL, MAX_LEVEL);
  const skillPoints = clampInt(payload.skillPoints, 0, MAX_SKILL_POINTS, 0);
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';

  if (name.length < 2 || name.length > 60) {
    errors.push('Назва білду має містити від 2 до 60 символів.');
  }

  const attrs = payload.attributes || {};
  let totalPoints = 0;

  for (const key of ATTRIBUTE_KEYS) {
    const val = Number(attrs[key]);
    if (!Number.isInteger(val) || val < MIN_ATTRIBUTE || val > MAX_ATTRIBUTE) {
      errors.push(`«${ATTR_LABELS_UA[key]}» має бути цілим числом від ${MIN_ATTRIBUTE} до ${MAX_ATTRIBUTE}.`);
    } else {
      totalPoints += val;
    }
  }

  if (totalPoints > attributeBudget(level)) {
    errors.push(`Забагато очок атрибутів для ${level} рівня: ${totalPoints} з ${attributeBudget(level)}.`);
  }

  const perkMap = perkIndex(attributesData);

  const selectedPerks = Array.isArray(payload.perks) ? [...new Set(payload.perks)] : [];
  for (const perkId of selectedPerks) {
    const perk = perkMap.get(perkId);
    if (!perk) {
      errors.push(`Невідомий перк: ${perkId}.`);
      continue;
    }
    const attrVal = Number(attrs[perk.attrKey]) || 0;
    if (attrVal < perk.requiredLevel) {
      errors.push(
        `Перк «${perk.nameUa}» потребує «${perk.attrName}» ${perk.requiredLevel}, зараз ${attrVal}.`,
      );
    }
  }

  const perkPoints = perkCostTotal(selectedPerks, perkMap);
  if (perkPoints > perkBudget(level, skillPoints)) {
    errors.push(`Не вистачає очок перків: потрібно ${perkPoints}, доступно ${perkBudget(level, skillPoints)}.`);
  }

  const weaponIds = new Set(weaponsData.map((w) => w.id));
  const selectedWeapons = Array.isArray(payload.weaponIds)
    ? [...new Set(payload.weaponIds.filter(Boolean))].slice(0, 3)
    : [];

  for (const wId of selectedWeapons) {
    if (!weaponIds.has(wId)) {
      errors.push(`Невідома зброя: ${wId}.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      name,
      level,
      skillPoints,
      role: typeof payload.role === 'string' && payload.role.trim() ? payload.role.trim().slice(0, 40) : 'Соло',
      playstyle: typeof payload.playstyle === 'string' ? payload.playstyle.trim().slice(0, 260) : '',
      operatingSystem:
        OPERATING_SYSTEMS.includes(payload.operatingSystem) ? payload.operatingSystem : 'Cyberdeck',
      attributes: Object.fromEntries(ATTRIBUTE_KEYS.map((k) => [k, Number(attrs[k]) || MIN_ATTRIBUTE])),
      perks: selectedPerks,
      weaponIds: selectedWeapons,
      dlcRequired: Boolean(payload.dlcRequired),
    },
  };
}

/**
 * Обчислює похідні бойові характеристики та рейтинг синергії білду.
 */
export function evaluateBuildMetrics(build, weaponsData, attributesData) {
  const { body, reflexes, technical, intelligence, cool } = build.attributes;
  const selectedWeapons = (build.weaponIds || [])
    .map((id) => weaponsData.find((w) => w.id === id))
    .filter(Boolean);

  const avgDps =
    selectedWeapons.length > 0
      ? Math.round(
          selectedWeapons.reduce((acc, w) => acc + calculateWeaponDps(w), 0) / selectedWeapons.length,
        )
      : 0;

  const maxHp = 220 + body * 14 + technical * 3;
  const armor = 120 + technical * 28 + body * 12;
  const ram = Math.max(4, Math.round(4 + intelligence * 0.9));
  const critChance = Math.min(95, Math.round(5 + reflexes * 1.4 + cool * 1.1));
  const cyberwareCapacity = 100 + technical * 8 + body * 2;
  const totalPoints = body + reflexes + technical + intelligence + cool;

  // Розрахунок синергії зброї, ОС та атрибутів (0..100)
  let synergy = 45;
  const tips = [];

  for (const w of selectedWeapons) {
    if (w.techType === 'Smart' && intelligence >= 15) synergy += 10;
    else if (w.techType === 'Smart' && intelligence < 9) {
      synergy -= 6;
      tips.push(`Для Smart-зброї «${w.name}» підніми Інтелект хоча б до 9, а краще до 15.`);
    }

    if (w.techType === 'Tech' && technical >= 15) synergy += 10;
    else if (w.techType === 'Tech' && technical < 9) {
      synergy -= 6;
      tips.push(`Tech-зброя «${w.name}» розкривається з Технікою від 15.`);
    }

    if (w.category === 'Melee' && reflexes >= 15) synergy += 10;
    if (['Pistol', 'Revolver', 'Sniper'].includes(w.category) && cool >= 15) synergy += 9;
    if (w.category === 'Shotgun' && body >= 15) synergy += 9;
  }

  if (build.operatingSystem === 'Cyberdeck' && intelligence >= 15) synergy += 12;
  else if (build.operatingSystem === 'Cyberdeck' && intelligence < 9) {
    synergy -= 8;
    tips.push('Cyberdeck потребує Інтелекту від 15, інакше бракуватиме RAM.');
  }

  if (build.operatingSystem === 'Sandevistan' && reflexes >= 15) synergy += 12;
  if (build.operatingSystem === 'Berserk' && body >= 15) synergy += 12;
  if ((build.perks || []).length >= 4) synergy += 8;

  if (selectedWeapons.length === 0) {
    tips.push('Додай хоча б одну зброю, щоб побачити середній DPS і точнішу синергію.');
  }
  const level = build.level || MAX_LEVEL;
  const remainingPoints = attributeBudget(level) - totalPoints;
  if (remainingPoints < 0) tips.unshift(`Забагато очок атрибутів для ${level} рівня: зайві ${-remainingPoints}.`);
  else if (remainingPoints > 10) tips.push(`Можна розподілити ще ${remainingPoints} очок атрибутів.`);

  const index = perkIndex(attributesData);
  const perkIds = (build.perks || []).filter((id) => index.has(id));
  const perkCount = perkIds.length;
  const perkPointsUsed = perkCostTotal(perkIds, index);
  const perkPointsTotal = perkBudget(level, build.skillPoints || 0);
  if (perkPointsUsed > perkPointsTotal) {
    tips.unshift(`Не вистачає очок перків: потрібно ${perkPointsUsed}, доступно ${perkPointsTotal}.`);
  }

  synergy = Math.max(20, Math.min(100, Math.round(synergy)));
  const combatRating = Math.round(avgDps * 0.45 + maxHp * 0.4 + armor * 0.2 + synergy * 3.2 + perkCount * 18);

  return {
    totalPoints,
    attributePointsTotal: attributeBudget(level),
    remainingPoints,
    perkPointsUsed,
    perkPointsTotal,
    maxHp,
    armor,
    ram,
    critChance,
    cyberwareCapacity,
    avgDps,
    synergy,
    combatRating,
    perkCount,
    tips: tips.slice(0, 3),
  };
}
