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
  Image,
} from 'react-native';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export default function WelcomeScreen({ onNext, onSignIn }: { onNext: () => void, onSignIn: () => void }) {
  const colors = useColors();
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 50,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Soft Glow Backgrounds */}
      <View style={[styles.glow, { backgroundColor: colors.primary + '10', top: -100, right: -100 }]} />
      <View style={[styles.glow, { backgroundColor: colors.primary + '05', bottom: -50, left: -50, width: 300, height: 300 }]} />

      <Animated.View 
        style={[
          styles.content, 
          { 
            opacity: fadeAnim, 
            transform: [{ translateY: slideAnim }] 
          }
        ]}
      >
        {/* Top Branding */}
        <View style={styles.topSection}>
          <Animated.View style={[styles.logoContainer, { transform: [{ scale: logoScale }] }]}>
             <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          </Animated.View>
          <Text style={[styles.title, { color: colors.text }]}>LevelUP</Text>
          <View style={[styles.divider, { backgroundColor: colors.primary }]} />
          <Text style={styles.subtitle}>
            Where preparation meets mastery. Build your future, one session at a time.
          </Text>
        </View>

        {/* Highlight Cards */}
        <View style={styles.highlights}>
          <HighlightItem 
            icon="shield-check-outline" 
            text="Verified Technical Tracks" 
          />
          <HighlightItem 
            icon="flash-outline" 
            text="AI-Powered Feedback" 
          />
          <HighlightItem 
            icon="trending-up" 
            text="Career-Defining Growth" 
          />
        </View>

        {/* Footer Actions */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={onSignIn}
            activeOpacity={0.9}
          >
            <Text style={styles.primaryBtnText}>Start Your Journey</Text>
            <MaterialCommunityIcons name="arrow-right" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.secondaryBtn} onPress={onSignIn}>
            <Text style={styles.secondaryBtnText}>
              Existing user? <Text style={{ color: colors.primary, fontWeight: '700' }}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const HighlightItem = ({ icon, text }: any) => {
  return (
    <View style={styles.highlightRow}>
      <View style={styles.bullet}>
        <MaterialCommunityIcons name={icon} size={20} color="#10B981" />
      </View>
      <Text style={styles.highlightText}>{text}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  glow: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    opacity: 0.6,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'space-between',
    paddingVertical: 50,
  },
  topSection: {
    alignItems: 'center',
    marginTop: 20,
  },
  logoContainer: {
    width: 140,
    height: 140,
    marginBottom: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 40,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1,
    textAlign: 'center',
  },
  divider: {
    width: 40,
    height: 4,
    borderRadius: 2,
    marginVertical: 16,
  },
  subtitle: {
    fontSize: 17,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 26,
    fontWeight: '400',
  },
  highlights: {
    gap: 16,
    marginVertical: 30,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  bullet: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  highlightText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
  },
  footer: {
    width: '100%',
    gap: 20,
  },
  primaryBtn: {
    height: 70,
    borderRadius: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 10,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  secondaryBtn: {
    alignItems: 'center',
    paddingBottom: 10,
  },
  secondaryBtnText: {
    fontSize: 15,
    color: '#64748B',
  },
});
