import React from 'react';

export default function TacticalPanel({
  children,
  className = '',
  accent = false,
  padding = 'p-5',
  as: Component = 'section',
}) {
  return (
    <Component
      className={`tactical-panel ${accent ? 'tactical-panel-accent' : ''} ${padding} ${className}`}
    >
      {children}
    </Component>
  );
}
