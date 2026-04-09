import { create } from 'zustand';
import { supabase } from '../services/supabase';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Session, User } from '@supabase/supabase-js';

WebBrowser.maybeCompleteAuthSession();

interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  initialized: boolean;
  setAuth: (session: Session | null) => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  isLoading: true,
  initialized: false,

  setAuth: (session) => {
    set({
      session,
      user: session?.user ?? null,
      isLoading: false,
    });
  },

  signInWithGoogle: async () => {
    set({ isLoading: true });
    try {
      const redirectTo = Linking.createURL('/auth/callback');
      console.log('Redirecting to:', redirectTo);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });

      if (error) throw error;

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      
      if (result.type === 'success' && result.url) {
        const { queryParams } = Linking.parse(result.url);
        
        // Handle token from URL if returned directly
        if (queryParams?.access_token && queryParams?.refresh_token) {
          await supabase.auth.setSession({
            access_token: queryParams.access_token as string,
            refresh_token: queryParams.refresh_token as string,
          });
        }
      }
    } catch (error) {
      console.error('Error signing in with Google:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    try {
      await supabase.auth.signOut();
      set({ user: null, session: null });
    } catch (error) {
      console.error('Error signing out:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  initialize: () => {
    if (get().initialized) return;

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      get().setAuth(session);
    });

    // Listen for auth state changes (sign in, sign out, etc)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      get().setAuth(session);
    });

    set({ initialized: true });

    return () => {
      subscription.unsubscribe();
    };
  },
}));
