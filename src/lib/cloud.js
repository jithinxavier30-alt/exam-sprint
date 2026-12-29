// Google sign-in and Firestore. Loaded only when the learner opens sync, so the app starts fast.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, doc, getDoc, getDocs, setDoc, collection } from 'firebase/firestore';
import { firebaseConfig } from '../firebase-config.js';
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
export const watchUser = f => onAuthStateChanged(auth, f);
export const signIn = () => signInWithPopup(auth, new GoogleAuthProvider());
export const leave = () => signOut(auth);
const clean = x => JSON.parse(JSON.stringify(x));

export async function pull(uid) {
  const [s, b] = await Promise.all([getDoc(doc(db, 'sprints', uid)), getDocs(collection(db, 'sprints', uid, 'batches'))]);
  return { cloud: s.exists() ? s.data() : null, batches: b.docs.map(d => d.data()) };
}
const sent = new Set();
export async function push(uid, s) {
  for (const b of s.batches) if (!sent.has(uid + b.batchId)) { await setDoc(doc(db, 'sprints', uid, 'batches', b.batchId), clean(b)); sent.add(uid + b.batchId); }
  const { batches, ...rest } = s;
  await setDoc(doc(db, 'sprints', uid), clean(rest));
}
