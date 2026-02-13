import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';

// Initialize Firebase with your config
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Check if Firebase environment variables are properly configured
const hasFirebaseConfig =
  process.env.EXPO_PUBLIC_FIREBASE_API_KEY &&
  process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID &&
  process.env.EXPO_PUBLIC_FIREBASE_API_KEY.length > 20 &&
  process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID.length > 5;

console.log('🔍 Firebase Configuration Status:', {
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  hasValidConfig: hasFirebaseConfig,
  apiKeyLength: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.length || 0,
});

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let db: Firestore | undefined;

if (hasFirebaseConfig) {
  try {
    console.log('🔥 Initializing Firebase with real configuration...');

    // Initialize Firebase
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);

    // Enable offline persistence
    // import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
    // Note: React Native usually uses default persistence, but explicit initialization can help.
    // For Expo/React Native, getFirestore() usually enables persistence by default if not configured otherwise.
    // However, let's verify if we can explicitly enable it if needed. 
    // Actually, standard getFirestore() in RN has persistence enabled by default.
    // Let's add a log to confirm.

    // To explicitly enable it with settings:
    /*
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
    */

    console.log('✅ Firebase initialized successfully!');
    console.log('📊 Connected to project:', firebaseConfig.projectId);
    console.log('🔗 Auth initialized:', !!auth);
    console.log('🔗 Database connected:', !!db);

  } catch (error) {
    console.error('❌ Firebase initialization failed:', error);
    console.error('🔥 CRITICAL: Cannot connect to Firebase!');
    console.log('💡 To fix this:');
    console.log('   1. Make sure your .env file has all required Firebase credentials');
    console.log('   2. Verify your internet connection');
    console.log('   3. Check Firebase console for any service disruptions');
    console.log('   4. Ensure your Firebase project has Firestore database enabled');
  }
} else {
  console.warn('⚠️  Firebase configuration is missing or invalid');
  console.log('📋 Missing or invalid environment variables:');
  console.log('   - EXPO_PUBLIC_FIREBASE_API_KEY:', process.env.EXPO_PUBLIC_FIREBASE_API_KEY ? 'Set' : 'Missing');
  console.log('   - EXPO_PUBLIC_FIREBASE_PROJECT_ID:', process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ? 'Set' : 'Missing');
  console.log('   - EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN:', process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ? 'Set' : 'Missing');
}

// Export the initialized Firebase services
// Note: These may be undefined if Firebase failed to initialize
export { auth, db, app as firebaseApp };

export const getFirebaseConfigError = () => {
  if (hasFirebaseConfig) return null;

  const missing = [];
  if (!process.env.EXPO_PUBLIC_FIREBASE_API_KEY) missing.push('API_KEY');
  if (!process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID) missing.push('PROJECT_ID');
  if (!process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN) missing.push('AUTH_DOMAIN');
  if (!process.env.EXPO_PUBLIC_FIREBASE_APP_ID) missing.push('APP_ID');

  if (missing.length === 0) {
    return 'Configuration appears valid but initialization failed';
  }

  return `Missing keys: ${missing.join(', ')}`;
};

export default hasFirebaseConfig;

