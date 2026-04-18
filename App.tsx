import React, { useState, useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Image, Dimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './src/stores/themeStore';
import { StatusBar } from 'expo-status-bar';
import AuthScreen from './src/onboarding/auth';
import HomeScreen from './src/home/HomeScreen';
import ProfileScreen from './src/profile/ProfileScreen';
import AnalyticsScreen from './src/analytics/AnalyticsScreen';
import JobsScreen from './src/jobs/JobsScreen';
import ResumeScreen from './src/resume/ResumeScreen';
import TestScreen from './src/test/TestScreen';
import TestTakingScreen from './src/test/TestTakingScreen';
import PracticeQuestionsScreen from './src/test/PracticeQuestionsScreen';
import AskAIScreen from './src/explore/AskAIScreen';
import WelcomeScreen from './src/onboarding/WelcomeScreen';
import StepperScreen from './src/onboarding/stepper';
import { supabase, saveTestResult, saveProfile, getProfile } from './src/services/supabase';

import { useAuthStore } from './src/stores/authStore';

type ScreenType = 'welcome' | 'onboarding' | 'auth' | 'home' | 'profile' | 'analytics' | 'jobs' | 'resume' | 'test' | 'testTaking' | 'askAI' | 'practiceQuestions';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  console.log('🚀 App State: Initializing');
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('welcome');
  const [testConfig, setTestConfig] = useState<any>(null);
  const [tempOnboardingData, setTempOnboardingData] = useState<any>(null);

  const { isDark } = useTheme();

  // Animated Splash Screen State
  const [isAppReady, setIsAppReady] = useState(false);
  const scaleValue = useRef(new Animated.Value(0.5)).current;
  const opacityValue = useRef(new Animated.Value(0)).current;

  const { user, initialize } = useAuthStore();

  useEffect(() => {
    const timer = setTimeout(() => {
      initialize();
    }, 150);
    return () => clearTimeout(timer);
  }, [initialize]);

  useEffect(() => {
    const syncAuthState = async () => {
      if (user) {
        console.log('👤 AUTH: User detected, checking profile status...');
        const { data, error } = await getProfile(user.id);
        
        if (!data || error) {
          console.log('📝 AUTH: No profile found, routing to onboarding');
          setCurrentScreen('onboarding');
        } else {
          console.log('🏠 AUTH: Profile found, routing to home');
          setCurrentScreen('home');
        }
      } else {
        setCurrentScreen(prev => (['auth'].includes(prev) ? prev : 'welcome'));
      }
    };

    syncAuthState();
  }, [user]);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: 1,
        tension: 10,
        friction: 4,
        useNativeDriver: true,
      }),
      Animated.timing(opacityValue, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.timing(opacityValue, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => setIsAppReady(true));
    }, 2500);

    return () => clearTimeout(timer);
  }, [opacityValue, scaleValue]);

  const handleNavigate = (tab: string, config?: any) => {
    if (config) {
      setTestConfig(config);
    } else {
      if (['home', 'profile', 'analytics', 'jobs', 'resume', 'test'].includes(tab)) {
        setTestConfig(null);
      }
    }

    if (tab === 'testTaking') {
      setCurrentScreen('testTaking');
    } else if (tab === 'practiceQuestions') {
      setCurrentScreen('practiceQuestions');
    } else if (tab === 'askAI') {
      setCurrentScreen('askAI');
    } else if (['welcome', 'onboarding', 'auth', 'home', 'profile', 'analytics', 'jobs', 'resume', 'test'].includes(tab)) {
      setCurrentScreen(tab as ScreenType);
    } else {
      setCurrentScreen('home');
    }
  };

  const handleOnboardingComplete = async (data: any) => {
    setTempOnboardingData(data);
    if (user) {
      try {
        await saveProfile(user.id, data);
      } catch (err) {
        console.error('🔥 EXCEPTION: Profile save failed', err);
      }
    }
    setCurrentScreen('home');
  };

  const handleRestartOnboarding = () => {
    setCurrentScreen('onboarding');
  };

  const handleTestComplete = async (results: any) => {
    try {
      if (user) {
        await saveTestResult(user.id, results);
      }
    } catch (err) {
      console.error('🔥 RED ALERT: Exception during data save:', err);
    }
    handleNavigate('analytics');
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'welcome':
        return <WelcomeScreen onNext={() => setCurrentScreen('onboarding')} onSignIn={() => setCurrentScreen('auth')} />;
      case 'onboarding':
        return <StepperScreen onComplete={handleOnboardingComplete} onBack={() => setCurrentScreen('home')} />;
      case 'auth':
        return <AuthScreen onBack={() => setCurrentScreen('welcome')} onOnboardingComplete={() => {}} />;
      case 'home':
        return <HomeScreen onRestart={handleRestartOnboarding} onNavigate={handleNavigate} />;
      case 'profile':
        return <ProfileScreen onNavigate={handleNavigate} />;
      case 'analytics':
        return <AnalyticsScreen onNavigate={handleNavigate} />;
      case 'jobs':
        return <JobsScreen onNavigate={handleNavigate} />;
      case 'resume':
        return <ResumeScreen onNavigate={handleNavigate} />;
      case 'test':
        return <TestScreen config={testConfig} onNavigate={handleNavigate} />;
      case 'testTaking':
        return <TestTakingScreen testConfig={testConfig} onExit={() => handleNavigate('test')} onComplete={handleTestComplete} />;
      case 'askAI':
        return <AskAIScreen onBack={() => handleNavigate('analytics')} />;
      case 'practiceQuestions':
        return <PracticeQuestionsScreen testConfig={testConfig} onBack={() => handleNavigate('home')} />;
      default:
        return <HomeScreen onRestart={handleRestartOnboarding} onNavigate={handleNavigate} />;
    }
  };

  if (!isAppReady) {
    return (
      <View style={[styles.splashContainer, { backgroundColor: isDark ? '#020617' : '#FFFFFF' }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Animated.View style={{ opacity: opacityValue, transform: [{ scale: scaleValue }] }}>
          <Image source={require('./assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {renderScreen()}
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    width: 140,
    height: 140,
    backgroundColor: '#FFFFFF',
    borderRadius: 35,
    padding: 10,
  },
});
