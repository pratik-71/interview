import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
  Platform,
  Switch,
  Alert,
} from 'react-native';
import { useColors, useTheme } from '../stores/themeStore';
import { useAuthStore } from '../stores/authStore';
import { MaterialCommunityIcons, Ionicons, FontAwesome5, Feather } from '@expo/vector-icons';

import { supabase, fetchUserStats } from '../services/supabase';
import FeedbackModal from '../common/FeedbackModal';

const { width } = Dimensions.get('window');

export default function ProfileScreen({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const colors = useColors();
  const { isDark, toggleTheme } = useTheme();
  const { user, signOut } = useAuthStore();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [isFeedbackVisible, setFeedbackVisible] = useState(false);

  const [profileData, setProfileData] = useState({
    name: 'Loading...',
    role: 'User',
    email: 'Loading...',
    avatarUrl: null as string | null,
    location: '',
    joinDate: '',
    memberType: 'Hiring Candidate',
    stats: [
      { label: 'Avg Score', value: '0', icon: 'star' },
      { label: 'Sessions', value: '0', icon: 'clock-outline' },
      { label: 'Top Tech', value: '-', icon: 'trophy-outline' },
    ]
  });

  React.useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        let email = user.email || 'Unknown';
        let name = email.split('@')[0];
        
        let avgScore = '0';
        let sessions = '0';
        let topTech = '-';

        const { data: statsData } = await fetchUserStats(user.id);
        
        let fullName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
        let avatarUrl = user.user_metadata?.avatar_url || null;

        if (statsData && statsData.length > 0) {
          sessions = statsData.length.toString();
          const totalScore = statsData.reduce((acc, curr) => acc + (curr.total_marks / curr.max_possible_marks), 0);
          avgScore = Math.round((totalScore / statsData.length) * 100).toString() + '%';
          
          const techCounts: Record<string, number> = {};
          statsData.forEach(s => {
            const tech = s.technology.split(',')[0];
            techCounts[tech] = (techCounts[tech] || 0) + 1;
          });
          topTech = Object.entries(techCounts).sort((a,b) => b[1] - a[1])[0]?.[0] || '-';
        }

        setProfileData({
          name: fullName,
          role: 'Candidate',
          email: user.email || '',
          avatarUrl: avatarUrl,
          location: '',
          joinDate: new Date(user.created_at).toLocaleDateString() || '',
          memberType: 'Active Member',
          stats: [
            { label: 'Avg Score', value: avgScore, icon: 'star' },
            { label: 'Tests', value: sessions, icon: 'clock-outline' },
            { label: 'Top Skill', value: topTech, icon: 'trophy-outline' },
          ]
        });
      } catch (err) {
        console.error("Error loading profile", err);
      }

    }
    loadData();
  }, [user]);

  const sections = [
    {
      title: 'Account Settings',
      items: [
        { id: 'edit', title: 'Edit Profile', icon: 'account-edit-outline', color: '#6366F1' },
      ]
    },
    {
      title: 'Preferences',
      items: [
        { id: 'notif', title: 'Notifications', icon: 'bell-outline', color: '#EC4899' },
        { id: 'theme', title: 'Theme Mode', icon: 'palette-outline', color: '#8B5CF6' },
      ]
    },
    {
      title: 'Support',
      items: [
        { id: 'help', title: 'Help Center', icon: 'help-circle-outline', color: '#0EA5E9' },
      ]
    }
  ];

  const handleMenuPress = (id: string) => {
    switch (id) {
      case 'edit':
        onNavigate('onboarding');
        break;
      case 'resume':
        onNavigate('resume');
        break;
      case 'stats':
        onNavigate('analytics');
        break;
      case 'security':
        Alert.alert("Security", "Security settings coming soon.");
        break;
      case 'help':
        setFeedbackVisible(true);
        break;
      case 'privacy':
        Alert.alert("Privacy", "Our privacy policy is being updated.");
        break;
      default:
        break;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Modern Profile Header */}
        <View style={[styles.headerBg, { backgroundColor: colors.primary }]}>
          <TouchableOpacity style={styles.backButton} onPress={() => onNavigate('home')}>
            <MaterialCommunityIcons name="chevron-left" size={28} color="#000000" />
          </TouchableOpacity>
          
        
        </View>

        <View style={styles.headerContent}>
          <View style={styles.avatarWrapper}>
            <View style={[styles.avatarMain, { backgroundColor: colors.lightGray }]}>
              {profileData.avatarUrl ? (
                <Image source={{ uri: profileData.avatarUrl }} style={styles.avatarImage} />
              ) : (
                <Text style={[styles.avatarText, { color: colors.text }]}>
                   {profileData.name && profileData.name !== 'Loading...' ? profileData.name.substring(0, 2).toUpperCase() : 'ME'}
                </Text>
              )}
            </View>
          </View>

          
          <Text style={[styles.userName, { color: colors.text }]}>{profileData.name}</Text>
          <Text style={styles.userRole}>{profileData.role}</Text>
          
          <View style={styles.badgeContainer}>
            <View style={[styles.badge, { backgroundColor: 'rgba(46, 224, 179, 0.1)' }]}>
              <MaterialCommunityIcons name="check-decagram" size={14} color={colors.primary} />
              <Text style={[styles.badgeText, { color: colors.primary }]}>{profileData.memberType}</Text>
            </View>
          </View>

          {/* Stats Bar */}
          <View style={[styles.statsBar, { backgroundColor: colors.lightGray }]}>
            {profileData.stats.map((stat, index) => (
              <View key={index} style={[styles.statItem, index !== profileData.stats.length - 1 && styles.statDivider]}>
                <MaterialCommunityIcons name={stat.icon as any} size={20} color={colors.gray} />
                <Text style={[styles.statValue, { color: colors.text }]}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.mainContent}>
          {sections.map((section, sIndex) => (
            <View key={sIndex} style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <View style={[styles.menuCard, { backgroundColor: colors.lightGray }]}>
                {section.items.map((item, iIndex) => (
                  <TouchableOpacity 
                    key={item.id} 
                    style={[styles.menuItem, iIndex === section.items.length - 1 && { borderBottomWidth: 0 }]}
                    onPress={() => item.id !== 'notif' && item.id !== 'theme' && handleMenuPress(item.id)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.menuIconContainer, { backgroundColor: item.color + '15' }]}>
                      <MaterialCommunityIcons name={item.icon as any} size={22} color={item.color} />
                    </View>
                    <Text style={[styles.menuItemText, { color: colors.text }]}>{item.title}</Text>
                    
                    {item.id === 'notif' ? (
                      <Switch 
                        value={notificationsEnabled} 
                        onValueChange={setNotificationsEnabled}
                        trackColor={{ false: '#767577', true: colors.primary }}
                        thumbColor={Platform.OS === 'ios' ? undefined : '#f4f3f4'}
                      />
                    ) : item.id === 'theme' ? (
                      <Switch 
                        value={isDark} 
                        onValueChange={toggleTheme}
                        trackColor={{ false: '#767577', true: colors.primary }}
                        thumbColor={Platform.OS === 'ios' ? undefined : '#f4f3f4'}
                      />
                    ) : (
                      <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}

          <TouchableOpacity 
             style={[styles.logoutButton, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}
             onPress={signOut}
          >
            <MaterialCommunityIcons name="logout" size={20} color="#EF4444" />
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
          
          <Text style={styles.versionText}>Version 1.2.0 • Build 2024.1</Text>
        </View>
      </ScrollView>

      {/* Floating Bottom Bar */}
      <View style={styles.bottomBarContainer}>
        <View style={[styles.bottomBar, { backgroundColor: colors.lightGray }]}>
          <TouchableOpacity style={styles.navItem} onPress={() => onNavigate('home')}>
            <MaterialCommunityIcons name="home-variant-outline" size={26} color={colors.gray} />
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

          <TouchableOpacity style={styles.navItem}>
            <MaterialCommunityIcons name="account" size={26} color={colors.primary} />
            <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
          </TouchableOpacity>
        </View>
      </View>

      <FeedbackModal 
        isVisible={isFeedbackVisible} 
        onClose={() => setFeedbackVisible(false)} 
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  headerBg: {
    height: 180,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    alignItems: 'center',
    marginTop: -70,
    paddingHorizontal: 24,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  avatarMain: {
    width: 120,
    height: 120,
    borderRadius: 45,
    borderWidth: 4,
    borderColor: '#020617',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 40,
    fontWeight: '800',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 45,
  },
  editAvatar: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    width: 34,
    height: 34,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#020617',
  },
  userName: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '500',
    marginBottom: 12,
  },
  badgeContainer: {
    marginBottom: 24,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statsBar: {
    flexDirection: 'row',
    borderRadius: 24,
    paddingVertical: 20,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 3,
    marginBottom: 10,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statDivider: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.05)',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  mainContent: {
    paddingHorizontal: 24,
    marginTop: 20,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginLeft: 4,
  },
  menuCard: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.03)',
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  menuItemText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 20,
    marginTop: 10,
    gap: 10,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#EF4444',
  },
  versionText: {
    textAlign: 'center',
    marginTop: 24,
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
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
});
