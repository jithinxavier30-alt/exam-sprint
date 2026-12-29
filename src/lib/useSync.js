import { useEffect, useRef, useState } from 'react';
import { configured } from '../firebase-config.js';
import { mergeState } from './merge.js';
const plain = e => /permission/i.test(`${e?.code} ${e?.message}`) ? 'Signed in, but the Firebase rules do not allow saving yet. Publish firestore.rules in the Firebase console.' : /popup-closed|cancelled/i.test(e?.code) ? 'Sign-in was closed.' : /unauthorized-domain/i.test(e?.code) ? 'Add this web address in Firebase: Authentication > Settings > Authorized domains.' : 'Could not sync. Your progress is still saved on this device.';
// Syncs at sign-in, and a few seconds after each change.
export function useSync(state, setState) {
  const on = __CLOUD__ && configured, api = useRef(null), latest = useRef(state), synced = useRef(null), busy = useRef(false);
  const [user, setUser] = useState(null), [msg, setMsg] = useState(''); latest.current = state;
  const sync = async u => {
    if (!u || busy.current) return; busy.current = true;
    try {
      const { cloud, batches } = await api.current.pull(u.uid), m = mergeState(latest.current, cloud, batches);
      setState(s => mergeState(s, cloud, batches)); await api.current.push(u.uid, m); synced.current = m.updatedAt; setMsg('Synced.');
    } catch (e) { setMsg(plain(e)); }
    busy.current = false;
  };
  useEffect(() => {
    if (!on) return; let stop, off = false;
    import('./cloud.js').then(m => { if (off) return; api.current = m; stop = m.watchUser(u => { setUser(u); if (u) sync(u); }); }).catch(() => setMsg('Sync could not load.'));
    return () => { off = true; stop?.(); };
  }, []);
  useEffect(() => { if (!user || state.updatedAt === synced.current) return; const t = setTimeout(() => sync(user), 4000); return () => clearTimeout(t); }, [state.updatedAt, user]);
  return { on, user, msg, sync: () => sync(user), signIn: () => api.current ? api.current.signIn().catch(e => setMsg(plain(e))) : setMsg('Still loading. Try again in a moment.'), leave: () => api.current?.leave() };
}
