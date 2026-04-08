import React, { createContext, useContext, ReactNode } from 'react';
import { ThemeColors } from '../types/theme';

// Debug logging to track theme store loading
console.log('🔍 ThemeStore loading...');

interface ThemeContextType {
  colors: ThemeColors;
}

const themeColors: ThemeColors = {
  primary: '#17d08c',
  background: '#FFFFFF',
  text: '#020617',
  white: '#FFFFFF',
  darkBlue: '#1E3A8A',
  gray: '#64748B',
  lightGray: '#F8FAFC',
  green: '#17d08c',
  red: '#EF4444',
};

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const contextValue: ThemeContextType = {
    colors: themeColors,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useColors = (): ThemeColors => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useColors must be used within a ThemeProvider');
  }
  return context.colors;
};
