import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ThemeStore {
  // Theme state
  isDarkMode: boolean;
  colors: {
    primary: string;
    primaryDark: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    shadow: string;
  };
  
  // Actions
  toggleDarkMode: () => void;
  updateColors: (colors: Partial<ThemeStore['colors']>) => void;
  resetTheme: () => void;
}

const lightColors = {
  primary: '#FF6B35',
  primaryDark: '#E55A2B',
  background: '#FFFFFF',
  surface: '#FAFAFA',
  text: '#1A1A1A',
  textSecondary: '#9CA3AF',
  border: '#E5E7EB',
  shadow: 'rgba(0, 0, 0, 0.1)',
};

const darkColors = {
  primary: '#FF6B35',
  primaryDark: '#E55A2B',
  background: '#000000',
  surface: '#1A1A1A',
  text: '#FFFFFF',
  textSecondary: '#9CA3AF',
  border: '#333333',
  shadow: 'rgba(255, 255, 255, 0.1)',
};

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set, get) => ({
      isDarkMode: false,
      colors: lightColors,
      
      toggleDarkMode: () =>
        set((state) => ({
          isDarkMode: !state.isDarkMode,
          colors: !state.isDarkMode ? darkColors : lightColors,
        })),
      
      updateColors: (newColors) =>
        set((state) => ({
          colors: { ...state.colors, ...newColors },
        })),
      
      resetTheme: () =>
        set(() => ({
          isDarkMode: false,
          colors: lightColors,
        })),
    }),
    {
      name: 'theme-storage',
    }
  )
);

// Direct hooks for convenience
export const useColors = () => useThemeStore((state) => state.colors);
export const useIsDarkMode = () => useThemeStore((state) => state.isDarkMode);
export const useThemeActions = () => useThemeStore((state) => ({
  toggleDarkMode: state.toggleDarkMode,
  updateColors: state.updateColors,
  resetTheme: state.resetTheme,
}));
