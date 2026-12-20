import React, { useEffect, useState } from 'react';

/** Незворотна дія: перше натискання питає, друге виконує. */
export default function ConfirmButton({ onConfirm, children, question, className = 'btn btn-secondary' }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return undefined;
    const timer = setTimeout(() => setAsking(false), 6000);
    return () => clearTimeout(timer);
  }, [asking]);

  return (
    <button
      type="button"
      className={asking ? 'btn border border-signal-red bg-signal-wash text-ink-primary' : className}
      onBlur={() => setAsking(false)}
      onClick={() => {
        if (asking) onConfirm();
        setAsking(!asking);
      }}
    >
      {asking ? question : children}
    </button>
  );
}
