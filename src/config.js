// kinn settings. This is the only file you need to edit.
// Firebase web app settings (safe to publish: your data is protected by the security rules).
window.KINN_CONFIG = {
  firebase: {
    apiKey: "AIzaSyCSazh3fDfs77-UYweUPbt5yCTxddx97n8",
    authDomain: "kinn-d90ff.firebaseapp.com",
    projectId: "kinn-d90ff",
    storageBucket: "kinn-d90ff.firebasestorage.app",
    messagingSenderId: "810328580058",
    appId: "1:810328580058:web:7e6403cb0673c0a9622ae3"
  },
  // App Check (stops scripts and bots from using your database). Create a reCAPTCHA v3 key in the Firebase console
  // (App Check > Apps > Register > reCAPTCHA), paste the SITE key here, then turn on "Enforce" for Firestore.
  appCheckKey: "",
  // Phone notifications: the kinnfit-push Cloudflare Worker and its public key (safe to publish).
  pushUrl: "https://push.kinnfit.com",
  // The live website. Links shared from the Android/iOS app point here (src/native.js).
  siteUrl: "https://kinnfit.com",
  pushKey: "BJSx-1fVsb0sy2piV4WJzDY7D5XDeVngG8zNidnDL2q6GUz_QQzn6vYx9ue2Bdmuu3gQ1brtbIJEAMRzoqvsQ64",
  // Shown on the Terms and Privacy pages. Fill these in before inviting people.
  ownerName: "Pranil Santoshkumar Khandelwal",
  contactEmail: "pranilkhandelwal@gmail.com",
  // Login emails that can open the owner dashboard (must match the email in firestore.rules).
  admins: ["khandelwalpranil86@gmail.com"],
  city: "Bengaluru, Karnataka, India",
  // v6 start: "Anywhere" communities shown first in sign-up (Join a community). Paste community ids (clubs/{id}), best first.
  anywhereClubs: [],
  legalUpdated: "18 December 2026 (Discover copies stopped; birthday default corrected)"
};
