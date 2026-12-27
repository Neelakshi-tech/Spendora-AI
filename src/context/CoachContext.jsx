import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useData } from './DataContext';
import { useAuth } from './AuthContext';
import { COACH_ACTIONS } from '../lib/coachLogic';

const CoachContext = createContext(null);
let localId = 0;

export function CoachProvider({ children }) {
  const { chat, setChat, actions, today } = useData();
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState([]); // local-only error bubbles
  const busy = useRef(false);

  const send = useCallback(async (text, action) => {
    const message = (text || (action && COACH_ACTIONS[action]?.prompt) || '').trim();
    if (!message || busy.current) return;
    busy.current = true; setSending(true); setErrors([]);
    const history = chat.slice(-6).map((m) => ({ role: m.role, content: m.content }));
    const tempUser = { id: `tmp-${++localId}`, role: 'user', content: message, created_at: new Date().toISOString() };
    setChat((l) => [...l, tempUser]);
    actions.addChat('user', message).catch(() => {}); // history is a convenience; don't block the answer on it
    try {
      const { data: s } = await supabase.auth.getSession();
      const token = s.session?.access_token;
      if (!token) throw Object.assign(new Error('auth'), { status: 401 });
      let res;
      try {
        res = await fetch('/api/coach', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ message, action, today, history }) });
      } catch { throw Object.assign(new Error('Cannot reach Spendora Buddy. Check your connection and try again.'), { status: 0 }); }
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) throw Object.assign(new Error(res.status === 404 ? "Buddy's server isn't running here. Start the app with `npm run dev`, or deploy the /api folder (see README)." : 'Buddy returned an unexpected response. Please try again.'), { status: res.status });
      const data = await res.json();
      if (!res.ok) throw Object.assign(new Error(data.message || 'Buddy ran into a problem.'), { status: res.status, code: data.error });
      const meta = { facts: data.facts, mode: data.mode, notice: data.notice, intent: data.intent, model: data.model, verified: data.verified, sources: data.sources };
      const reply = { id: `tmp-${++localId}`, role: 'assistant', content: data.suggestions, meta, created_at: new Date().toISOString() };
      setChat((l) => [...l, reply]);
      actions.addChat('assistant', data.suggestions, meta).catch(() => {});
    } catch (e) {
      if (e.status === 401) { signOut(); }
      setErrors([{ id: `err-${++localId}`, message: e.message || 'Something went wrong.', retry: { text: message, action } }]);
    } finally { busy.current = false; setSending(false); }
  }, [chat, setChat, actions, today, signOut]);

  const ask = useCallback((text, action) => { setOpen(true); return send(text, action); }, [send]);
  const clear = useCallback(async () => { await actions.clearChat(); setErrors([]); }, [actions]);

  const value = useMemo(() => ({ open, setOpen, sending, errors, send, ask, clear, messages: chat }), [open, sending, errors, send, ask, clear, chat]);
  return <CoachContext.Provider value={value}>{children}</CoachContext.Provider>;
}

export const useCoach = () => useContext(CoachContext);
