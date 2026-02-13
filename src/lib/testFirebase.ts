// Test Firebase Configuration
export function testFirebaseConfig() {
  const config = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  };

  console.log('🔥 Firebase Configuration Test:');
  console.log('API Key:', config.apiKey ? `${config.apiKey.substring(0, 10)}...` : 'MISSING');
  console.log('Auth Domain:', config.authDomain || 'MISSING');
  console.log('Project ID:', config.projectId || 'MISSING');
  console.log('Storage Bucket:', config.storageBucket || 'MISSING');
  console.log('Messaging Sender ID:', config.messagingSenderId || 'MISSING');
  console.log('App ID:', config.appId ? `${config.appId.substring(0, 20)}...` : 'MISSING');
  console.log('Measurement ID:', config.measurementId || 'MISSING');

  // Check if configuration looks valid
  const isValid = config.apiKey && 
                  config.authDomain && 
                  config.projectId && 
                  !config.apiKey.includes('your_api_key_here') &&
                  !config.projectId.includes('your_project_id');

  console.log('🔥 Configuration Status:', isValid ? '✅ VALID' : '❌ INVALID (using mock mode)');
  
  return isValid;
}
