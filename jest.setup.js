import '@testing-library/jest-native/extend-expect';

import '@testing-library/jest-native/extend-expect';

import '@testing-library/jest-native/extend-expect';

jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('@react-native-community/netinfo', () => ({
    addEventListener: jest.fn(() => jest.fn()),
    fetch: jest.fn(() => Promise.resolve({ isConnected: true })),
}));

jest.mock('firebase/app', () => ({
    initializeApp: jest.fn(),
}));

jest.mock('firebase/auth', () => ({
    getAuth: jest.fn(),
    onAuthStateChanged: jest.fn(),
    signInWithEmailAndPassword: jest.fn(),
    createUserWithEmailAndPassword: jest.fn(),
    signOut: jest.fn(),
    initializeAuth: jest.fn(),
    getReactNativePersistence: jest.fn(),
}));

const mockTransaction = {
    get: jest.fn(() => Promise.resolve({
        exists: () => true,
        data: () => ({ stock: 100, price: 10 }),
        id: 'test-doc-id',
    })),
    update: jest.fn(),
    set: jest.fn(),
};

jest.mock('firebase/firestore', () => ({
    getFirestore: jest.fn(),
    doc: jest.fn(),
    getDoc: jest.fn(() => Promise.resolve({
        exists: () => true,
        data: () => ({ stock: 100, price: 10 }),
        id: 'test-doc-id',
    })),
    setDoc: jest.fn(),
    updateDoc: jest.fn(),
    collection: jest.fn(),
    addDoc: jest.fn(),
    runTransaction: jest.fn((db, callback) => callback(mockTransaction)),
    serverTimestamp: jest.fn(),
    deleteDoc: jest.fn(),
    query: jest.fn(),
    where: jest.fn(),
    onSnapshot: jest.fn(),
    enableIndexedDbPersistence: jest.fn(() => Promise.resolve()),
    initializeFirestore: jest.fn(),
}));
