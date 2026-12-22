import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  projectId: "fundamental-math-1xjsq",
  appId: "1:482207703046:web:3f6954a217c4c02bcb2387",
  apiKey: "AIzaSyAsDsWf0tl7RygOaoRctEmRjUobYJJzUew",
  authDomain: "fundamental-math-1xjsq.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-sssupermarketscr-74dcf0a6-89aa-4c55-bc21-4051ddf95a26",
  storageBucket: "fundamental-math-1xjsq.firebasestorage.app",
  messagingSenderId: "482207703046",
  measurementId: "",
  oAuthClientId: "482207703046-rhmr84t0u626j4saard75pdhm0sq30pn.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export default app;
