import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../lib/firebase';

export type Role = 'admin' | 'user' | null;

import { signOut as firebaseSignOut } from 'firebase/auth';

// Admin emails that have access to admin features
const ADMIN_EMAILS = ['abhispinjari0304@gmail.com', 'abhishekpinjari189@gmail.com'];

type AuthValue = {
  user: User | null;
  role: Role;
  loading: boolean;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthValue>({
  user: null,
  role: null,
  loading: true,
  signOut: async () => { }
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('🔐 AuthContext: Setting up auth state listener...');

    // Set a timeout to prevent infinite loading
    const loadingTimeout = setTimeout(() => {
      console.log('⏰ Auth loading timeout - forcing app to show');
      setLoading(false);
    }, 5000); // 5 second timeout

    if (!auth) {
      console.warn('⚠️ AuthContext: Firebase Auth is not initialized. Skipping auth listener.');
      setLoading(false);
      clearTimeout(loadingTimeout);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log('🔐 Auth state changed:', user?.email || 'No user');

      // Clear the timeout since auth state changed
      clearTimeout(loadingTimeout);

      if (user) {
        // Check if user is admin
        const isAdmin = user.email && ADMIN_EMAILS.includes(user.email);
        setRole(isAdmin ? 'admin' : 'user');

        console.log('🔐 User role determined:', isAdmin ? 'admin' : 'user');
        console.log('🔐 User email:', user.email);
        console.log('🔐 Is admin email match:', isAdmin);
      } else {
        setRole(null);
      }

      setUser(user);
      setLoading(false);
    });

    return () => {
      console.log('🔐 AuthContext: Cleaning up auth state listener');
      clearTimeout(loadingTimeout);
      unsubscribe();
    };
  }, []);

  const signOut = async () => {
    try {
      if (auth) {
        await firebaseSignOut(auth);
      }
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const value: AuthValue = {
    user,
    role,
    loading,
    signOut,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useAuth = () => useContext(Ctx);
