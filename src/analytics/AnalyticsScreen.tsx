import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase, fetchUserStats } from '../services/supabase';

const { width } = Dimensions.get('window');

interface Stats {
  total_marks: number;
  max_possible_marks: number;
  voice_marks: number;
  test_type: string;
  technology: string;
  created_at: string;
  time_spent: number;
  questions_answered: number;
  total_questions: number;
}

export default function AnalyticsScreen({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const colors = useColors();
  const [stats, setStats] = useState<Stats[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    avgScore: 0,
    testsCompleted: 0,
    topTech: 'N/A',
    totalTime: '0h',
    voiceAvg: 0,
    accuracy: 0,
    streak: 1,
    skillBreakdown: [] as {tech: string, score: number}[],
    weeklyActivity: [40, 70, 45, 90, 65, 30, 80] // Mock data for chart
  });

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await fetchUserStats(user.id);
        if (data) {
          setStats(data);
          calculateSummary(data);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateSummary = (data: Stats[]) => {
    if (!data.length) return;
    
    const totalScore = data.reduce((acc, curr) => acc + (curr.total_marks / curr.max_possible_marks), 0);
    const avg = Math.round((totalScore / data.length) * 100);
    
    const totalVoice = data.reduce((acc, curr) => acc + (curr.voice_marks || 0), 0);
    const voiceAvg = Math.round((totalVoice / (data.length * 10)) * 100); // Assuming voice_marks is out of 10

    const totalAns = data.reduce((acc, curr) => acc + (curr.questions_answered || 0), 0);
    const totalQs = data.reduce((acc, curr) => acc + (curr.total_questions || 5), 0);
    const accuracy = Math.round((totalAns / totalQs) * 100);

    const techMap: Record<string, {total: number, count: number}> = {};
    data.forEach(s => {
      const tech = s.technology.split(',')[0];
      if (!techMap[tech]) techMap[tech] = {total: 0, count: 0};
      techMap[tech].total += (s.total_marks / s.max_possible_marks);
      techMap[tech].count += 1;
    });

    const breakdown = Object.entries(techMap).map(([tech, val]) => ({
      tech,
      score: Math.round((val.total / val.count) * 100)
    })).sort((a,b) => b.score - a.score);

    setSummary({
      avgScore: avg,
      testsCompleted: data.length,
      topTech: breakdown[0]?.tech || 'N/A',
      totalTime: `${Math.round(data.reduce((acc, s) => acc + (s.time_spent || 0), 0) / 60)}m`,
      voiceAvg,
      accuracy,
      streak: 3, // Manual mock as we don't track it in DB yet
      skillBreakdown: breakdown,
      weeklyActivity: [30, 50, 20, 80, 60, 40, 70]
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.header}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Performance</Text>
           
          </View>
          <TouchableOpacity style={[styles.headerIcon, { backgroundColor: colors.lightGray }]}>
             <MaterialCommunityIcons name="layers-triple-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={colors.primary} size="large" />
          </View>
        ) : (
          <>
            {/* Primary Metrics Grid */}
            <View style={styles.metricsGrid}>
               <View style={[styles.metricMain, { backgroundColor: colors.lightGray }]}>
                  <View style={styles.metricHeader}>
                    <Text style={styles.metricLabel}>Overall Mastery</Text>
                    <MaterialCommunityIcons name="trophy-variant" size={20} color="#F59E0B" />
                  </View>
                  <Text style={[styles.metricValue, { color: colors.text }]}>{summary.avgScore}%</Text>
                  <View style={styles.miniChart}>
                    {summary.weeklyActivity.map((h, i) => (
                      <View key={i} style={[styles.bar, { height: h * 0.4, backgroundColor: i === 6 ? colors.primary : colors.gray + '40' }]} />
                    ))}
                  </View>
               </View>
               <View style={styles.metricSide}>
                  <View style={[styles.metricSmall, { backgroundColor: colors.lightGray }]}>
                    <Text style={styles.metricLabel}>Accuracy</Text>
                    <Text style={[styles.metricValueSmall, { color: colors.text }]}>{summary.accuracy}%</Text>
                  </View>
                  <View style={[styles.metricSmall, { backgroundColor: colors.lightGray }]}>
                    <Text style={styles.metricLabel}>Voice Score</Text>
                    <Text style={[styles.metricValueSmall, { color: '#6366F1' }]}>{summary.voiceAvg}%</Text>
                  </View>
               </View>
            </View>

            {/* AI Career Path Banner */}
            <TouchableOpacity 
              activeOpacity={0.8}
              style={[styles.aiBanner, { backgroundColor: '#1E1B4B' }]}
              onPress={() => onNavigate('jobs')}
            >
              <View style={styles.aiContent}>
             
                <Text style={[styles.aiTitle]}>Recommended jobs for you</Text>
             
                <View style={[styles.aiBtn, { backgroundColor: colors.primary }]}>
                   <Text style={styles.aiBtnText}>View Opportunities</Text>
                   <MaterialCommunityIcons name="arrow-right" size={16} color="#000" />
                </View>
              </View>
              <MaterialCommunityIcons name="rocket-launch" size={100} color="rgba(99, 102, 241, 0.1)" style={styles.aiIconBg} />
            </TouchableOpacity>

            {/* Skill Radar / Progress Breakdown */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Skill Proficiency</Text>
              <View style={[styles.skillBox, { backgroundColor: colors.lightGray }]}>
                {summary.skillBreakdown.map((item, index) => (
                  <View key={index} style={styles.skillRow}>
                    <View style={styles.skillInfo}>
                      <Text style={[styles.skillName, { color: colors.text }]}>{item.tech}</Text>
                      <Text style={styles.skillPercent}>{item.score}%</Text>
                    </View>
                    <View style={[styles.progressBg, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
                      <View style={[styles.progressFill, { width: `${item.score}%`, backgroundColor: index === 0 ? colors.primary : '#6366F1' }]} />
                    </View>
                  </View>
                ))}
                {summary.skillBreakdown.length === 0 && (
                  <Text style={[styles.emptyHint, { color: colors.gray }]}>Complete technical tests to see your skill map.</Text>
                )}
              </View>
            </View>

            {/* Detailed Activity Feed */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Global Activity</Text>
                <TouchableOpacity><Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>Show More</Text></TouchableOpacity>
              </View>
              {stats.map((item, index) => (
                <TouchableOpacity key={index} style={[styles.activityItem, { backgroundColor: colors.lightGray }]}>
                  <View style={[styles.typeIcon, { backgroundColor: item.test_type === 'mock' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(23, 208, 140, 0.1)' }]}>
                    <MaterialCommunityIcons 
                      name={item.test_type === 'mock' ? 'account-voice' : 'code-tags'} 
                      size={24} 
                      color={item.test_type === 'mock' ? '#6366F1' : colors.primary} 
                    />
                  </View>
                  <View style={styles.activityInfo}>
                    <Text style={[styles.activityTitle, { color: colors.text }]}>{item.technology || 'Core Engineering'}</Text>
                    <Text style={styles.activityMeta}>{new Date(item.created_at).toLocaleDateString()} • {item.test_type.toUpperCase()}</Text>
                  </View>
                  <View style={styles.activityScore}>
                     <Text style={[styles.scoreVal, { color: (item.total_marks/item.max_possible_marks) > 0.8 ? colors.primary : '#F59E0B' }]}>
                        +{Math.round((item.total_marks / item.max_possible_marks) * 10)}
                     </Text>
                     <Text style={styles.scoreLabel}>POINTS</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Persistence Bottom Bar */}
      <View style={styles.bottomBarContainer}>
        <View style={[styles.bottomBar, { backgroundColor: colors.lightGray }]}>
          <TouchableOpacity style={styles.navItem} onPress={() => onNavigate('home')}>
            <MaterialCommunityIcons name="home-variant-outline" size={26} color={colors.gray} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.navItem}>
            <MaterialCommunityIcons name="chart-box" size={26} color={colors.primary} />
            <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  metricMain: {
    flex: 1.5,
    padding: 20,
    borderRadius: 24,
    justifyContent: 'space-between',
    minHeight: 160,
  },
  metricSide: {
    flex: 1,
    gap: 12,
  },
  metricSmall: {
    flex: 1,
    padding: 16,
    borderRadius: 24,
    justifyContent: 'center',
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metricValue: {
    fontSize: 36,
    fontWeight: '900',
    marginVertical: 10,
  },
  metricValueSmall: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  miniChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 40,
  },
  bar: {
    width: 6,
    borderRadius: 3,
  },
  aiBanner: {
    borderRadius: 28,
    padding: 24,
    marginBottom: 32,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 5,
  },
  aiContent: {
    zIndex: 2,
  },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  aiTagText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  aiTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 8,
  },
  aiDesc: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
    marginBottom: 20,
    maxWidth: '80%',
  },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
    gap: 8,
  },
  aiBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#000',
  },
  aiIconBg: {
    position: 'absolute',
    right: -20,
    bottom: -10,
    zIndex: 1,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },
  skillBox: {
    padding: 20,
    borderRadius: 24,
    gap: 20,
  },
  skillRow: {
    gap: 8,
  },
  skillInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skillName: {
    fontSize: 14,
    fontWeight: '700',
  },
  skillPercent: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  progressBg: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  emptyHint: {
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
  },
  typeIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  activityInfo: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  activityMeta: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  activityScore: {
    alignItems: 'flex-end',
    gap: 2,
  },
  scoreVal: {
    fontSize: 18,
    fontWeight: '900',
  },
  scoreLabel: {
    fontSize: 8,
    color: '#64748B',
    fontWeight: '800',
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
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
