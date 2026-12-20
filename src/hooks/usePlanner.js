import { useMemo } from 'react';
import {
  MAX_ATTRIBUTE,
  MIN_ATTRIBUTE,
  attributeBudget,
  perkBudget,
  perkCostTotal,
  perkIndex,
  perkState,
  sumAttributes,
} from '../utils/calculations';

/** Правила прокачки для сторінок «Прокачка» і «Конструктор». */
export function usePlanner(draft, setDraft, attributesData) {
  const index = useMemo(() => perkIndex(attributesData || []), [attributesData]);
  const attributesUsed = sumAttributes(draft.attributes);
  const attributesTotal = attributeBudget(draft.level);
  const perksUsed = perkCostTotal(draft.perks, index);
  const perksTotal = perkBudget(draft.level, draft.skillPoints);

  return {
    attributesUsed,
    attributesTotal,
    perksUsed,
    perksTotal,
    stateOf: (perk, attrKey) =>
      perkState(perk, {
        attributeValue: draft.attributes[attrKey],
        learned: draft.perks.includes(perk.id),
        freePoints: perksTotal - perksUsed,
      }),
    setAttribute(key, value) {
      setDraft((d) => {
        const free = attributeBudget(d.level) - sumAttributes(d.attributes);
        const cap = Math.max(d.attributes[key], d.attributes[key] + free);
        const next = Math.min(Math.max(value, MIN_ATTRIBUTE), MAX_ATTRIBUTE, cap);
        const attributes = { ...d.attributes, [key]: next };
        // Перк зникає, якщо атрибут упав нижче його вимоги.
        const perks = d.perks.filter((id) => {
          const perk = index.get(id);
          return perk && attributes[perk.attrKey] >= perk.requiredLevel;
        });
        return { ...d, attributes, perks };
      });
    },
    togglePerk(id) {
      setDraft((d) => ({
        ...d,
        perks: d.perks.includes(id) ? d.perks.filter((x) => x !== id) : [...d.perks, id],
      }));
    },
  };
}
