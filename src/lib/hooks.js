import { useCallback, useEffect, useRef, useState } from 'react';

/** Wrap an async action so double-clicks / double-taps cannot submit twice. */
export function useSubmit(fn) {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const latest = useRef(fn);
  latest.current = fn;
  const run = useCallback(async (...args) => {
    if (lock.current) return undefined;
    lock.current = true; setBusy(true);
    try { return await latest.current(...args); } finally { lock.current = false; setBusy(false); }
  }, []);
  return [run, busy];
}

export function useOutsideClick(ref, handler, active = true) {
  useEffect(() => {
    if (!active) return undefined;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) handler(); };
    const k = (e) => { if (e.key === 'Escape') handler(); };
    document.addEventListener('mousedown', h); document.addEventListener('touchstart', h); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('touchstart', h); document.removeEventListener('keydown', k); };
  }, [ref, handler, active]);
}

export function useDocumentTitle(title) {
  useEffect(() => { document.title = title ? `${title} · Spendora AI` : 'Spendora AI'; }, [title]);
}
