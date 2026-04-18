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
        <View style={[styles.headerContainer, { backgroundColor: colors.primary }]}>
          <Animated.View style={[
            styles.welcomeSection, 
            { 
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}>
            <View style={styles.headerTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <View style={[styles.logoWrapper, { backgroundColor: '#FFFFFF' }]}>
                  <Image 
                    source={require('../../assets/logo.png')} 
                    style={styles.headerLogo} 
                    resizeMode="contain"
                  />
                </View>
                <View>
                  <Text style={[styles.greetingText, { color: 'rgba(255,255,255,0.8)' }]}>{greeting},</Text>
                  <Text style={[styles.userName, { color: '#FFFFFF' }]}>LevelUP</Text>
                </View>
              </View>
              <TouchableOpacity style={[styles.notifBtn, { borderColor: 'rgba(255,255,255,0.3)' }]}>
                <MaterialCommunityIcons name="bell-outline" size={24} color="#FFFFFF" />
                <View style={[styles.notifDot, { backgroundColor: '#FFFFFF', borderColor: colors.primary }]} />
              </TouchableOpacity>
            </View>

            <View style={[styles.quoteCard, { backgroundColor: 'rgba(255,255,255,0.12)', borderLeftWidth: 3, borderLeftColor: '#FFFFFF' }]}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                <MaterialCommunityIcons name="format-quote-open" size={18} color="#FFFFFF" />
                <Text style={[styles.quoteText, { color: '#FFFFFF' }]}>{dailyQuote}</Text>
              </View>
            </View>
          </Animated.View>
        </View>

        <View style={styles.mainContent}>
          <View style={[styles.streakCard, { backgroundColor: '#1E293B' }]}>
            <View style={styles.streakInfo}>
              <View>
                <Text style={[styles.streakTitle, { color: '#FFFFFF' }]}>{streak} Day Streak</Text>
                <Text style={[styles.streakSub, { color: '#94A3B8' }]}>Keep the momentum today!</Text>
              </View>
              <View style={styles.streakIconBox}>
                <MaterialCommunityIcons name="fire" size={32} color="#FF9933" />
              </View>
            </View>
          </View>

          <Text style={styles.sectionHeading}>levelUP Hub</Text>
          
          <View style={styles.gridContainer}>
            {/* BUTTON 1: PRACTICE */}
            <TouchableOpacity 
              style={[styles.premiumBtn, { backgroundColor: '#ECFDF5', borderColor: '#D1FAE5', borderWidth: 1 }]}
              onPress={() => handlePractisePress()}
              activeOpacity={0.7}
            >
              <View style={[styles.btnIconBox, { backgroundColor: '#FFFFFF' }]}>
                <MaterialCommunityIcons name="microphone" size={24} color={colors.primary} />
              </View>
              <View style={styles.btnContent}>
                <Text style={[styles.btnTitle, { color: '#064E3B' }]}>Practice Interview</Text>
                <Text style={[styles.btnSub, { color: '#059669' }]}>Role-based practice</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color="#059669" />
            </TouchableOpacity>

            {/* BUTTON 2: TAKE TEST */}
            <TouchableOpacity 
              style={[styles.premiumBtn, { backgroundColor: '#F0FDF4', borderColor: '#DCFCE7', borderWidth: 1 }]}
              onPress={() => onNavigate('test')}
              activeOpacity={0.7}
            >
              <View style={[styles.btnIconBox, { backgroundColor: '#FFFFFF' }]}>
                <MaterialCommunityIcons name="clipboard-check-outline" size={24} color="#10B981" />
              </View>
              <View style={styles.btnContent}>
                <Text style={[styles.btnTitle, { color: '#064E3B' }]}>Take test</Text>
                <Text style={[styles.btnSub, { color: '#16A34A' }]}>Test your knowledge</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color="#16A34A" />
            </TouchableOpacity>

            {/* BUTTON 3: ASK AI */}
            <TouchableOpacity 
              style={[styles.premiumBtn, { backgroundColor: '#F5F3FF', borderColor: '#EDE9FE', borderWidth: 1 }]}
              onPress={() => onNavigate('askAI')}
              activeOpacity={0.7}
            >
              <View style={[styles.btnIconBox, { backgroundColor: '#FFFFFF' }]}>
                <MaterialCommunityIcons name="auto-fix" size={24} color="#8B5CF6" />
              </View>
              <View style={styles.btnContent}>
                <Text style={[styles.btnTitle, { color: '#4C1D95' }]}>AI Assistant</Text>
                <Text style={[styles.btnSub, { color: '#7C3AED' }]}>Instant career help</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color="#7C3AED" />
            </TouchableOpacity>

            {/* BUTTON 4: INSIGHTS */}
            <TouchableOpacity 
              style={[styles.premiumBtn, { backgroundColor: '#FFF1F2', borderColor: '#FFE4E6', borderWidth: 1 }]}
              onPress={() => onNavigate('analytics')}
              activeOpacity={0.7}
            >
              <View style={[styles.btnIconBox, { backgroundColor: '#FFFFFF' }]}>
                <MaterialCommunityIcons name="chart-line-variant" size={24} color="#EC4899" />
              </View>
              <View style={styles.btnContent}>
                <Text style={[styles.btnTitle, { color: '#881337' }]}> Analytics</Text>
                <Text style={[styles.btnSub, { color: '#E11D48' }]}>Track your journey</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color="#E11D48" />
            </TouchableOpacity>
          </View>
          
         
        </View>
      </ScrollView>

      {/* Persistent Bottom Bar */}
      <View style={styles.bottomBarContainer}>
        <View style={[styles.bottomBar, { backgroundColor: colors.lightGray, borderColor: '#292a2bff', borderWidth: 2 }]}>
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
    backgroundColor: '#F1F5F9',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  headerContainer: {
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  welcomeSection: {
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 40,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  logoWrapper: {
    width: 38,
    height: 38,
    borderRadius: 14,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerLogo: {
    width: '100%',
    height: '100%',
  },
  greetingText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  userName: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  notifBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  notifDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#F8FAFC',
  },
  quoteCard: {
    padding: 20,
    borderRadius: 16,
  },
  quoteText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22,
    fontStyle: 'italic',
  },
  mainContent: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  streakCard: {
    borderRadius: 24,
    padding: 24,
    marginTop: -20,
    marginBottom: 32,
  },
  streakIconBox: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 153, 51, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  streakInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 0,
  },
  streakTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  streakSub: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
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
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 16,
    marginLeft: 4,
  },
  gridContainer: {
    gap: 12,
  },
  premiumBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
  },
  btnIconBox: {
    width: 52,
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  btnContent: {
    flex: 1,
  },
  btnTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  btnSub: {
    fontSize: 12,
    color: '#64748B',
  },
  bottomBarContainer: {
    position: 'absolute',
    bottom: 12,
    left: 24,
    right: 24,
    zIndex: 100,
  },
  bottomBar: {
    flexDirection: 'row',
    borderRadius: 44,
    height: 64,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    borderWidth: 2,
    borderColor: '#292a2bff',
  },
  navItem: {
    width: 50,
    height: 50,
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
    paddingVertical: 25,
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
