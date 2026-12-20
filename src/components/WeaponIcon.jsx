import React from 'react';

/**
 * Власні силуети класів зброї. Основа темніша, вирізи й деталі світліші,
 * тому іконка читається і в таблиці, і на великій плитці.
 */
const SHAPES = {
  Pistol: {
    box: '22 8 106 62',
    body: 'M30 17h86l5 4v10h-9l-2 4H88l-3 4H74l-9 21H42l7-24-5-2-4-6-10-2z',
    detail: 'M34 21h30v3H34zM70 21h3v8h-3zM77 21h3v8h-3zM84 21h3v8h-3zM96 21h20v3H96zM52 41h15l-5 13H48zM76 34h9l-1 3h-9z',
  },
  Revolver: {
    box: '30 6 104 62',
    body: 'M38 20h14l4-5h26l4 5h42v8h-8v5H88l-3 6H74l-10 21H42l7-22-9-4-7-9z',
    detail: 'M58 20h20v4H58zM58 27h20v5H58zM92 22h32v2H92zM53 41h13l-5 13H49zM76 35h8l-1 3h-8z',
  },
  SMG: {
    body: 'M8 20h22v5h10v-7h64l3 4h28v6h-12v5H92l-4 6v20H74V39h-8l-7 17H43l6-21H30v7H8z',
    detail: 'M13 25h12v12H13zM46 22h34v3H46zM84 22h3v7h-3zM91 22h3v7h-3zM98 22h3v7h-3zM77 43h8v12h-8z',
  },
  Rifle: {
    body: 'M4 22h26l6 3h8v-7h12v-5h30v5h30v5h38v4h-12v5h-26l-4 3H92l5 21H83l-6-21h-9l-6 17H48l5-18H36L22 42H4z',
    detail: 'M9 27h16v8L18 37H9zM60 16h22v2H60zM50 23h34v3H50zM92 23h4v6h-4zM100 23h4v6h-4zM108 23h4v6h-4zM86 39h5l3 12h-5z',
  },
  Shotgun: {
    body: 'M4 25h24l14-5h28v-2h82v6h-6v4h-12v6H92v-5H76l-5 4H58l-8 5-22 10H4z',
    detail: 'M9 30h17l16-5v5L26 37H9zM50 23h18v3H50zM74 20h74v2H74zM96 28h3v5h-3zM103 28h3v5h-3zM110 28h3v5h-3zM117 28h3v5h-3z',
  },
  Sniper: {
    body: 'M2 27h26l5 2h13l3-4h8v-5h-6v-7h36v7h-6v5h20v2h44v-3h13v9h-13v-3h-44v4H82v11H71V34h-8l-5 15H46l4-14H34L22 42H2z',
    detail: 'M7 31h16v3l-6 3H7zM56 15h26v3H56zM62 20h14v5H62zM54 28h22v2H54zM86 28h14v2H86z',
  },
  Melee: {
    body: 'M6 44l3-7 40-9 1-6 5-1 2 6 50-12 34-11 16-1-9 8-38 13-50 12 1 6-5 2-3-6z',
    detail: 'M13 41l33-8 1 3-32 7zM62 30l48-11 30-10-28 13-49 11z',
  },
};

export default function WeaponIcon({ category, className = '', title }) {
  const shape = SHAPES[category] || SHAPES.Pistol;
  return (
    <svg
      viewBox={shape.box || '0 0 160 64'}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d={shape.body} fill="currentColor" />
      <path d={shape.detail} className="fill-graphite-950" fillOpacity="0.55" />
    </svg>
  );
}
