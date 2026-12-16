import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { browserLocalPersistence, getAuth, setPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getRemoteConfig } from 'firebase/remote-config';

export const firebaseConfig = {
  apiKey: "AIzaSyASVRyzruzIFKDofzjqZUYjMaEz-Q7RQjw",
  authDomain: "car-activity-log.firebaseapp.com",
  projectId: "car-activity-log",
  storageBucket: "car-activity-log.firebasestorage.app",
  messagingSenderId: "1050502217992",
  appId: "1:1050502217992:web:55a1e0e63ab969d5d8ecbd",
  measurementId: "G-FBP15Q2Q38"
};

const app = initializeApp(firebaseConfig);

export let analytics: Analytics | null = null;
isSupported().then((supported) => {
  if (supported) {
    analytics = getAnalytics(app);
  }
});

export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn('Failed to set auth persistence:', err);
});
export const db = getFirestore(app);
export const remoteConfig = getRemoteConfig(app);
remoteConfig.settings.minimumFetchIntervalMillis = 60_000;
remoteConfig.defaultConfig = {
  gemini_api_key: '',
  gemini_model_name: 'gemini-2.0-flash',
  gemini_temperature: 0.7,
  gemini_prompt: 'You are an expert car mechanic AI. Be concise, practical, and helpful.',
};

export default app;
