import React, { useState, useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Image, Dimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/stores/themeStore';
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
import { supabase, saveTestResult } from './src/services/supabase';

import { useAuthStore } from './src/stores/authStore';


type ScreenType = 'welcome' | 'onboarding' | 'auth' | 'home' | 'profile' | 'analytics' | 'jobs' | 'resume' | 'test' | 'testTaking' | 'askAI' | 'practiceQuestions';


export default function App() {
  console.log('🚀 App State: Initializing');
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('welcome');
  const [testConfig, setTestConfig] = useState<any>(null);
  const [tempOnboardingData, setTempOnboardingData] = useState<any>(null);



  // Animated Splash Screen State
  const [isAppReady, setIsAppReady] = useState(false);
  const scaleValue = useRef(new Animated.Value(0.5)).current;
  const opacityValue = useRef(new Animated.Value(0)).current;

  const { user, initialize } = useAuthStore();

  useEffect(() => {
    // Wait for system stabilization before initializing auth
    const timer = setTimeout(() => {
      initialize();
    }, 150);
    return () => clearTimeout(timer);
  }, [initialize]);


  useEffect(() => {
    if (user) {
      setCurrentScreen('home');
      // If we have temp onboarding data, we should probably save it here
      // but that requires an extra step. For now, just go home.
    } else {
      // Stay on welcome/onboarding if in progress, otherwise welcome
      setCurrentScreen(prev => (['onboarding', 'auth'].includes(prev) ? prev : 'welcome'));
    }
  }, [user]);


  useEffect(() => {
    // Start Splash Animation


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

    // Hide Splash Screen after 2.5 seconds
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
    console.log(`📍 NAVIGATE REQUEST: [${tab}]`, config ? 'Data Attached' : 'Empty Cache');
    
    // Update global test configuration
    if (config) {
      setTestConfig(config);
    } else {
      // Clear config if it's a fresh navigation to a main screen
      if (['home', 'profile', 'analytics', 'jobs', 'resume', 'test'].includes(tab)) {
        setTestConfig(null);
      }
    }

    // Direct state update for screen transition
    if (tab === 'testTaking') {
      setCurrentScreen('testTaking');
    } else if (tab === 'practiceQuestions') {
      setCurrentScreen('practiceQuestions');
    } else if (tab === 'askAI') {
      setCurrentScreen('askAI');
    } else if (['welcome', 'onboarding', 'auth', 'home', 'profile', 'analytics', 'jobs', 'resume', 'test'].includes(tab)) {
      setCurrentScreen(tab as ScreenType);
    } else {
      console.warn(`⚠️ Unknown screen target: ${tab}, falling back to Home`);
      setCurrentScreen('home');
    }
  };


  const handleOnboardingComplete = () => {
    // Note: Auth state change will handle screen transition if needed, 
    // but here we manually go to home after onboarding flow.
    setCurrentScreen('home');
  };


  const handleRestartOnboarding = () => {
    setCurrentScreen('auth');
  };

  const handleTestComplete = async (results: any) => {
    console.log('✅ TEST COMPLETED: Preparing to save data...', results);
    
    try {
      if (user) {
        const { data, error } = await saveTestResult(user.id, results);
        if (error) {
          console.error('❌ DATABASE ERROR:', error.message);
        } else {
          console.log('🚀 SUCCESS: Test progress saved to Supabase', data);
        }
      } else {
        console.warn('⚠️ AUTH NOTICE: User not logged in, progress only cached locally.');
      }
    } catch (err) {
      console.error('🔥 RED ALERT: Exception during data save:', err);
    }
    
    handleNavigate('analytics');
  };

  const renderScreen = () => {
    console.log(`🖥️ Rendering Screen: ${currentScreen}`);
    switch (currentScreen) {
      case 'welcome':
        return (
          <WelcomeScreen 
            onNext={() => setCurrentScreen('onboarding')} 
            onSignIn={() => setCurrentScreen('auth')}
          />
        );
      case 'onboarding':
        return (
          <StepperScreen 
            onComplete={(data) => {
              setTempOnboardingData(data);
              setCurrentScreen('auth');
            }} 
          />
        );
      case 'auth':
        return (
          <AuthScreen 
            onBack={() => setCurrentScreen('welcome')}
            onOnboardingComplete={handleOnboardingComplete} 
          />
        );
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
        return (
          <TestTakingScreen
            testConfig={testConfig}
            onExit={() => handleNavigate('test')}
            onComplete={handleTestComplete}
          />
        );
      case 'askAI':
        return <AskAIScreen onBack={() => handleNavigate('analytics')} />;
      case 'practiceQuestions':
        return (
          <PracticeQuestionsScreen
            testConfig={testConfig}
            onBack={() => handleNavigate('home')}
          />
        );
      default:
        return <HomeScreen onRestart={handleRestartOnboarding} onNavigate={handleNavigate} />;
    }
  };


  if (!isAppReady) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar style="dark" />
        <Animated.View style={{ opacity: opacityValue, transform: [{ scale: scaleValue }] }}>
          <Image 
            source={require('./assets/logo.png')} 
            style={styles.logoImage} 
            resizeMode="contain" 
          />
        </Animated.View>
      </View>
    );
  }


  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="dark" />
        {renderScreen()}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    width: 220,
    height: 220,
  },
});

