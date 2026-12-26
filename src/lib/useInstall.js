import { useEffect, useState } from 'react';

/** Lets Settings offer an "Install app" button where the browser supports it. */
export function useInstall() {
  const [evt, setEvt] = useState(null);
  const [installed, setInstalled] = useState(() => window.matchMedia?.('(display-mode: standalone)').matches || false);
  useEffect(() => {
    const before = (e) => { e.preventDefault(); setEvt(e); };
    const done = () => { setInstalled(true); setEvt(null); };
    window.addEventListener('beforeinstallprompt', before); window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', before); window.removeEventListener('appinstalled', done); };
  }, []);
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return { installed, canPrompt: Boolean(evt), isIOS, prompt: async () => { if (!evt) return; evt.prompt(); await evt.userChoice; setEvt(null); } };
}
