import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type WishlistItem = {
  id: string;
  title: string;
  price: number;
  unit: string;
  imageUrl?: string;
  category: string;
  vendorName: string;
  location: string;
  addedAt: Date;
};

type WishlistState = {
  items: WishlistItem[];
  totalItems: number;
};

type WishlistAction =
  | { type: 'ADD_TO_WISHLIST'; payload: Omit<WishlistItem, 'addedAt'> }
  | { type: 'REMOVE_FROM_WISHLIST'; payload: string }
  | { type: 'CLEAR_WISHLIST' }
  | { type: 'LOAD_WISHLIST'; payload: WishlistItem[] };

const initialState: WishlistState = {
  items: [],
  totalItems: 0,
};

const wishlistReducer = (state: WishlistState, action: WishlistAction): WishlistState => {
  switch (action.type) {
    case 'ADD_TO_WISHLIST': {
      const existingItem = state.items.find(item => item.id === action.payload.id);
      if (existingItem) {
        return state; // Item already in wishlist
      }
      
      const newItem: WishlistItem = {
        ...action.payload,
        addedAt: new Date(),
      };
      
      const newItems = [...state.items, newItem];
      return {
        items: newItems,
        totalItems: newItems.length,
      };
    }
    
    case 'REMOVE_FROM_WISHLIST': {
      const newItems = state.items.filter(item => item.id !== action.payload);
      return {
        items: newItems,
        totalItems: newItems.length,
      };
    }
    
    case 'CLEAR_WISHLIST':
      return initialState;
    
    case 'LOAD_WISHLIST':
      return {
        items: action.payload,
        totalItems: action.payload.length,
      };
    
    default:
      return state;
  }
};

type WishlistContextType = {
  state: WishlistState;
  addToWishlist: (item: Omit<WishlistItem, 'addedAt'>) => Promise<void>;
  removeFromWishlist: (itemId: string) => Promise<void>;
  clearWishlist: () => Promise<void>;
  isInWishlist: (itemId: string) => boolean;
};

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const WISHLIST_STORAGE_KEY = '@agrimitra_wishlist';

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(wishlistReducer, initialState);

  // Load wishlist from AsyncStorage on mount
  useEffect(() => {
    loadWishlist();
  }, []);

  // Save wishlist to AsyncStorage whenever it changes
  useEffect(() => {
    saveWishlist();
  }, [state.items]);

  const loadWishlist = async () => {
    try {
      const storedWishlist = await AsyncStorage.getItem(WISHLIST_STORAGE_KEY);
      if (storedWishlist) {
        const parsedWishlist = JSON.parse(storedWishlist).map((item: any) => ({
          ...item,
          addedAt: new Date(item.addedAt),
        }));
        dispatch({ type: 'LOAD_WISHLIST', payload: parsedWishlist });
      }
    } catch (error) {
      console.error('Error loading wishlist:', error);
    }
  };

  const saveWishlist = async () => {
    try {
      await AsyncStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(state.items));
    } catch (error) {
      console.error('Error saving wishlist:', error);
    }
  };

  const addToWishlist = async (item: Omit<WishlistItem, 'addedAt'>) => {
    dispatch({ type: 'ADD_TO_WISHLIST', payload: item });
  };

  const removeFromWishlist = async (itemId: string) => {
    dispatch({ type: 'REMOVE_FROM_WISHLIST', payload: itemId });
  };

  const clearWishlist = async () => {
    dispatch({ type: 'CLEAR_WISHLIST' });
  };

  const isInWishlist = (itemId: string) => {
    return state.items.some(item => item.id === itemId);
  };

  const value: WishlistContextType = {
    state,
    addToWishlist,
    removeFromWishlist,
    clearWishlist,
    isInWishlist,
  };

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
