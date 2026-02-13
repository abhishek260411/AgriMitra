import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import 'react-native-reanimated';

import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFonts } from 'expo-font';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { useColorScheme } from '../components/useColorScheme';
import { AuthProvider, useAuth } from '../src/contexts/AuthContext';
import { CartProvider } from '../src/contexts/CartContext';
import { ThemeProvider as CustomThemeProvider } from '../src/contexts/ThemeContext';
import { auth } from '../src/lib/firebase';
import { ensureSeed } from '../src/lib/seed';
import { testFirebaseConfig } from '../src/lib/testFirebase';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)/categories',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { OfflineNotice } from '../src/components/OfflineNotice';

// ... imports

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });
  const [authChecked, setAuthChecked] = useState(false);

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) {
      console.warn('⚠️ Font loading error. Falling back to system fonts.', error);
    }
  }, [error]);

  useEffect(() => {
    if (!auth) {
      console.warn('⚠️ RootLayout: Firebase Auth not initialized. Skipping auth check.');
      setAuthChecked(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (_user) => {
      // This will trigger a re-render when auth state changes
      setAuthChecked(true);
    });

    // Cleanup subscription on unmount
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const fontsReady = useMemo(() => loaded || !!error, [loaded, error]);

  useEffect(() => {
    if (fontsReady && authChecked) SplashScreen.hideAsync();
  }, [fontsReady, authChecked]);

  // Load role and ensure admin mapping + seed once app is ready
  useEffect(() => {
    const bootstrap = async () => {
      if (!authChecked) return;

      // Test Firebase configuration
      testFirebaseConfig();

      // Seed idempotently
      await ensureSeed();
    };
    bootstrap();
  }, [authChecked]);

  if (!fontsReady || !authChecked) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#4CAF50' }}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={{ marginTop: 16, fontSize: 18, color: '#fff', fontWeight: '600' }}>
          🌾 AgriConnect
        </Text>
        <Text style={{ marginTop: 8, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
          Loading your agricultural marketplace...
        </Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <OfflineNotice />
      <AuthProvider>
        <CustomThemeProvider>
          <CartProvider>
            <RootLayoutNav />
          </CartProvider>
        </CustomThemeProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { loading, user } = useAuth(); // Get auth state from context

  // Show loading state while checking auth
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={{ marginTop: 10, fontSize: 16, color: '#333' }}>Loading...</Text>
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        {user ? (
          // User is signed in
          <Stack.Screen
            name="(tabs)"
            options={{
              headerShown: false,
              title: '',
              headerTitle: '',
            }}
          />
        ) : (
          // User is signed out - show auth screens
          <Stack.Screen
            name="(auth)"
            options={{
              headerShown: false,
              title: '',
              headerTitle: '',
            }}
          />
        )}
        <Stack.Screen
          name="product/product-detail"
          options={{
            headerShown: false,
            title: '',
            headerTitle: '',
          }}
        />
        <Stack.Screen
          name="modal"
          options={{
            presentation: 'modal',
            headerShown: false,
            title: '',
            headerTitle: '',
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}
