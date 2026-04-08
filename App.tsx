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
import AskAIScreen from './src/explore/AskAIScreen';
import { supabase, saveTestResult } from './src/services/supabase';

type ScreenType = 'auth' | 'home' | 'profile' | 'analytics' | 'jobs' | 'resume' | 'test' | 'testTaking' | 'askAI';

export default function App() {
  console.log('🚀 App State: Initializing');
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [testConfig, setTestConfig] = useState<any>(null);

  // Animated Splash Screen State
  const [isAppReady, setIsAppReady] = useState(false);
  const scaleValue = useRef(new Animated.Value(0.5)).current;
  const opacityValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start Splash Animation
    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: 1,
        tension: 10,
        friction: 2,
        useNativeDriver: true,
      }),
      Animated.timing(opacityValue, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();

    // Hide Splash Screen after 2.5 seconds
    setTimeout(() => {
      Animated.timing(opacityValue, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => setIsAppReady(true));
    }, 2500);
  }, []);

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
    } else if (tab === 'askAI') {
      setCurrentScreen('askAI');
    } else if (['auth', 'home', 'profile', 'analytics', 'jobs', 'resume', 'test'].includes(tab)) {
      setCurrentScreen(tab as ScreenType);
    } else {
      console.warn(`⚠️ Unknown screen target: ${tab}, falling back to Home`);
      setCurrentScreen('home');
    }
  };

  const handleOnboardingComplete = () => {
    setCurrentScreen('home');
  };

  const handleRestartOnboarding = () => {
    setCurrentScreen('auth');
  };

  const handleTestComplete = async (results: any) => {
    console.log('✅ TEST COMPLETED: Preparing to save data...', results);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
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
      case 'auth':
        return <AuthScreen onOnboardingComplete={handleOnboardingComplete} />;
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
      default:
        return <HomeScreen onRestart={handleRestartOnboarding} onNavigate={handleNavigate} />;
    }
  };

  if (!isAppReady) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar style="light" />
        <Animated.View style={{ opacity: opacityValue, transform: [{ scale: scaleValue }] }}>
          <Image 
            source={require('./assets/logo.png')} 
            style={styles.logoImage} 
            resizeMode="contain" 
          />
        </Animated.View>
        <Animated.Text style={[styles.splashText, { opacity: opacityValue }]}>
          InterviewForge
        </Animated.Text>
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
    backgroundColor: '#020617', // Deep blue/slate dark theme
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    width: 200,
    height: 200,
  },
  splashText: {
    color: '#34D399', // Emerald green
    fontSize: 32,
    fontWeight: '900',
    marginTop: 20,
    letterSpacing: 1.5,
  }
});
