import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen({ onNext }: { onNext: () => void }) {
  const colors = useColors();
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      
      {/* Animated Background Elements */}
      <Animated.View
        style={[
          styles.bgCircle1,
          {
            backgroundColor: `${colors.primary}20`,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      />
      <Animated.View
        style={[
          styles.bgCircle2,
          {
            backgroundColor: `${colors.green}15`,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      />
      
      {/* Main Content */}
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        {/* Logo Section */}
        <View style={styles.logoSection}>
          <View style={[styles.logoContainer, { backgroundColor: colors.primary }]}>
            <MaterialCommunityIcons name="rocket-launch" size={60} color="#FFFFFF" />
          </View>
          <Text style={[styles.appName, { color: colors.text }]}>
            InterviewForge
          </Text>
          <Text style={[styles.tagline, { color: colors.gray }]}>
            Master Your Technical Interview Skills
          </Text>
        </View>

        {/* Features Grid */}
        <View style={styles.featuresGrid}>
          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: colors.primary + '20' }]}>
              <MaterialCommunityIcons name="brain" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.featureTitle, { color: colors.text }]}>
              AI-Powered Practice
            </Text>
            <Text style={[styles.featureDesc, { color: colors.gray }]}>
              Smart questions tailored to your skill level
            </Text>
          </View>

          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: colors.green + '20' }]}>
              <MaterialCommunityIcons name="chart-line" size={28} color={colors.green} />
            </View>
            <Text style={[styles.featureTitle, { color: colors.text }]}>
              Performance Analytics
            </Text>
            <Text style={[styles.featureDesc, { color: colors.gray }]}>
              Track your progress and improvement
            </Text>
          </View>

          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: '#10B981' + '20' }]}>
              <MaterialCommunityIcons name="briefcase" size={28} color="#10B981" />
            </View>
            <Text style={[styles.featureTitle, { color: colors.text }]}>
              Career Opportunities
            </Text>
            <Text style={[styles.featureDesc, { color: colors.gray }]}>
              AI-matched job recommendations
            </Text>
          </View>
        </View>

        {/* CTA Button */}
        <TouchableOpacity
          style={[styles.getStartedBtn, { backgroundColor: colors.primary }]}
          onPress={onNext}
          activeOpacity={0.9}
        >
          <Text style={styles.getStartedText}>Get Started</Text>
          <MaterialCommunityIcons name="arrow-right" size={20} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Skip Option */}
        <TouchableOpacity onPress={onNext}>
          <Text style={[styles.skipText, { color: colors.gray }]}>
            Already have an account? Sign In
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bgCircle1: {
    position: 'absolute',
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
    top: -width * 0.2,
    right: -width * 0.2,
  },
  bgCircle2: {
    position: 'absolute',
    width: width * 0.6,
    height: width * 0.6,
    borderRadius: width * 0.3,
    bottom: -width * 0.1,
    left: -width * 0.1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 10,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  appName: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  featuresGrid: {
    width: '100%',
    marginBottom: 40,
    gap: 20,
  },
  featureCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  featureIcon: {
    width: 60,
    height: 60,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  featureDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  getStartedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  getStartedText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginRight: 8,
  },
  skipText: {
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});
