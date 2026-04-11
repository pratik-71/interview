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
  FlatList,
  Image,
  Modal,
  TextInput,
  Linking,
  Clipboard,
  Alert,
} from 'react-native';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase, fetchUserStats } from '../services/supabase';
import { recommendJobs, generateReferralMessage } from '../services/openRouter';

const { width } = Dimensions.get('window');

interface Job {
  id: number;
  title: string;
  company: string;
  location?: string;
  salary: string;
  description: string;
  url: string;
  icon?: string;
  color?: string;
}

const predefinedRoles = [
  "Frontend Developer", "React Developer", "Vue Developer", "Angular Developer", "UI/UX Designer", "Web Designer",
  "Backend Developer", "Node.js Developer", "Python Developer", "Java Developer", "Go Developer", "Ruby Developer",
  "Full Stack Engineer", "MERN Stack Developer", "MEAN Stack Developer", "Software Engineer",
  "Data Scientist", "Data Analyst", "Data Engineer", "Machine Learning Engineer", "AI Engineer", "Business Analyst",
  "DevOps Engineer", "Cloud Architect", "Site Reliability Engineer (SRE)", "AWS Engineer", "Azure Solutions Architect",
  "Mobile Developer", "iOS Developer", "Android Developer", "React Native Developer", "Flutter Developer",
  "QA Engineer", "Automation Tester", "SDET", "Manual Tester",
  "Product Manager", "Project Manager", "Scrum Master", "Cybersecurity Analyst", "Security Engineer", "IT Support Specialist", "System Administrator", "Database Administrator (DBA)"
].sort();

export default function JobsScreen({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const colors = useColors();
  const [loading, setLoading] = useState(false);
  const [recommendedJobs, setRecommendedJobs] = useState<Job[]>([]);
  const [statsSummary, setStatsSummary] = useState<any>(null);

  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExperience, setSelectedExperience] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [expModalVisible, setExpModalVisible] = useState(false);

  const [referralModalVisible, setReferralModalVisible] = useState(false);
  const [selectedReferralJob, setSelectedReferralJob] = useState<Job | null>(null);
  const [referralMessage, setReferralMessage] = useState('');
  const [generatingReferral, setGeneratingReferral] = useState(false);

  const experienceLevels = ['0-1 Years (Entry Level)', '1-3 Years (Junior)', '3-5 Years (Mid-Level)', '5+ Years (Senior)'];

  useEffect(() => {
    if (hasSearched) {
      loadJobMarket();
    }
  }, [selectedRole, hasSearched]); // Re-run when selecting a role or clicking search


  const loadJobMarket = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await fetchUserStats(user.id);
        let summary: any = { avgScore: 0, testsCompleted: 0, topTech: selectedRole || 'Software Engineer', recentTech: selectedRole || 'Engineering' };
        
        if (data && data.length > 0) {
          summary = calculateSummary(data);
          // Override if manually selected
          if (selectedRole) {
             summary.topTech = selectedRole;
             summary.recentTech = selectedRole;
          }
          setStatsSummary(summary);
        } else if (selectedRole) {
          setStatsSummary(summary);
        }
        
        const aiJobs = await recommendJobs({
          ...summary,
          experience: selectedExperience,
          locationPreference: 'India, Remote'
        });
        setRecommendedJobs(aiJobs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateSummary = (data: any[]) => {
    const totalScore = data.reduce((acc, curr) => acc + (curr.total_marks / curr.max_possible_marks), 0);
    const avg = Math.round((totalScore / data.length) * 100);
    
    const techCounts: Record<string, number> = {};
    data.forEach(s => {
      const tech = s.technology.split(',')[0];
      techCounts[tech] = (techCounts[tech] || 0) + 1;
    });
    const top = Object.entries(techCounts).sort((a,b) => b[1] - a[1])[0]?.[0] || 'Software Engineer';
    const recent = data[0]?.technology || 'Engineering';

    return {
      avgScore: avg,
      testsCompleted: data.length,
      topTech: top,
      recentTech: recent
    };
  };

  const handleGetReferral = async (job: Job) => {
    setSelectedReferralJob(job);
    setReferralMessage('');
    setReferralModalVisible(true);
    setGeneratingReferral(true);
    try {
      const msg = await generateReferralMessage(job.title, job.company);
      setReferralMessage(msg);
    } catch (e) {
      setReferralMessage("Could not generate message at this time.");
    } finally {
      setGeneratingReferral(false);
    }
  };

  const handleOpenSearch = (job: Job) => {
    let query = job.company;
    if (job.location && !job.location.toLowerCase().includes('remote')) {
      query += ` ${job.location.split(',')[0]}`;
    }
    const searchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(query)}`;
    Linking.openURL(searchUrl);
  };

  const filteredRoles = predefinedRoles.filter(r => r.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Image 
              source={require('../../assets/logo.png')} 
              style={{ width: 44, height: 44, borderRadius: 12 }} 
              resizeMode="contain"
            />
            <View>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Career Hub</Text>
            
            </View>
          </View>
          <TouchableOpacity style={[styles.profileBtn, { backgroundColor: colors.lightGray }]}>
             <MaterialCommunityIcons name="briefcase-search-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Search Filter Header */}
        <View style={{ backgroundColor: colors.lightGray, borderRadius: 24, padding: 20, marginBottom: 32, borderWidth: 1, borderColor: '#00000005' }}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 12 }]}>Refine your Search</Text>
          
          <View style={{ gap: 12 }}>
            {/* Role Selection */}
            <TouchableOpacity 
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 }}
              onPress={() => setRoleModalVisible(true)}
            >
              <MaterialCommunityIcons name="briefcase-search" size={20} color={colors.primary} style={{ marginRight: 12 }} />
              <Text style={{ flex: 1, fontSize: 14, color: selectedRole ? colors.text : colors.gray, fontWeight: '600' }}>
                {selectedRole ? selectedRole : "Select Your Role..."}
              </Text>
              <MaterialCommunityIcons name="chevron-down" size={20} color={colors.gray} />
            </TouchableOpacity>

            {/* Experience Selection */}
            <TouchableOpacity 
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 }}
              onPress={() => setExpModalVisible(true)}
            >
              <MaterialCommunityIcons name="timeline-clock-outline" size={20} color={colors.primary} style={{ marginRight: 12 }} />
              <Text style={{ flex: 1, fontSize: 14, color: selectedExperience ? colors.text : colors.gray, fontWeight: '600' }}>
                {selectedExperience ? selectedExperience : "Select Experience Level..."}
              </Text>
              <MaterialCommunityIcons name="chevron-down" size={20} color={colors.gray} />
            </TouchableOpacity>

            {/* View Jobs Button */}
            <TouchableOpacity 
              style={{ 
                backgroundColor: (!selectedRole || !selectedExperience) ? colors.lightGray : colors.primary, 
                borderRadius: 16, 
                height: 54, 
                justifyContent: 'center', 
                alignItems: 'center',
                marginTop: 8,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: (!selectedRole || !selectedExperience) ? 0 : 0.3,
                shadowRadius: 10,
                elevation: (!selectedRole || !selectedExperience) ? 0 : 5,
                opacity: (!selectedRole || !selectedExperience) ? 0.5 : 1,
              }}
              activeOpacity={(!selectedRole || !selectedExperience) ? 1 : 0.8}
              onPress={() => {
                if (!selectedRole || !selectedExperience) {
                  Alert.alert('Select Filters', 'Please select both your role and experience level to find relevant jobs.');
                  return;
                }
                setHasSearched(true);
              }}
              disabled={false}
            >
              <Text style={{ color: (!selectedRole || !selectedExperience) ? colors.gray : '#000', fontWeight: '800', fontSize: 16 }}>Find Relevant Jobs</Text>
            </TouchableOpacity>
            {(!selectedRole || !selectedExperience) && (
              <Text style={{ textAlign: 'center', fontSize: 12, color: colors.gray, marginTop: 8, fontWeight: '600' }}>
                {!selectedRole && !selectedExperience
                  ? '↑ Select role & experience to continue'
                  : !selectedRole
                  ? '↑ Select your target role to continue'
                  : '↑ Select your experience level to continue'}
              </Text>
            )}
          </View>
        </View>


        {/* AI Recommendations Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Opportunity Matches</Text>
            {statsSummary && statsSummary.testsCompleted > 0 && (
              <View style={[styles.matchTag, { backgroundColor: 'rgba(23, 208, 140, 0.1)' }]}>
                <Text style={[styles.matchText, { color: colors.primary }]}>{statsSummary.avgScore}% Profile Match</Text>
              </View>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
                <ActivityIndicator color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.gray }]}>Scanning India & Remote Opportunities...</Text>
            </View>
          ) : !hasSearched ? (
            <View style={[styles.emptyBox, { backgroundColor: colors.lightGray }]}>
                <MaterialCommunityIcons name="briefcase-search" size={48} color={colors.gray} />
                <Text style={[styles.emptyText, { color: colors.gray }]}>Select your role and experience to discover tailored jobs in India and Remote.</Text>
            </View>
          ) : recommendedJobs.length > 0 ? (
            recommendedJobs.map((job, index) => (
              <TouchableOpacity 
                key={index} 
                style={[styles.jobItem, { backgroundColor: colors.lightGray }]}
                onPress={() => job.url && Linking.openURL(job.url)}
              >
                <View style={[styles.jobIcon, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
                  <MaterialCommunityIcons name="lightning-bolt" size={24} color="#F59E0B" />
                </View>
                <View style={styles.jobInfo}>
                  <Text style={[styles.jobName, { color: colors.text }]}>{job.title}</Text>
                  <Text style={styles.jobMeta}>{job.company} • {job.salary}</Text>
                  <Text style={styles.jobDesc} numberOfLines={2}>{job.description}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 8 }}>
                  <TouchableOpacity 
                    style={[styles.applyBtn, { borderColor: colors.primary, width: 90, alignItems: 'center' }]}
                    onPress={() => job.url && Linking.openURL(job.url)}
                  >
                     <Text style={[styles.applyBtnText, { color: colors.primary }]}>Apply</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.applyBtn, { 
                      backgroundColor: !selectedRole ? 'rgba(100,100,100,0.1)' : 'rgba(23, 208, 140, 0.1)', 
                      borderColor: 'transparent', 
                      width: 90, 
                      alignItems: 'center',
                      opacity: !selectedRole ? 0.4 : 1
                    }]}
                    onPress={() => {
                      if (!selectedRole) {
                        Alert.alert('Select Role', 'Please select your target role first.');
                        return;
                      }
                      handleGetReferral(job);
                    }}
                    disabled={!selectedRole}
                  >
                     <Text style={[styles.applyBtnText, { color: !selectedRole ? colors.gray : colors.primary }]}>Get Ref</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={[styles.emptyBox, { backgroundColor: colors.lightGray }]}>
                <MaterialCommunityIcons name="robot-confused-outline" size={48} color={colors.gray} />
                <Text style={[styles.emptyText, { color: colors.gray }]}>No tailored matches yet. Complete more tests to unlock AI recommendations.</Text>
            </View>
          )}

        </View>

        {/* Market Insights Banner */}
        <View style={[styles.insightBanner, { backgroundColor: colors.primary }]}>
           <View style={styles.insightContent}>
             <Text style={styles.insightTitle}>Market Insight</Text>
             <Text style={styles.insightDesc}>Demand for {statsSummary?.topTech || 'Full Stack'} skills has grown 40% this quarter. Upgrade your certifications now.</Text>
           </View>
           <MaterialCommunityIcons name="trending-up" size={40} color="#000" style={{ opacity: 0.2 }} />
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

          <TouchableOpacity style={styles.navItem}>
            <MaterialCommunityIcons name="briefcase" size={26} color={colors.primary} />
            <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => onNavigate('resume')}>
            <MaterialCommunityIcons name="file-document-outline" size={26} color={colors.gray} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => onNavigate('profile')}>
            <MaterialCommunityIcons name="account-outline" size={26} color={colors.gray} />
          </TouchableOpacity>
        </View>
      </View>
      {/* Fullscreen Role Selection Modal */}
      <Modal
        visible={roleModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setRoleModalVisible(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.lightGray }}>
            <TouchableOpacity onPress={() => setRoleModalVisible(false)} style={{ padding: 4 }}>
              <MaterialCommunityIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>Select Target Role</Text>
            <View style={{ width: 24 }} />
          </View>
          
          <View style={{ padding: 16 }}>
             <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.lightGray, borderRadius: 16, padding: 10 }}>
                <MaterialCommunityIcons name="magnify" size={20} color={colors.gray} style={{ marginRight: 10 }} />
                <TextInput
                  style={{ flex: 1, fontSize: 14, color: colors.text, minHeight: 20 }}
                  placeholder="Search roles..."
                  placeholderTextColor={colors.gray}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {filteredRoles.map(role => {
                const isSelected = selectedRole === role;
                return (
                  <TouchableOpacity 
                    key={role}
                    onPress={() => {
                        setSelectedRole(role);
                        setRoleModalVisible(false);
                    }}
                    style={{ 
                        flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10,
                        borderRadius: 20, borderWidth: 1,
                        backgroundColor: isSelected ? colors.primary : colors.white,
                        borderColor: isSelected ? colors.primary : '#E2E8F0',
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: isSelected ? '#000' : colors.text }}>
                      {role}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
      
      {/* Experience Selection Modal */}
      <Modal
        visible={expModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setExpModalVisible(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.lightGray }}>
            <TouchableOpacity onPress={() => setExpModalVisible(false)} style={{ padding: 4 }}>
              <MaterialCommunityIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>Experience Level</Text>
            <View style={{ width: 24 }} />
          </View>

          <View style={{ padding: 20, gap: 12 }}>
            {experienceLevels.map((lvl) => (
              <TouchableOpacity
                key={lvl}
                onPress={() => {
                  setSelectedExperience(lvl);
                  setExpModalVisible(false);
                }}
                style={{
                  padding: 18,
                  borderRadius: 16,
                  backgroundColor: selectedExperience === lvl ? colors.primary : colors.lightGray,
                  borderWidth: 1,
                  borderColor: selectedExperience === lvl ? colors.primary : '#00000005',
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: '700', color: selectedExperience === lvl ? '#000' : colors.text }}>{lvl}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </SafeAreaView>
      </Modal>

      {/* Referral Modal */}
      <Modal
        visible={referralModalVisible}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setReferralModalVisible(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.lightGray }}>
            <TouchableOpacity onPress={() => setReferralModalVisible(false)} style={{ padding: 4 }}>
              <MaterialCommunityIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>Get Referral</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 60 }}>
            {selectedReferralJob && (
               <>
                 <Text style={{ fontSize: 20, fontWeight: '800', marginBottom: 4, color: colors.text }}>
                    {selectedReferralJob.company}
                 </Text>
                 <Text style={{ fontSize: 14, color: colors.gray, marginBottom: 24 }}>
                    {selectedReferralJob.title}
                 </Text>

                 <TouchableOpacity
                    style={{ backgroundColor: '#0A66C2', padding: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 32 }}
                    onPress={() => handleOpenSearch(selectedReferralJob)}
                    activeOpacity={0.8}
                 >
                    <MaterialCommunityIcons name="linkedin" size={24} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 15 }}>Find People to Refer You</Text>
                 </TouchableOpacity>

                 <Text style={{ fontSize: 15, fontWeight: '700', marginBottom: 12, color: colors.text }}>
                    Suggested LinkedIn Message:
                 </Text>

                 {generatingReferral ? (
                   <View style={{ padding: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lightGray, borderRadius: 16, borderWidth: 1, borderColor: '#00000005' }}>
                      <ActivityIndicator color={colors.primary} size="large" />
                      <Text style={{ marginTop: 16, color: colors.gray, fontWeight: '600' }}>AI is analyzing job details & drafting your message...</Text>
                   </View>
                 ) : (
                   <View style={{ backgroundColor: colors.lightGray, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#00000008' }}>
                      <TextInput 
                        multiline 
                        value={referralMessage}
                        editable={false}
                        style={{ fontSize: 14, color: colors.text, lineHeight: 22, minHeight: 120, textAlignVertical: 'top' }}
                      />
                   </View>
                 )}
                 {!generatingReferral && referralMessage.length > 0 && (
                   <TouchableOpacity
                     style={{ 
                       marginTop: 16, 
                       backgroundColor: colors.primary, 
                       borderRadius: 12, 
                       paddingVertical: 14, 
                       flexDirection: 'row', 
                       alignItems: 'center',
                       justifyContent: 'center',
                       gap: 8
                     }}
                     activeOpacity={0.8}
                     onPress={() => {
                       Clipboard.setString(referralMessage);
                       Alert.alert('Copied!', 'Referral message copied to clipboard.');
                     }}
                   >
                     <MaterialCommunityIcons name="content-copy" size={18} color="#000" />
                     <Text style={{ fontSize: 15, fontWeight: '800', color: '#000' }}>Copy Message</Text>
                   </TouchableOpacity>
                 )}

                {/* Action Buttons — Apply & Get Ref */}
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
                  <TouchableOpacity
                    style={{ flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: colors.primary, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}
                    activeOpacity={0.8}
                    onPress={() => selectedReferralJob?.url && Linking.openURL(selectedReferralJob.url)}
                  >
                    <MaterialCommunityIcons name="send-outline" size={18} color={colors.primary} />
                    <Text style={{ fontSize: 15, fontWeight: '800', color: colors.primary }}>Apply</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ flex: 1, borderRadius: 12, backgroundColor: colors.primary, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}
                    activeOpacity={0.8}
                    onPress={() => selectedReferralJob && handleOpenSearch(selectedReferralJob)}
                  >
                    <MaterialCommunityIcons name="account-search" size={18} color="#000" />
                    <Text style={{ fontSize: 15, fontWeight: '800', color: '#000' }}>Get Referral</Text>
                  </TouchableOpacity>
                </View>
               </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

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
    marginBottom: 32,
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
  profileBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },
  featuredList: {
    gap: 16,
    paddingRight: 20,
  },
  featuredCard: {
    width: 220,
    borderRadius: 24,
    padding: 20,
    minHeight: 240,
    justifyContent: 'space-between',
  },
  cardHeader: {
    width: 60,
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    marginTop: 20,
  },
  companyName: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginVertical: 4,
    lineHeight: 22,
  },
  salary: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 8,
  },
  matchTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  matchText: {
    fontSize: 11,
    fontWeight: '800',
  },
  loadingBox: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  jobItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 24,
    marginBottom: 16,
  },
  jobIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  jobInfo: {
    flex: 1,
    marginRight: 12,
  },
  jobName: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  jobMeta: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 6,
  },
  jobDesc: {
    fontSize: 11,
    color: '#94A3B8',
    lineHeight: 16,
  },
  applyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  applyBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  emptyBox: {
    padding: 40,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
  },
  insightBanner: {
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 40,
  },
  insightContent: {
    flex: 1,
  },
  insightTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#000',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  insightDesc: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    lineHeight: 18,
    opacity: 0.8,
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
    width: 40,
    height: 40,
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
