import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore, doc, getDocFromServer } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);

// Set persistence once at startup
setPersistence(auth, browserLocalPersistence).catch(err => console.error("Persistence failed:", err));

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let loginPromise: Promise<any> | null = null;

export const loginWithGoogle = async () => {
  if (loginPromise) return loginPromise;

  loginPromise = (async () => {
    try {
      // Use popup but handle common iframe and pending promise issues
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error: any) {
      if (error.code === 'auth/popup-blocked') {
        alert('Please allow popups for this site to sign in.');
      } else if (error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
        console.warn("Login cancelled.");
      } else if (error.code === 'auth/internal-error' && error.message.includes('Pending promise')) {
        console.error("Firebase Internal Error: Pending promise was never set. Attempting to recover...");
        // Reloading might be the only way to clear internal auth state if it's stuck
        // window.location.reload(); 
      } else {
        console.error("Login Error:", error);
      }
      throw error;
    } finally {
      loginPromise = null;
    }
  })();

  return loginPromise;
};
