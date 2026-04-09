import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { Platform } from 'react-native';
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
      const redirectTo = Linking.createURL('auth/callback');
      console.log('📍 AUTH: Initiating Google Sign-In');
      console.log('🔗 AUTH: Redirect URL set to:', redirectTo);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: Platform.OS !== 'web',
        },
      });

      if (error) {
        console.error('❌ AUTH: Supabase Auth Error:', error.message);
        throw error;
      }

      console.log('🌐 AUTH: Opening Web Browser for OAuth...');
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      console.log('📥 AUTH: Browser result type:', result.type);
      
      if (result.type === 'success' && result.url) {
        console.log('📥 AUTH: Success URL received:', result.url);
        
        // Supabase returns tokens in the hash (#) for OAuth
        const { queryParams, path } = Linking.parse(result.url);
        
        // Sometimes tokens are in the query (?) or the hash (#)
        // Linking.parse may put hash fragments in the URL itself or queryParams depending on platform
        const extractParam = (url: string, param: string) => {
          const regex = new RegExp(`[#?&]${param}=([^&]*)`);
          const match = url.match(regex);
          return match ? match[1] : null;
        };

        const accessToken = queryParams?.access_token as string || extractParam(result.url, 'access_token');
        const refreshToken = queryParams?.refresh_token as string || extractParam(result.url, 'refresh_token');

        if (accessToken && refreshToken) {
          console.log('🔑 AUTH: Tokens extracted, setting session...');
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          
          if (sessionError) {
            console.error('❌ AUTH: Session Setup Error:', sessionError.message);
          } else {
            console.log('✅ AUTH: Session successfully established!');
          }
        } else {
          console.warn('⚠️ AUTH: Redirect success but no tokens found in URL.');
        }
      } else if (result.type === 'cancel') {
        console.log('⏹️ AUTH: User canceled the sign-in flow.');
      }
    } catch (error) {
      console.error('🔥 AUTH: Fatal Error during Google Sign-In:', error);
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
