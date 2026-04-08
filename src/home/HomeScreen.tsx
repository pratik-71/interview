import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  Platform,
  Modal,
  Image,
} from 'react-native';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import RoleSelection from '../common/RoleSelection';

const { width } = Dimensions.get('window');
const isSmallScreen = width < 375;
const isMediumScreen = width >= 375 && width < 768;
const isLargeScreen = width >= 768;

// Responsive spacing
const responsiveSpacing = (small: number, medium: number, large: number) => {
  if (isSmallScreen) return small;
  if (isMediumScreen) return medium;
  return large;
};

// Responsive font sizes
const responsiveFontSize = (small: number, medium: number, large: number) => {
  if (isSmallScreen) return small;
  if (isMediumScreen) return medium;
  return large;
};

export default function HomeScreen({ onRestart, onNavigate }: { onRestart: () => void; onNavigate: (tab: string, config?: any) => void }) {
  const colors = useColors();
  const [streak] = useState(1);
  const [greeting, setGreeting] = useState('');
  const [isRoleModalVisible, setRoleModalVisible] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      })
    ]).start();

    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 18) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  const quotes = [
    "Focus on building the future you want to be part of.",
    "Small consistent steps lead to giant leaps over time.",
    "Your potential is endless. Go do what you were created to do.",
  ];

  const dailyQuote = quotes[new Date().getDate() % quotes.length];

  const handlePractisePress = () => {
    console.log('--- PRACTISE BUTTON PRESSED ---');
    setRoleModalVisible(true);
  };

  const handleRoleSelect = (roleId: string) => {
    console.log('--- ROLE SELECTED:', roleId);
    setRoleModalVisible(false);
    // Directly navigate to test screen with the role
    onNavigate('test', { 
      mode: 'practice', 
      selectedRole: roleId,
      testType: 'technical' 
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" />
      
      {/* Role Selection Modal - Full Screen */}
      <Modal
        visible={isRoleModalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setRoleModalVisible(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: colors.primary }]}>
            <TouchableOpacity 
              onPress={() => setRoleModalVisible(false)} 
              style={styles.modalBackBtn}
            >
              <MaterialCommunityIcons name="chevron-left" size={30} color="#000000" />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: '#000000' }]}>Select Your Role</Text>
            <View style={{ width: 40 }} />
          </View>
          <View style={{ flex: 1 }}>
            <RoleSelection selectedRole={null} onRoleSelect={handleRoleSelect} />
          </View>
        </SafeAreaView>
      </Modal>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View style={[
          styles.welcomeSection, 
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}>
          <View style={styles.headerTop}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Image 
                source={require('../../assets/logo.png')} 
                style={{ width: 44, height: 44, borderRadius: 12 }} 
                resizeMode="contain"
              />
              <View>
                <Text style={styles.greetingText}>{greeting},</Text>
                <Text style={[styles.userName, { color: colors.text, fontSize: 20 }]}>levelUP</Text>
              </View>
            </View>
          </View>

          <View style={[styles.quoteContainer, { backgroundColor: colors.lightGray }]}>
            <View style={styles.quoteBar} />
            <Text style={[styles.dailyQuoteText, { color: colors.text }]}>"{dailyQuote}"</Text>
          </View>
        </Animated.View>

        <View style={styles.mainContent}>
          <View style={[styles.streakCard, { backgroundColor: colors.lightGray }]}>
            <View style={styles.streakInfo}>
              <View>
                <Text style={[styles.streakTitle, { color: colors.text }]}>{streak} Day Streak</Text>
                <Text style={styles.streakSub}>Learning every day</Text>
              </View>
              <MaterialCommunityIcons name="fire" size={32} color="#FF9933" />
            </View>
            <View style={[styles.progressBar, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
              <View style={[styles.progressFill, { width: `${(streak / 30) * 100}%`, backgroundColor: colors.primary }]} />
            </View>
          </View>

          <Text style={styles.sectionHeading}>levelUP Hub</Text>
          
          <View style={styles.gridContainer}>
            {/* BUTTON 1: PRACTISE INTERVIEW */}
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: colors.lightGray, borderColor: colors.primary, borderWidth: 1 }]}
              onPress={() => handlePractisePress()}
              activeOpacity={0.7}
            >
              <View style={[styles.iconContainer, { backgroundColor: 'rgba(23, 208, 140, 0.1)' }]}>
                <MaterialCommunityIcons name="microphone" size={rs(32)} color={colors.primary} />
              </View>
              <Text style={[styles.btnText, { color: colors.text }]}>Practice</Text>
              <Text style={{ fontSize: 10, color: colors.gray, marginTop: 4 }}>Role Based Mock</Text>
            </TouchableOpacity>

            {/* BUTTON 2: TAKE TEST */}
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: colors.lightGray }]}
              onPress={() => onNavigate('test')}
              activeOpacity={0.7}
            >
              <View style={[styles.iconContainer, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                <MaterialCommunityIcons name="clipboard-list" size={rs(32)} color="#10B981" />
              </View>
              <Text style={[styles.btnText, { color: colors.text }]}>Take Test</Text>
              <Text style={{ fontSize: 10, color: colors.gray, marginTop: 4 }}>Official Assessment</Text>
            </TouchableOpacity>

            {/* BUTTON 3: ASK AI */}
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: colors.lightGray }]}
              onPress={() => onNavigate('askAI')}
              activeOpacity={0.7}
            >
              <View style={[styles.iconContainer, { backgroundColor: 'rgba(139, 92, 246, 0.1)' }]}>
                <MaterialCommunityIcons name="brain" size={rs(32)} color="#8B5CF6" />
              </View>
              <Text style={[styles.btnText, { color: colors.text }]}>Ask AI</Text>
              <Text style={{ fontSize: 10, color: colors.gray, marginTop: 4 }}>Smart Assistant</Text>
            </TouchableOpacity>

            {/* BUTTON 4: PERFORMANCE INSIGHTS */}
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: colors.lightGray }]}
              onPress={() => onNavigate('analytics')}
              activeOpacity={0.7}
            >
              <View style={[styles.iconContainer, { backgroundColor: 'rgba(236, 72, 153, 0.1)' }]}>
                <MaterialCommunityIcons name="chart-box" size={rs(32)} color="#EC4899" />
              </View>
              <Text style={[styles.btnText, { color: colors.text }]}>Insights</Text>
              <Text style={{ fontSize: 10, color: colors.gray, marginTop: 4 }}>Performance Data</Text>
            </TouchableOpacity>
          </View>
          
         
        </View>
      </ScrollView>

      {/* Persistent Bottom Bar */}
      <View style={styles.bottomBarContainer}>
        <View style={[styles.bottomBar, { backgroundColor: colors.lightGray, borderColor: '#FFFFFF', borderWidth: 1.5 }]}>
          <TouchableOpacity style={styles.navItem} onPress={() => onNavigate('home')}>
            <MaterialCommunityIcons name="home-variant" size={26} color={colors.primary} />
            <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.navItem} onPress={() => onNavigate('analytics')}>
            <MaterialCommunityIcons name="chart-box-outline" size={26} color={colors.gray} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => onNavigate('jobs')}>
            <MaterialCommunityIcons name="briefcase-outline" size={26} color={colors.gray} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => onNavigate('resume')}>
            <MaterialCommunityIcons name="file-document-outline" size={26} color={colors.gray} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => onNavigate('profile')}>
            <MaterialCommunityIcons name="account-outline" size={26} color={colors.gray} />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

// Utils
const rs = (size: number) => {
  const scale = width / 375;
  const newSize = size * scale;
  return Math.round(Platform.OS === 'ios' ? newSize : newSize - 2);
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: responsiveSpacing(26, 25, 30),
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  welcomeSection: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greetingText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  userName: {
    fontSize: 24,
    fontWeight: '800',
  },
  notificationIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#020617',
  },
  quoteContainer: {
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  quoteBar: {
    width: 3,
    height: 30,
    backgroundColor: '#17D08C',
    borderRadius: 2,
    marginRight: 16,
  },
  dailyQuoteText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    fontStyle: 'italic',
  },
  mainContent: {
    paddingHorizontal: 24,
  },
  streakCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  streakInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  streakTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  streakSub: {
    fontSize: 12,
    color: '#64748B',
  },
  progressBar: {
    width: '100%',
    height: 6,
    borderRadius: 3,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 16,
    marginLeft: 4,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionBtn: {
    width: '48%',
    borderRadius: 24,
    padding: 20,
    alignItems: 'flex-start',
    minHeight: 150,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  btnText: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  onboardingReset: {
    marginTop: 40,
    padding: 20,
    alignItems: 'center',
  },
  onboardingResetText: {
    fontSize: 12,
    color: '#334155',
  },
  bottomBarContainer: {
    position: 'absolute',
    bottom: 12,
    left: 20,
    right: 20,
    zIndex: 100,
  },
  bottomBar: {
    flexDirection: 'row',
    borderRadius: 32,
    height: 64,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1.5,
    borderColor: '#00000010',
  },
  navItem: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    bottom: 6,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  modalBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
});
