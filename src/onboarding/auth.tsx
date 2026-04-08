import React, { useState } from 'react';
import { 
  View, 
  Text, 
  ImageBackground, 
  TouchableOpacity, 
  StyleSheet, 
  StatusBar,
  SafeAreaView,
  Platform,
  TextStyle,
  Image,
  Animated
} from 'react-native';
import StepperScreen from './stepper';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Debug logging to track module loading
console.log('🔍 Auth component loading...');
console.log('🔍 Platform:', Platform.OS);

interface UserData {
  username: string;
  birthdate: string;
  qualification: string;
}

interface AuthScreenProps {
  onOnboardingComplete?: () => void;
  onNavigateToWelcome?: () => void;
}

export default function AuthScreen({ onOnboardingComplete, onNavigateToWelcome }: AuthScreenProps) {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const isIOS = Platform.OS === 'ios';
  const colors = useColors();

  const handleGoogleSignIn = () => {
    console.log('Google sign in pressed');
    setShowOnboarding(true);
  };

  const handleAppleSignIn = () => {
    console.log('Apple sign in pressed');
    setShowOnboarding(true);
  };

  const handleSignUp = () => {
    console.log('Sign Up pressed');
    onNavigateToWelcome?.();
  };

  const handleOnboardingComplete = (data: UserData) => {
    console.log('Onboarding completed:', data);
    setShowOnboarding(false);
    onOnboardingComplete?.();
  };

  const dynamicStyles = {
    title: {
      fontSize: 42,
      fontWeight: 'bold',
      color: colors.primary,
      textAlign: 'left' as const,
    } as TextStyle,
    termsLink: {
      fontSize: 12,
      color: colors.primary,
      textDecorationLine: 'underline' as const,
    } as TextStyle,
  } as { title: TextStyle; termsLink: TextStyle };

  if (showOnboarding) {
    return <StepperScreen onComplete={handleOnboardingComplete} />;
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" />
      <View
        style={[styles.background, { backgroundColor: colors.background }]}
      >
        <View style={styles.overlay}>
          <View style={styles.content}>
            <Text style={dynamicStyles.title}>Welcome to levelUP</Text>
            <Text style={styles.subtitle}>Sign in to continue</Text>
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.googleButton]}
              onPress={handleGoogleSignIn}
              activeOpacity={0.8}
            >
              <View style={styles.buttonContent}>
                <Text style={[styles.buttonIcon, styles.googleButtonIcon]}>G</Text>
                <Text style={[styles.buttonText, styles.googleButtonText]}>Continue with Google</Text>
              </View>
            </TouchableOpacity>

            {isIOS && (
              <TouchableOpacity
                style={[styles.button, styles.appleButton]}
                onPress={handleAppleSignIn}
                activeOpacity={0.8}
              >
                <View style={styles.buttonContent}>
                  <Text style={[styles.buttonIcon, styles.appleButtonIcon]}>🍎</Text>
                  <Text style={[styles.buttonText, styles.appleButtonText]}>Continue with Apple</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.termsContainer}>
            <Text style={styles.termsText}>
              By signing in you accept to our{' '}
              <Text style={styles.termsLink}>Terms and conditions</Text>
              and{' '}
              <Text style={styles.termsLink}>Privacy Policy</Text>
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 50,
  },
  content: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 100,
  },
  subtitle: {
    fontSize: 18,
    color: '#F8FAFC',
    textAlign: 'left',
    opacity: 0.8,
  },
  buttonContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    minWidth: '100%',
  },
  googleButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  appleButton: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#334155',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  buttonIcon: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  googleButtonIcon: {
    color: '#4285F4',
  },
  appleButtonIcon: {
    color: '#FFFFFF',
  },
  googleButtonText: {
    color: '#1F2937',
  },
  appleButtonText: {
    color: '#FFFFFF',
  },
  termsContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  termsText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
  },
  termsLink: {
    fontSize: 12,
    color: '#2EE0B3',
    textDecorationLine: 'underline',
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 8,
  },
  signUpText: {
    fontSize: 14,
    color: '#94A3B8',
  },
  signUpButton: {
    backgroundColor: '#17d08c',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  signUpButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
