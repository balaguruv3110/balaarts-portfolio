// Firebase web settings are public identifiers, not server secrets. Keep admin access
// protected with the Firebase rules in firestore.rules and storage.rules.
export const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  appId: "YOUR_FIREBASE_APP_ID"
};

// Use the same exact email in firestore.rules and storage.rules.
export const ADMIN_EMAIL = "YOUR_ADMIN_EMAIL";
export const CONTACT_EMAIL = "";
