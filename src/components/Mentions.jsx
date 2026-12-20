import React from 'react';
import { Link } from 'react-router-dom';
import { splitMentions } from '../../shared/mentions';
import { useApp } from '../context/AppContext';

/**
 * Повертає функцію, що перетворює масив текстів на вміст із посиланнями.
 * В одному масиві кожен запис стає посиланням лише при першій згадці. self: запис, який зараз відкрито.
 */
export function useLinker(self) {
  const { mentions } = useApp();
  return (texts) => {
    const seen = new Set();
    return texts.map((text) =>
      splitMentions(text, mentions, { self, seen }).map((part, i) =>
        typeof part === 'string' ? part : (
          <Link key={i} to={part.entry.url} title={part.entry.label} className="relative z-10 text-ink-primary underline decoration-signal-red decoration-1 underline-offset-4 transition-colors hover:text-signal-bright">
            {part.text}
          </Link>
        ),
      ),
    );
  };
}

/** Один текст із посиланнями на згадані записи. */
export default function Mentions({ children, self }) {
  return <>{useLinker(self)([children])[0]}</>;
}
