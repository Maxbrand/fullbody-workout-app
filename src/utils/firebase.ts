import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  Firestore,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

export const firebaseConfig = {
  projectId: 'ab-workout-coach-max',
  appId: '1:736284577294:web:80f150f8417dfa9fd0f65f',
  storageBucket: 'ab-workout-coach-max.firebasestorage.app',
  apiKey: 'AIzaSyCY6J_bEmJKDNy_QcYtUSUpRwlRXMMytww',
  authDomain: 'ab-workout-coach-max.firebaseapp.com',
  messagingSenderId: '736284577294',
};

// Use first-party authDomain on the web.app host so iOS Safari / standalone PWAs
// avoid third-party storage/ITP issues during redirect sign-in flows.
const effectiveAuthDomain =
  typeof window !== 'undefined' && window.location.hostname === 'ab-workout-coach-max.web.app'
    ? 'ab-workout-coach-max.web.app'
    : firebaseConfig.authDomain;

export const app = initializeApp({
  ...firebaseConfig,
  authDomain: effectiveAuthDomain,
});

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let dbInstance: Firestore;
try {
  dbInstance = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch {
  dbInstance = getFirestore(app);
}

export const db = dbInstance;
