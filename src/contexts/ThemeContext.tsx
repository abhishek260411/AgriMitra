import { doc, getDoc, setDoc } from 'firebase/firestore';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';

type ThemeContextType = {
    isDarkMode: boolean;
    toggleDarkMode: () => void;
    colors: {
        background: string;
        card: string;
        text: string;
        textSecondary: string;
        border: string;
        primary: string;
        error: string;
        success: string;
    };
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        loadThemePreference();
    }, [user]);

    const loadThemePreference = async () => {
        if (!user || !db) return;
        try {
            const userRef = doc(db, 'users', user.uid);
            const userDoc = await getDoc(userRef);
            if (userDoc.exists()) {
                const settings = userDoc.data().settings || {};
                setIsDarkMode(settings.darkMode ?? false);
            }
        } catch (error) {
            console.error('Error loading theme preference:', error);
        }
    };

    const toggleDarkMode = async () => {
        const newValue = !isDarkMode;
        setIsDarkMode(newValue);

        if (user && db) {
            try {
                const userRef = doc(db, 'users', user.uid);
                await setDoc(userRef, {
                    settings: {
                        darkMode: newValue,
                        updatedAt: new Date().toISOString()
                    }
                }, { merge: true });
            } catch (error) {
                console.error('Error saving theme preference:', error);
            }
        }
    };

    const colors = isDarkMode
        ? {
            background: '#121212',
            card: '#1E1E1E',
            text: '#FFFFFF',
            textSecondary: '#B0B0B0',
            border: '#333333',
            primary: '#4CAF50',
            error: '#FF6B6B',
            success: '#2E7D32',
        }
        : {
            background: '#F8F9FA',
            card: '#FFFFFF',
            text: '#333333',
            textSecondary: '#666666',
            border: '#E5E7EB',
            primary: '#2E7D32',
            error: '#FF6B6B',
            success: '#2E7D32',
        };

    return (
        <ThemeContext.Provider value={{ isDarkMode, toggleDarkMode, colors }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
