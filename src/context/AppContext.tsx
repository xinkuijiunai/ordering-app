import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { Product, Table, CartItem } from '../types';
import { initDatabase } from '../database';

// 状态类型
interface AppState {
  isReady: boolean;
  products: Product[];
  tables: Table[];
  refreshProducts: boolean;
  refreshTables: boolean;
}

// Action 类型
type AppAction =
  | { type: 'SET_READY'; payload: boolean }
  | { type: 'SET_PRODUCTS'; payload: Product[] }
  | { type: 'SET_TABLES'; payload: Table[] }
  | { type: 'TRIGGER_REFRESH_PRODUCTS' }
  | { type: 'TRIGGER_REFRESH_TABLES' };

const initialState: AppState = {
  isReady: false,
  products: [],
  tables: [],
  refreshProducts: false,
  refreshTables: false,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_READY':
      return { ...state, isReady: action.payload };
    case 'SET_PRODUCTS':
      return { ...state, products: action.payload };
    case 'SET_TABLES':
      return { ...state, tables: action.payload };
    case 'TRIGGER_REFRESH_PRODUCTS':
      return { ...state, refreshProducts: !state.refreshProducts };
    case 'TRIGGER_REFRESH_TABLES':
      return { ...state, refreshTables: !state.refreshTables };
    default:
      return state;
  }
}

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextType>({
  state: initialState,
  dispatch: () => {},
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    initDatabase()
      .then(() => {
        dispatch({ type: 'SET_READY', payload: true });
      })
      .catch((err) => {
        console.error('Database init error:', err);
      });
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  return useContext(AppContext);
}
