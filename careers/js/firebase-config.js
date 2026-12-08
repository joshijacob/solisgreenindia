import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// Careers uses the main Solis project (the same one as Leads, Quotes and Team & Access).
// Staff signed in at /Login/ are recognised here too; access is checked by firestore.rules and storage.rules.
const firebaseConfig = {
  apiKey: "AIzaSyB8XGJKxo9jTJDB7UtMpQBuoCT_wqHdEfQ",
  authDomain: "studio-5037599641-c95bb.firebaseapp.com",
  projectId: "studio-5037599641-c95bb",
  storageBucket: "studio-5037599641-c95bb.firebasestorage.app",
  messagingSenderId: "926423630278",
  appId: "1:926423630278:web:863385eebd09961c49f2c7"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
