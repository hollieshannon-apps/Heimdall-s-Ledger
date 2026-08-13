import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";

// Fill these in from your Firebase project settings (Project settings → General →
// "Your apps" → SDK setup and configuration). See README.md for the full walkthrough.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Mirrors the shape of the Claude-artifact `window.storage` API that App.jsx was
// originally written against — get/set/delete a JSON-string value by key. This is
// the ONLY thing that changed to make the app run standalone: everywhere App.jsx
// used to call `window.storage.get(...)` it now imports and calls `storage.get(...)`
// from this file instead. The `shared` argument is accepted for compatibility but
// has no effect — every key here is shared, because the whole point of this app is
// one ledger visible to the whole family. There is no per-user storage or login.
//
// Keys are stored as individual documents in a "heimdall_kv" Firestore collection,
// one document per key, with the JSON string in a `value` field.
export const storage = {
  async get(key /* , shared */) {
    const snap = await getDoc(doc(db, "heimdall_kv", key));
    if (!snap.exists()) return null;
    return { key, value: snap.data().value, shared: true };
  },
  async set(key, value /* , shared */) {
    await setDoc(doc(db, "heimdall_kv", key), { value, updatedAt: Date.now() });
    return { key, value, shared: true };
  },
  async delete(key /* , shared */) {
    await deleteDoc(doc(db, "heimdall_kv", key));
    return { key, deleted: true, shared: true };
  },
};
