"use client";

import { useEffect, useRef, useState } from 'react';

/** A claim that does not survive scrutiny: " by hand" fades out the moment anyone touches, hovers or selects it. */
export default function ByHand() {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<'here' | 'going' | 'gone'>('here');
  const go = () => setState((s) => (s === 'here' ? 'going' : s));

  useEffect(() => {
    const onSelect = () => {
      const sel = document.getSelection();
      if (ref.current && sel && !sel.isCollapsed && sel.containsNode(ref.current, true)) go();
    };
    document.addEventListener('selectionchange', onSelect);
    return () => document.removeEventListener('selectionchange', onSelect);
  }, []);

  useEffect(() => {
    if (state !== 'going') return;
    const t = setTimeout(() => setState('gone'), 750);
    return () => clearTimeout(t);
  }, [state]);

  if (state === 'gone') return null;
  return (
    <em
      ref={ref}
      className={state === 'going' ? 'by-hand going' : 'by-hand'}
      onPointerEnter={go}
      onPointerDown={go}
      onTouchStart={go}
      onClick={go}
      onFocus={go}
    >
      {' '}by hand
    </em>
  );
}
