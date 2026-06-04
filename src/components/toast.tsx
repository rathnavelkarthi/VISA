'use client';

import React, { useEffect, useState, useCallback } from 'react';

export interface ToastMsg { id: number; text: string }

/**
 * Single-line, tracking-widest toast row pinned to the bottom of the viewport.
 * Fixed positioning — never shifts layout. Auto-dismiss after 3s.
 * Replaces alert() across the M-design surface.
 */
export function useToast() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const push = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, text }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000);
  }, []);

  const node = (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => (
        <div
          key={t.id}
          onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
          className="rounded-none pointer-events-auto cursor-pointer border border-m-red bg-canvas text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest font-mono shadow-[0_0_0_1px_var(--color-m-red)]"
          role="status"
        >
          {t.text}
        </div>
      ))}
    </div>
  );

  return { push, node };
}

/** Skeleton placeholder — hairline div with opacity pulse. Use to prevent layout reflow. */
export function Skeleton({ w = 'w-24', h = 'h-3' }: { w?: string; h?: string }) {
  return <div className={`${w} ${h} bg-hairline rounded-none animate-pulse`} aria-hidden />;
}

/** Loading stamp + caller-supplied skeleton block. Replaces "Loading…" plain text. */
export function LoadingBlock({ children }: { children?: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <span className="text-[10px] font-bold uppercase tracking-widest text-muted font-mono">Loading…</span>
      <div className="space-y-2">{children}</div>
    </div>
  );
}
