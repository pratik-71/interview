import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { ThemeColors } from '../types/theme';

interface ThemeContextType {
  colors: ThemeColors;
  isDark: boolean;
  toggleTheme: () => void;
}

const lightColors: ThemeColors = {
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

const darkColors: ThemeColors = {
  primary: '#17d08c',
  background: '#020617',
  text: '#F8FAFC',
  white: '#020617',
  darkBlue: '#1E3A8A',
  gray: '#94A3B8',
  lightGray: '#0F172A',
  green: '#17d08c',
  red: '#EF4444',
};

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(false);

  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  const contextValue: ThemeContextType = {
    colors: isDark ? darkColors : lightColors,
    isDark,
    toggleTheme,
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

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
