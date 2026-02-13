import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export function FirebaseStatus() {
  const config = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  };

  const isConfigured = config.apiKey && 
                      config.authDomain && 
                      config.projectId && 
                      !config.apiKey.includes('your_api_key_here') &&
                      !config.projectId.includes('your_project_id');

  const mode = isConfigured ? 'Real Firebase' : 'Mock Mode';
  const statusColor = isConfigured ? '#4CAF50' : '#FF9800';

  return (
    <View style={styles.container}>
      <Text style={[styles.status, { color: statusColor }]}>
        🔥 {mode}
      </Text>
      <Text style={styles.details}>
        Project: {config.projectId || 'demo-project'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    right: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: 10,
    borderRadius: 12,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.2)',
  },
  status: {
    fontSize: 11,
    fontWeight: '700',
  },
  details: {
    fontSize: 9,
    color: '#666',
    marginTop: 2,
  },
});
