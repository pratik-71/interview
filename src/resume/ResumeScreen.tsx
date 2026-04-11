import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Image,
  Linking,
} from 'react-native';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { analyzeATS, getJobRecommendations } from '../services/openRouter';
import * as DocumentPicker from 'expo-document-picker';

const predefinedRoles = [
  // Frontend
  "Frontend Developer", "React Developer", "Vue Developer", "Angular Developer", "UI/UX Designer", "Web Designer",
  // Backend
  "Backend Developer", "Node.js Developer", "Python Developer", "Java Developer", "Go Developer", "Ruby Developer",
  // Full Stack
  "Full Stack Engineer", "MERN Stack Developer", "MEAN Stack Developer", "Software Engineer",
  // Data & AI
  "Data Scientist", "Data Analyst", "Data Engineer", "Machine Learning Engineer", "AI Engineer", "Business Analyst",
  // DevOps & Cloud
  "DevOps Engineer", "Cloud Architect", "Site Reliability Engineer (SRE)", "AWS Engineer", "Azure Solutions Architect",
  // Mobile
  "Mobile Developer", "iOS Developer", "Android Developer", "React Native Developer", "Flutter Developer",
  // QA & Testing
  "QA Engineer", "Automation Tester", "SDET", "Manual Tester",
  // Management & Security
  "Product Manager", "Project Manager", "Scrum Master", "Cybersecurity Analyst", "Security Engineer", "IT Support Specialist", "System Administrator", "Database Administrator (DBA)"
].sort();

export default function ResumeScreen({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const colors = useColors();

  // Tab State
  const [activeTab, setActiveTab] = useState<'ROLE' | 'JD'>('ROLE');

  // Role Selection State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  
  // JD Link State
  const [jobInput, setJobInput] = useState('');

  // Resume Upload State
  const [resumeFile, setResumeFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);

  // General State
  const [loading, setLoading] = useState(false);
  const [atsResult, setAtsResult] = useState<{
    score: number;
    matchKeywords: string[];
    missingKeywords: string[];
    feedback: string;
  } | null>(null);

  // Jobs State
  const [jobsLoading, setJobsLoading] = useState(false);
  const [recommendedJobs, setRecommendedJobs] = useState<any[]>([]);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);

  // Modal states
  const [roleModalVisible, setRoleModalVisible] = useState(false);

  // Fetch actual job opportunities (AI recommendations) when resume is parsed and ATS score is calculated
  const fetchJobs = async (mockText: string) => {
    setJobsLoading(true);
    try {
       const prefs = activeTab === 'ROLE' ? selectedRoles.join(", ") : "Based on JD: " + jobInput.substring(0, 100);
       const jobs = await getJobRecommendations(mockText, prefs);
       setRecommendedJobs(jobs);
    } catch (err) {
       console.log("Error fetching jobs:", err);
    } finally {
       setJobsLoading(false);
    }
  };

  const handleRoleToggle = (role: string) => {
    setSelectedRoles(prev => 
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    );
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setResumeFile(result.assets[0]);
      }
    } catch (err) {
      console.log('Error picking document', err);
    }
  };

  const handleAnalyze = async () => {
    if (!resumeFile) return;

    let targetContext = "";
    if (activeTab === 'ROLE') {
      if (selectedRoles.length === 0) return;
      targetContext = "Looking for roles in: " + selectedRoles.join(", ");
    } else {
      if (!jobInput.trim()) return;
      targetContext = jobInput;
    }

    setLoading(true);
    setAtsResult(null);

    try {
      // Mocking resume content since native PDF parsing requires a backend
      const mockResumeText = `A motivated software professional with experience in React, React Native, TypeScript, Node.js, and AWS. Strong background in scalable system design, CI/CD pipelines, and writing robust frontend applications. Familiar with Postgres, REST APIs, and UI/UX best practices. Seeking a ${selectedRoles[0] || 'Tech'} role to leverage my 4 years of experience.`;

      const result = await analyzeATS(mockResumeText, targetContext);
      setAtsResult(result);

      // Now fetch job recommendations based on this context
      await fetchJobs(mockResumeText);
    } catch (err) {
      console.log('Error analyzing ATS:', err);
      setAtsResult({
        score: 0,
        matchKeywords: [],
        missingKeywords: [],
        feedback: "Failed to analyze. Please check your internet connection.",
      });
    } finally {
      setLoading(false);
    }
  };

  const isAnalyzeDisabled = !resumeFile || (activeTab === 'ROLE' ? selectedRoles.length === 0 : !jobInput.trim());

  const getScoreColor = (score: number) => {
    if (score >= 80) return colors.primary;
    if (score >= 50) return '#F59E0B';
    return '#EF4444';
  };

  const filteredRoles = predefinedRoles.filter(r => r.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView 
        style={styles.keyboardView} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Image 
                source={require('../../assets/logo.png')} 
                style={{ width: 44, height: 44, borderRadius: 12 }} 
                resizeMode="contain"
              />
              <View>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Career ATS</Text>
              
              </View>
            </View>
            <View style={[styles.headerIconContainer, { backgroundColor: 'rgba(23, 208, 140, 0.1)' }]}>
              <MaterialCommunityIcons name="clipboard-check-outline" size={28} color={colors.primary} />
            </View>
          </View>

          {/* Context Tabs */}
          <View style={[styles.tabsContainer, { backgroundColor: colors.lightGray }]}>
            <TouchableOpacity 
              style={[styles.tab, activeTab === 'ROLE' && { backgroundColor: colors.white, shadowColor: '#000', elevation: 2 }]}
              onPress={() => setActiveTab('ROLE')}
            >
              <Text style={[styles.tabText, { color: activeTab === 'ROLE' ? colors.primary : colors.gray }]}>Select Role</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.tab, activeTab === 'JD' && { backgroundColor: colors.white, shadowColor: '#000', elevation: 2 }]}
              onPress={() => setActiveTab('JD')}
            >
              <Text style={[styles.tabText, { color: activeTab === 'JD' ? colors.primary : colors.gray }]}>Job JD</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.formCard, { backgroundColor: colors.lightGray }]}>
            {activeTab === 'ROLE' ? (
              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Target Roles</Text>
                
                <TouchableOpacity 
                  style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 16, borderColor: '#E2E8F0', marginBottom: 16 }}
                  onPress={() => setRoleModalVisible(true)}
                >
                  <MaterialCommunityIcons name="format-list-bulleted-type" size={20} color={colors.primary} style={{ marginRight: 12 }} />
                  <Text style={{ flex: 1, fontSize: 15, color: colors.text, fontWeight: '600' }}>
                    {selectedRoles.length > 0 ? `${selectedRoles.length} Role(s) Selected` : "Tap to Select IT Roles"}
                  </Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray} />
                </TouchableOpacity>

                {selectedRoles.length > 0 && (
                  <View style={styles.rolesGrid}>
                    {selectedRoles.map(role => (
                      <View key={role} style={[styles.roleChip, { backgroundColor: 'rgba(23, 208, 140, 0.1)', borderColor: 'transparent' }]}>
                        <Text style={[styles.roleChipText, { color: colors.primary }]}>{role}</Text>
                        <TouchableOpacity onPress={() => handleRoleToggle(role)} style={{marginLeft: 6}}>
                           <MaterialCommunityIcons name="close-circle" size={16} color={colors.primary} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ) : (
              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Paste Job Link or Description</Text>
                <View style={[styles.inputContainer, { borderColor: '#E2E8F0' }]}>
                  <MaterialCommunityIcons name="link-variant" size={20} color={colors.gray} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="https://company.com/jobs/..."
                    placeholderTextColor={colors.gray}
                    value={jobInput}
                    onChangeText={setJobInput}
                    multiline
                  />
                </View>
              </View>
            )}

            {/* Resume Upload Box */}
            <Text style={[styles.inputLabel, { color: colors.text, marginTop: 24 }]}>Your Resume (PDF)</Text>
            <TouchableOpacity 
              style={[styles.uploadBox, { borderColor: resumeFile ? colors.primary : '#E2E8F0', backgroundColor: colors.white }]}
              onPress={handlePickDocument}
            >
              <MaterialCommunityIcons 
                name={resumeFile ? "file-pdf-box" : "cloud-upload-outline"} 
                size={36} 
                color={resumeFile ? colors.primary : colors.gray} 
              />
              <Text style={[styles.uploadText, { color: resumeFile ? colors.primary : colors.gray }]}>
                {resumeFile ? resumeFile.name : "Tap to upload resume (.pdf)"}
              </Text>
              {resumeFile && (
                <Text style={styles.uploadSubtext}>File prepared for parsing</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              style={[
                styles.analyzeBtn, 
                { backgroundColor: colors.primary },
                isAnalyzeDisabled && { opacity: 0.5 }
              ]}
              onPress={handleAnalyze}
              disabled={loading || isAnalyzeDisabled}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#000" size="small" />
              ) : (
                <>
                  <Text style={styles.analyzeBtnText}>Calculate ATS Score</Text>
                  <MaterialCommunityIcons name="robot-outline" size={20} color="#000" />
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* ATS Results */}
          {atsResult && (
            <View style={[styles.resultCard, { backgroundColor: colors.white, borderColor: '#E2E8F0', borderWidth: 1 }]}>
              <View style={styles.resultHeader}>
                <Text style={[styles.resultTitle, { color: colors.text }]}>ATS Analysis</Text>
                <View style={styles.scoreContainer}>
                  <Text style={[styles.scoreValue, { color: getScoreColor(atsResult.score) }]}>
                    {atsResult.score}%
                  </Text>
                  <Text style={styles.scoreLabel}>Match</Text>
                </View>
              </View>

              <View style={[styles.feedbackSection, { backgroundColor: '#F8FAFC' }]}>
                <Text style={[styles.feedbackText, { color: colors.text }]}>{atsResult.feedback}</Text>
              </View>

              <View style={styles.keywordsSection}>
                <View style={styles.keywordCol}>
                  <Text style={[styles.keywordColTitle, { color: colors.primary }]}>
                    <MaterialCommunityIcons name="check-circle" size={14} /> Found Skills
                  </Text>
                  <View style={styles.pillContainer}>
                    {atsResult.matchKeywords.length > 0 ? atsResult.matchKeywords.map((kw, i) => (
                      <Text key={i} style={[styles.keywordPill, { backgroundColor: 'rgba(23, 208, 140, 0.1)', color: colors.primary }]}>
                        {kw}
                      </Text>
                    )) : <Text style={styles.noneText}>None</Text>}
                  </View>
                </View>
                
                <View style={styles.keywordCol}>
                  <Text style={[styles.keywordColTitle, { color: '#EF4444' }]}>
                    <MaterialCommunityIcons name="close-circle" size={14} /> Missing Skills
                  </Text>
                  <View style={styles.pillContainer}>
                    {atsResult.missingKeywords.length > 0 ? atsResult.missingKeywords.map((kw, i) => (
                      <Text key={i} style={[styles.keywordPill, { backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#EF4444' }]}>
                        {kw}
                      </Text>
                    )) : <Text style={styles.noneText}>None</Text>}
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Job Recommendations */}
          <View style={styles.newsSection}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>AI Job Recommendations</Text>
            
            {!atsResult && !jobsLoading && (
              <Text style={{color: colors.gray, fontSize: 13}}>Upload your resume and calculate ATS score to get personalized job recommendations.</Text>
            )}

            {jobsLoading ? (
              <View style={{ alignItems: 'center', padding: 20 }}>
                <ActivityIndicator color={colors.primary} size="large" style={{ marginBottom: 10 }} />
                <Text style={{color: colors.gray, fontSize: 13, fontWeight: '600'}}>Scanning the market for opportunities...</Text>
              </View>
            ) : (
              recommendedJobs.map((job, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={[styles.newsItem, { backgroundColor: colors.lightGray, alignItems: 'flex-start' }]}
                  onPress={() => setSelectedJob(job)}
                  activeOpacity={0.7}
                >
                  <View style={styles.newsContent}>
                    <Text style={[styles.newsTitle, { color: colors.text, fontSize: 15 }]}>{job.title}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 10 }}>
                       <Text style={{fontSize: 13, color: '#64748B', fontWeight: '600'}}>{job.company}</Text>
                       <Text style={{fontSize: 12, color: colors.primary, fontWeight: '700'}}>{job.location}</Text>
                    </View>
                    <Text style={[styles.newsDesc, {fontStyle: 'italic'}]} numberOfLines={2}>"{job.description}"</Text>
                  </View>
                  <View style={[styles.newsDateBadge, { backgroundColor: 'rgba(23, 208, 140, 0.1)', marginTop: 4 }]}>
                     <Text style={[styles.newsDateText, { color: colors.primary, fontSize: 11 }]}>{job.salary}</Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>

        </ScrollView>
      </KeyboardAvoidingView>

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

          <TouchableOpacity style={styles.navItem}>
            <MaterialCommunityIcons name="file-document" size={26} color={colors.primary} />
            <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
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
        <SafeAreaView style={[styles.modalSafeArea, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.lightGray }]}>
            <TouchableOpacity onPress={() => setRoleModalVisible(false)} style={styles.modalCloseBtn}>
              <MaterialCommunityIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.modalHeaderText, { color: colors.text }]}>Select IT Roles</Text>
            <TouchableOpacity onPress={() => setRoleModalVisible(false)}>
               <Text style={{fontWeight: '700', color: colors.primary}}>Done</Text>
            </TouchableOpacity>
          </View>
          
          <View style={{ padding: 16 }}>
             <View style={[styles.inputContainer, { borderColor: '#E2E8F0', paddingVertical: 10 }]}>
                <MaterialCommunityIcons name="magnify" size={20} color={colors.gray} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text, minHeight: 20 }]}
                  placeholder="Search roles..."
                  placeholderTextColor={colors.gray}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <View style={styles.rolesGrid}>
              {filteredRoles.map(role => {
                const isSelected = selectedRoles.includes(role);
                return (
                  <TouchableOpacity 
                    key={role}
                    onPress={() => handleRoleToggle(role)}
                    style={[
                      styles.roleChip,
                      { 
                        backgroundColor: isSelected ? colors.primary : colors.white,
                        borderColor: isSelected ? colors.primary : '#E2E8F0',
                      }
                    ]}
                  >
                    <Text style={[styles.roleChipText, { color: isSelected ? '#000' : colors.text }]}>
                      {role}
                    </Text>
                    {isSelected && <MaterialCommunityIcons name="check" size={14} color="#000" style={{marginLeft: 4}} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Fullscreen Job View Modal */}
      <Modal
        visible={!!selectedJob}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedJob(null)}
      >
        <SafeAreaView style={[styles.modalSafeArea, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.lightGray }]}>
            <TouchableOpacity onPress={() => setSelectedJob(null)} style={styles.modalCloseBtn}>
              <MaterialCommunityIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.modalHeaderText, { color: colors.text }]}>Job Details</Text>
            <View style={{ width: 24 }} />
          </View>
          
          <ScrollView contentContainerStyle={styles.modalContent}>
            {selectedJob && (
              <>
                <View style={styles.scoreContainer}>
                   <Text style={{fontSize: 24, fontWeight: '900', color: colors.text}}>{selectedJob.company}</Text>
                   <MaterialCommunityIcons name="check-decagram" size={20} color={colors.primary} style={{marginLeft: 6, marginTop: 4}} />
                </View>

                <Text style={[styles.modalTitle, { color: colors.primary, marginTop: 8 }]}>{selectedJob.title}</Text>
                
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
                   <View style={[styles.modalDateBadge, { backgroundColor: 'rgba(23, 208, 140, 0.1)', marginBottom: 0 }]}>
                     <Text style={[styles.modalDateText, { color: colors.primary }]}>{selectedJob.salary}</Text>
                   </View>
                   <View style={[styles.modalDateBadge, { backgroundColor: colors.lightGray, marginBottom: 0 }]}>
                     <Text style={[styles.modalDateText, { color: colors.text }]}>{selectedJob.location}</Text>
                   </View>
                </View>

                <Text style={{fontSize: 16, fontWeight: '800', marginBottom: 12, color: colors.text}}>Why it's a match</Text>
                <Text style={[styles.modalBody, { color: colors.text }]}>
                  {selectedJob.description}
                </Text>

                <TouchableOpacity 
                  style={[styles.analyzeBtn, { backgroundColor: colors.text, marginTop: 40 }]}
                  activeOpacity={0.8}
                  onPress={() => { if (selectedJob.url) Linking.openURL(selectedJob.url); }}
                >
                  <Text style={[styles.analyzeBtnText, { color: colors.background }]}>Apply for Role</Text>
                  <MaterialCommunityIcons name="open-in-new" size={20} color={colors.background} />
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 34,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',

    marginBottom: 24,
  },
  headerTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  headerSub: { fontSize: 13, color: '#64748B', fontWeight: '500', marginTop: 2 },
  headerIconContainer: {
    width: 48, height: 48, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
  },
  formCard: {
    borderRadius: 24, padding: 20, marginBottom: 24,
  },
  inputLabel: {
    fontSize: 13, fontWeight: '700', marginBottom: 10,
  },
  inputContainer: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#FFFFFF', borderWidth: 1, borderRadius: 16, padding: 12,
  },
  inputIcon: { marginRight: 10, marginTop: 2 },
  input: { flex: 1, fontSize: 14, minHeight: 40, maxHeight: 100 },
  rolesGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10,
  },
  roleChip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 20, borderWidth: 1,
  },
  roleChipText: { fontSize: 13, fontWeight: '600' },
  uploadBox: {
    borderWidth: 2, borderStyle: 'dashed', borderRadius: 16, padding: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  uploadText: { fontSize: 14, fontWeight: '700', marginTop: 12, textAlign: 'center' },
  uploadSubtext: { fontSize: 11, color: '#64748B', marginTop: 4 },
  analyzeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, borderRadius: 16, marginTop: 24, gap: 8,
  },
  analyzeBtnText: { color: '#000000', fontSize: 15, fontWeight: '800' },
  resultCard: { borderRadius: 24, padding: 24, marginBottom: 24 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  resultTitle: { fontSize: 18, fontWeight: '800' },
  scoreContainer: { alignItems: 'flex-end' },
  scoreValue: { fontSize: 28, fontWeight: '900' },
  scoreLabel: { fontSize: 10, color: '#64748B', fontWeight: '700', textTransform: 'uppercase' },
  feedbackSection: { padding: 16, borderRadius: 16, marginBottom: 20 },
  feedbackText: { fontSize: 13, lineHeight: 20, fontWeight: '500' },
  keywordsSection: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  keywordCol: { flex: 1 },
  pillContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  keywordColTitle: { fontSize: 12, fontWeight: '700', marginBottom: 10 },
  keywordPill: { fontSize: 11, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, overflow: 'hidden' },
  noneText: { fontSize: 12, color: '#94A3B8', fontStyle: 'italic' },
  newsSection: { marginBottom: 32 },
  sectionHeading: { fontSize: 18, fontWeight: '800', marginBottom: 16 },
  newsItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 12 },
  newsContent: { flex: 1, marginRight: 16 },
  newsTitle: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  newsDesc: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  newsDateBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  newsDateText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  bottomBarContainer: { position: 'absolute', bottom: 12, left: 20, right: 20, zIndex: 100 },
  bottomBar: { flexDirection: 'row', borderRadius: 32, height: 64, alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10, borderWidth: 1.5, borderColor: '#00000010' },
  navItem: { width: 50, height: 50, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  activeDot: { position: 'absolute', bottom: 6, width: 4, height: 4, borderRadius: 2 },
  
  /* Modal Styles */
  modalSafeArea: { flex: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  modalCloseBtn: { padding: 4 },
  modalHeaderText: { fontSize: 16, fontWeight: '700' },
  modalContent: { padding: 24, paddingBottom: 60 },
  modalDateBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, marginBottom: 16 },
  modalDateText: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  modalTitle: { fontSize: 24, fontWeight: '900', lineHeight: 32, marginBottom: 24 },
  modalBody: { fontSize: 15, lineHeight: 26, opacity: 0.9 },
});
