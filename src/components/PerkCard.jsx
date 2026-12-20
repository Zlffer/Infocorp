import React from 'react';
import { Check, Lock, Plus } from 'lucide-react';
import Mentions from './Mentions';
import { plural } from '../utils/text';

/** Перк із двома умовами: рівень атрибута та вільні очки перків. */
export default function PerkCard({ highlighted, perk, state, attributeName, attributeValue, freePoints, onToggle }) {
  const cost = `${perk.perkCost} ${plural(perk.perkCost, 'очко', 'очки', 'очок')}`;
  const learned = state === 'learned';
  const locked = state.startsWith('locked');
  return (
    <article
      id={perk.id}
      className={`flex scroll-mt-24 flex-col gap-3 border p-4 ${highlighted ? 'outline outline-2 outline-offset-2 outline-ink-primary ' : ''}${learned ? 'border-signal-red bg-signal-wash' : locked ? 'border-graphite-700 bg-graphite-950' : 'border-graphite-600 bg-graphite-850'}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <h4 className={`font-sans text-base font-semibold ${locked ? 'text-ink-secondary' : 'text-ink-primary'}`}>{perk.nameUa}</h4>
          <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-primary">{cost}</span>
        </div>
        <p className="text-sm text-ink-muted">{perk.name}, {attributeName} {perk.requiredLevel}</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary"><Mentions self={perk.id}>{perk.effect}</Mentions></p>
      </div>
      <div className="mt-auto">
        {locked ? (
          <p className="flex min-h-[44px] items-center gap-2 text-sm text-ink-secondary">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            {state === 'locked-attribute'
              ? `Підніми «${attributeName}» ще на ${perk.requiredLevel - attributeValue}`
              : `Бракує очок перків: ${perk.perkCost - Math.max(0, freePoints)}`}
          </p>
        ) : (
          <button
            type="button"
            aria-pressed={learned}
            onClick={onToggle}
            className={`btn w-full ${learned ? 'border border-signal-red text-ink-primary hover:bg-graphite-800' : 'btn-secondary'}`}
          >
            {learned ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
            {learned ? 'Вивчено, прибрати' : `Вивчити за ${cost}`}
          </button>
        )}
      </div>
    </article>
  );
}
