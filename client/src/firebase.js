import { initializeApp } from 'firebase/app';
// Firebase web config comes from the client Vercel project's VITE_FIREBASE_*
// variables (see client/.env.example). When unset, Google sign-in is hidden
// and the rest of the app (email/Facebook/Instagram) keeps working.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
export const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
