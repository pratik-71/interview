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
    improvement: 0,
    growthRate: 0,
    focusAreas: [] as {tech: string, score: number}[],
    skillBreakdown: [] as {tech: string, score: number}[],
    weeklyActivity: [40, 70, 45, 90, 65, 30, 80]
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
    
    // Improvement Logic
    const recentScores = data.slice(-2);
    let improvement = 0;
    if (recentScores.length === 2) {
      const last = (recentScores[1].total_marks / recentScores[1].max_possible_marks);
      const prev = (recentScores[0].total_marks / recentScores[0].max_possible_marks);
      improvement = Math.round((last - prev) * 100);
    }

    // Growth Rate (Simplified as score delta over history)
    const growthRate = data.length > 5 ? Math.round(((data[data.length-1].total_marks/data[data.length-1].max_possible_marks) - (data[0].total_marks/data[0].max_possible_marks)) * 100) : 15;

    const totalVoice = data.reduce((acc, curr) => acc + (curr.voice_marks || 0), 0);
    const voiceAvg = Math.round((totalVoice / (data.length * 10)) * 100); 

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

    const focus = breakdown.filter(s => s.score < 75).slice(0, 3);

    setSummary({
      avgScore: avg,
      testsCompleted: data.length,
      topTech: breakdown[0]?.tech || 'N/A',
      totalTime: `${Math.round(data.reduce((acc, s) => acc + (s.time_spent || 0), 0) / 60)}m`,
      voiceAvg,
      accuracy,
      improvement,
      growthRate,
      focusAreas: focus,
      skillBreakdown: breakdown,
      weeklyActivity: data.slice(-7).map(s => Math.round((s.total_marks / s.max_possible_marks) * 100))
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
                    <View style={[styles.trendBadge, { backgroundColor: summary.improvement >= 0 ? 'rgba(23, 208, 140, 0.1)' : 'rgba(239, 68, 68, 0.1)' }]}>
                      <MaterialCommunityIcons name={summary.improvement >= 0 ? "trending-up" : "trending-down"} size={14} color={summary.improvement >= 0 ? colors.primary : colors.red} />
                      <Text style={[styles.trendText, { color: summary.improvement >= 0 ? colors.primary : colors.red }]}>{Math.abs(summary.improvement)}%</Text>
                    </View>
                  </View>
                  <Text style={[styles.metricValue, { color: colors.text }]}>{summary.avgScore}%</Text>
                  <View style={styles.miniChart}>
                    {summary.weeklyActivity.length > 0 ? summary.weeklyActivity.map((h, i) => (
                      <View key={i} style={[styles.bar, { height: Math.max(10, h * 0.4), backgroundColor: i === summary.weeklyActivity.length - 1 ? colors.primary : colors.gray + '40' }]} />
                    )) : [20, 30, 45, 60, 55, 70, 85].map((h, i) => (
                      <View key={i} style={[styles.bar, { height: h * 0.4, backgroundColor: i === 6 ? colors.primary : colors.gray + '20' }]} />
                    ))}
                  </View>
               </View>
               <View style={styles.metricSide}>
                  <View style={[styles.metricSmall, { backgroundColor: colors.lightGray }]}>
                    <Text style={styles.metricLabel}>Growth Rate</Text>
                    <Text style={[styles.metricValueSmall, { color: colors.primary }]}>+{summary.growthRate}%</Text>
                  </View>
                  <View style={[styles.metricSmall, { backgroundColor: colors.lightGray }]}>
                    <Text style={styles.metricLabel}>Test Count</Text>
                    <Text style={[styles.metricValueSmall, { color: colors.text }]}>{summary.testsCompleted}</Text>
                  </View>
               </View>
            </View>

            {/* Focus Areas */}
            {summary.focusAreas.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Focus Areas</Text>
                <View style={[styles.focusContainer, { backgroundColor: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.1)', borderWidth: 1 }]}>
                  {summary.focusAreas.map((item, idx) => (
                    <View key={idx} style={styles.focusItem}>
                      <MaterialCommunityIcons name="alert-circle-outline" size={20} color={colors.red} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.focusTech, { color: colors.text }]}>{item.tech}</Text>
                        <Text style={styles.focusSub}>Score below 75% ({item.score}%)</Text>
                      </View>
                      <TouchableOpacity style={[styles.focusBtn, { backgroundColor: colors.red + '15' }]} onPress={() => onNavigate('test')}>
                        <Text style={[styles.focusBtnText, { color: colors.red }]}>Practice</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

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
    width: 8,
    borderRadius: 4,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  trendText: {
    fontSize: 12,
    fontWeight: '800',
  },
  focusContainer: {
    borderRadius: 24,
    padding: 16,
    gap: 16,
  },
  focusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  focusTech: {
    fontSize: 15,
    fontWeight: '700',
  },
  focusSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  focusBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  focusBtnText: {
    fontSize: 12,
    fontWeight: '800',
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
    borderWidth: 2,
    borderColor: '#292a2bff',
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
