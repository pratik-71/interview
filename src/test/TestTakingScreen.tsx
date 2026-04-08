import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Dimensions,
  Alert,
  Modal,
  Linking,
  StatusBar,
  SafeAreaView,
  Platform,
  ScrollView,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { generateTestQuestions } from '../services/openRouter';

const { width, height } = Dimensions.get('window');
const isSmallScreen = width < 375;
const isMediumScreen = width >= 375 && width < 768;
const isLargeScreen = width >= 768;

// Responsive scaling function

// Responsive font sizes
const responsiveFontSize = (small: number, medium: number, large: number) => {
  if (isSmallScreen) return small;
  if (isMediumScreen) return medium;
  return large;
};

// Responsive spacing
const responsiveSpacing = (small: number, medium: number, large: number) => {
  if (isSmallScreen) return small;
  if (isMediumScreen) return medium;
  return large;
};

interface TestTakingScreenProps {
  testConfig: {
    testType: string;
    difficulty: string;
    totalQuestions: number;
    timeBased: boolean;
    selectedRole?: string;
    selectedTechnologies: string[];
  };
  onExit: () => void;
  onComplete: (results: TestResults) => void;
}

export interface TestResults {
  testType: string;
  difficulty: string;
  totalQuestions: number;
  questionsAnswered: number;
  totalMarks: number;
  voiceMarks: number;
  maxPossibleMarks: number;
  timeSpent: number;
  selectedRole?: string;
  selectedTechnologies: string[];
  answers: Record<number, string>;
  questionDetails: Array<{
    id: number;
    question: string;
    answer: string;
    score: number;
    voiceScore: number;
    isAudio: boolean;
  }>;
}

interface Question {
  id: number;
  question: string;
  timeLimit?: number; // in seconds
}

// Mock questions - in real app, these would come from API
const mockQuestions: Question[] = [
  { id: 1, question: "Explain the difference between let, const, and var in JavaScript.", timeLimit: 300 },
  { id: 2, question: "What is the purpose of React hooks? Give examples of commonly used hooks.", timeLimit: 300 },
  { id: 3, question: "Describe the concept of closures in JavaScript with a practical example.", timeLimit: 300 },
  { id: 4, question: "How does async/await work in JavaScript? Compare it with Promises.", timeLimit: 300 },
  { id: 5, question: "What is the Virtual DOM in React and how does it improve performance?", timeLimit: 300 },
];

export default function TestTakingScreen({ testConfig, onExit, onComplete }: TestTakingScreenProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets(); // Get safe area insets for notch handling
  
  // Recording refs
  const mediaRecorderRef = useRef<any>(null);
  const audioChunksRef = useRef<any[]>([]);
  const streamRef = useRef<any>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questionTimeRemaining, setQuestionTimeRemaining] = useState(300); // 5 minutes per question
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [showLoadingModal, setShowLoadingModal] = useState(true); // default true for api fetch
  const [submittedQuestions, setSubmittedQuestions] = useState<Set<number>>(new Set());
  const [currentScore, setCurrentScore] = useState<number | null>(null);
  const [showAnswerModal, setShowAnswerModal] = useState(false);
  const [answerMode, setAnswerMode] = useState<'text' | 'upload' | 'record'>('text');
  const [questionScores, setQuestionScores] = useState<Record<number, { score: number, voiceScore: number, isAudio: boolean }>>({});
  const [permissionStatus, setPermissionStatus] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [maxRecordingTime] = useState(60); // 1 minute max

  // Animation values
  const dotAnim1 = useRef(new Animated.Value(0.8)).current;
  const dotAnim2 = useRef(new Animated.Value(0.8)).current;
  const dotAnim3 = useRef(new Animated.Value(0.8)).current;
  const ringRotation = useRef(new Animated.Value(0)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseScale2 = useRef(new Animated.Value(1)).current;

  // Start animations
  useEffect(() => {
    if (showLoadingModal) {
      // Dot animations
      Animated.loop(
        Animated.sequence([
          Animated.timing(dotAnim1, { toValue: 1, duration: 600, useNativeDriver: true }),
          Animated.timing(dotAnim1, { toValue: 0.8, duration: 600, useNativeDriver: true })
        ])
      ).start();
      
      Animated.loop(
        Animated.sequence([
          Animated.timing(dotAnim2, { toValue: 1, duration: 600, useNativeDriver: true }),
          Animated.timing(dotAnim2, { toValue: 0.8, duration: 600, useNativeDriver: true })
        ])
      ).start();
      
      Animated.loop(
        Animated.sequence([
          Animated.timing(dotAnim3, { toValue: 1, duration: 600, useNativeDriver: true }),
          Animated.timing(dotAnim3, { toValue: 0.8, duration: 600, useNativeDriver: true })
        ])
      ).start();
      
      // Ring rotation
      Animated.loop(
        Animated.timing(ringRotation, { toValue: 1, duration: 2000, useNativeDriver: true })
      ).start();
      
      // Pulse animations
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseScale, { toValue: 1.2, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseScale, { toValue: 1, duration: 800, useNativeDriver: true })
        ])
      ).start();
      
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseScale2, { toValue: 1.2, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseScale2, { toValue: 1, duration: 800, useNativeDriver: true })
        ])
      ).start();
    }
  }, [showLoadingModal]);

  // Dynamic header height based on safe area
  const headerHeight = responsiveSpacing(48, 56, 64) + top;

  const totalQuestionsToDisplay = questions.length > 0 ? questions.length : (testConfig?.totalQuestions || 0);
  const currentQuestion = questions.length > 0 ? questions[currentQuestionIndex % questions.length] : undefined;
  const isLastQuestion = totalQuestionsToDisplay > 0 && currentQuestionIndex === totalQuestionsToDisplay - 1;

  useEffect(() => {
    if (!testConfig) return;
    let isMounted = true;
    async function loadQuestions() {
      setShowLoadingModal(true);
      try {
        const generated = await generateTestQuestions(testConfig);
        if (isMounted) setQuestions(generated);
      } catch (err) {
        console.error(err);
        if (isMounted) {
          setQuestions(mockQuestions.slice(0, testConfig?.totalQuestions || 5));
          Alert.alert('Notice', 'Failed to generate custom questions. Using fallback questions.');
        }
      } finally {
        if (isMounted) setShowLoadingModal(false);
      }
    }
    loadQuestions();
    return () => { isMounted = false; };
  }, [testConfig]);

  useEffect(() => {
    if (!testConfig?.timeBased) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          // Time's up - finish the test regardless of current question
          setIsSubmitted(true);
          const finalResults = generateFinalResults(answersRef.current);
          onComplete(finalResults);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [testConfig?.timeBased]);

  const generateFinalResults = (finalAnswers: Record<number, string>): TestResults => {
    const answeredCount = Object.keys(finalAnswers).length;
    let totalScore = 0;
    let voiceScoreTotal = 0;
    
    const questionDetails = questions.map(q => {
      const qScore = questionScores[q.id] || { score: 0, voiceScore: 0, isAudio: false };
      totalScore += qScore.score;
      voiceScoreTotal += qScore.voiceScore;
      
      return {
        id: q.id,
        question: q.question,
        answer: finalAnswers[q.id] || '',
        score: qScore.score,
        voiceScore: qScore.voiceScore,
        isAudio: qScore.isAudio
      };
    });

    return {
      testType: testConfig.testType,
      difficulty: testConfig.difficulty,
      totalQuestions: totalQuestionsToDisplay,
      questionsAnswered: answeredCount,
      totalMarks: totalScore,
      voiceMarks: voiceScoreTotal,
      maxPossibleMarks: totalQuestionsToDisplay * 10,
      timeSpent: (testConfig.totalQuestions * 60) - timeRemaining,
      selectedRole: testConfig.selectedRole,
      selectedTechnologies: testConfig.selectedTechnologies,
      answers: finalAnswers,
      questionDetails
    };
  };

  const handleExit = () => {
    setShowExitModal(true);
  };

  const confirmExit = () => {
    setShowExitModal(false);
    onExit();
  };

  const cancelExit = () => {
    setShowExitModal(false);
  };

  const handleStartRecording = async () => {
    try {
      // Check microphone permission
      if (Platform.OS === 'web') {
        // Web: Request microphone permission
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true
            } 
          });
          streamRef.current = stream;
          
          // Create MediaRecorder
          const mediaRecorder = new MediaRecorder(stream, {
            mimeType: 'audio/webm;codecs=opus'
          });
          
          mediaRecorderRef.current = mediaRecorder;
          audioChunksRef.current = [];
          
          mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
              audioChunksRef.current.push(event.data);
            }
          };
          
          mediaRecorder.onstop = () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            const audioUrl = URL.createObjectURL(audioBlob);
            console.log('Recording stopped, audio blob created:', audioUrl);
            
            // Update answers state so the submit button appears
            if (currentQuestion) {
              setAnswers(prev => ({
                ...prev,
                [currentQuestion.id]: `Audio recording uploaded (${formatTime(recordingTime)})`
              }));
            }
            
            // Just show submit button, don't auto-submit
            setRecordingTime(0);
            console.log('Recording stopped, showing submit button');
          };
          
          // Start recording
          mediaRecorder.start();
          setIsRecording(true);
          setIsPaused(false);
          setRecordingTime(0);
          console.log('Recording started on web');
          
        } catch (error: any) {
          if (error.name === 'NotAllowedError') {
            Alert.alert(
              "Microphone Permission Required",
              "Please allow microphone access to record audio.",
              [
                { text: "Cancel", style: "cancel" },
                { text: "Allow", onPress: () => handleStartRecording() }
              ]
            );
          } else {
            console.error('Web recording error:', error);
            Alert.alert("Recording Error", "Failed to access microphone. Please try again.");
          }
          return;
        }
      } else {
        // Mobile: Start recording directly
        setIsRecording(true);
        setIsPaused(false);
        setRecordingTime(0);
        console.log('Recording started on mobile');
      }
      
    } catch (error) {
      console.error('Error starting recording:', error);
      Alert.alert("Recording Error", "Failed to start recording. Please try again.");
    }
  };

  const handlePauseRecording = () => {
    if (!isRecording) return;
    
    try {
      if (Platform.OS === 'web' && mediaRecorderRef.current) {
        // Web: Pause/Resume MediaRecorder
        if (isPaused) {
          mediaRecorderRef.current.resume();
          console.log('Web recording resumed');
        } else {
          mediaRecorderRef.current.pause();
          console.log('Web recording paused');
        }
        setIsPaused(!isPaused);
      } else {
        // Mobile: Simulate pause/resume
        setIsPaused(!isPaused);
        console.log(`Mobile recording ${!isPaused ? 'paused' : 'resumed'}`);
      }
    } catch (error) {
      console.error('Error pausing recording:', error);
      Alert.alert("Recording Error", "Failed to pause recording. Please try again.");
    }
  };

  const handleStopRecording = () => {
    if (!isRecording) return;
    
    try {
      if (Platform.OS === 'web' && mediaRecorderRef.current) {
        // Web: Stop MediaRecorder
        mediaRecorderRef.current.stop();
        
        // Stop all tracks in the stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track: any) => track.stop());
        }
        
        setIsRecording(false);
        setIsPaused(false);
        console.log('Web recording stopped');
      } else {
        // Mobile: Just show submit button, don't auto-submit
        setIsRecording(false);
        setIsPaused(false);
        
        // Update answers state so the submit button appears
        if (currentQuestion) {
          setAnswers(prev => ({
            ...prev,
            [currentQuestion.id]: `Audio recording ready for evaluation (${formatTime(recordingTime)})`
          }));
        }
        
        setRecordingTime(0);
        console.log('Mobile recording stopped, showing submit button');
      }
    } catch (error) {
      console.error('Error stopping recording:', error);
      Alert.alert("Recording Error", "Failed to stop recording. Please try again.");
    }
  };

  const handleCloseRecording = () => {
    setIsRecording(false);
    setIsPaused(false);
    setRecordingTime(0);
    console.log('Recording cancelled by user');
  };

  const handleSelectFile = async () => {
    try {
      // File size limit (1 minute of audio ≈ 1MB for MP3)
      const maxFileSize = 1 * 1024 * 1024; // 1MB in bytes
      
      // Supported audio file types only
      const supportedTypes = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/m4a', 'audio/x-m4a', 'audio/aac', 'audio/x-aac', 'audio/ogg', 'audio/x-ogg'];
      const supportedExtensions = ['.mp3', '.wav', '.m4a', '.aac', '.ogg'];
      
      // Check storage space
      const hasStorageSpace = true; // Mock check
      if (!hasStorageSpace) {
        Alert.alert("Storage Full", "Not enough storage space to upload files.");
        return;
      }

      // Open file picker for audio files
      const result = await new Promise((resolve) => {
        // For web, use HTML file input
        if (Platform.OS === 'web') {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = supportedTypes.join(',') + ',' + supportedExtensions.map(ext => `*${ext}`).join(',');
          input.multiple = false;
          
          input.onchange = (e: any) => {
            const file = (e.target as HTMLInputElement)?.files?.[0];
            if (file) {
              resolve({
                name: file.name,
                size: file.size,
                type: file.type,
                uri: URL.createObjectURL(file)
              });
            } else {
              resolve(null);
            }
          };
          
          input.click();
        } else {
          // For mobile, use a simple prompt approach
          Alert.alert(
            "File Selection",
            "Please select an audio file from your device.\n\nSupported formats: MP3, WAV, M4A, AAC, OGG\nMax size: 1MB",
            [
              { text: "Cancel", style: "cancel" },
              { 
                text: "Select File", 
                onPress: () => {
                  // Simulate file selection for demo
                  resolve({
                    name: 'sample_audio.mp3',
                    size: 850 * 1024,
                    type: 'audio/mp3',
                    uri: 'mock://audio.mp3'
                  });
                }
              }
            ]
          );
        }
      });

      if (!result) {
        return; // User cancelled
      }

      const file = result as any;
      
      // Validate file type
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
      if (!supportedExtensions.includes(fileExtension)) {
        Alert.alert(
          "Invalid File Type", 
          "Please select an audio file. Supported formats: MP3, WAV, M4A, AAC, OGG"
        );
        return;
      }
      
      // Validate file size
      if (file.size > maxFileSize) {
        Alert.alert(
          "File Too Large", 
          "Audio file must be less than 1 minute (approximately 1MB)."
        );
        return;
      }
      
      // Start upload process
      setIsUploading(true);
      setUploadProgress(0);
      
      console.log('File selected:', file.name, 'Size:', file.size, 'Type:', file.type);
      
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return prev + 10;
        });
      }, 200);
      
      // Complete upload after progress
      setTimeout(() => {
        clearInterval(progressInterval);
        setUploadedFile(file.name);
        setUploadProgress(100);
        setIsUploading(false);
        
        console.log('Audio file uploaded successfully:', file.name);
      }, 2000);
      
    } catch (error) {
      console.error('Error selecting file:', error);
      setIsUploading(false);
      setUploadProgress(0);
      Alert.alert("Upload Error", "Failed to select file. Please try again.");
    }
  };

  const handleSwitchToUpload = () => {
    // Stop recording if active
    if (isRecording) {
      setIsRecording(false);
      setIsPaused(false);
      setRecordingTime(0);
      console.log('Recording stopped when switching to upload tab');
    }
    setAnswerMode('upload');
  };

  const handleSwitchToRecord = () => {
    setAnswerMode('record');
  };

  const handleUploadDone = () => {
    // Just show the submit button in modal, don't auto-submit
    console.log('Upload completed, showing submit button');
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      setQuestionTimeRemaining(60);
    }
  };

  const handleNext = () => {
    if (isLastQuestion) {
      handleSubmit();
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
      setQuestionTimeRemaining(60);
    }
  };

  const handleSubmit = () => {
    if (!currentQuestion) return;
    // Mark current question as submitted
    setSubmittedQuestions(prev => new Set(prev).add(currentQuestion.id));
    
    // Generate mock score for this question (in real app, this would come from AI)
    const isAudioAnswer = answers[currentQuestion.id]?.includes('Audio recording') || false;
    const mockScore = Math.floor(Math.random() * 3) + 7; // Random score between 7-10
    const mockVoiceScore = isAudioAnswer ? (Math.floor(Math.random() * 3) + 7) : 0;
    
    setCurrentScore(mockScore);
    
    // Store score in detailed state
    setQuestionScores(prev => ({
      ...prev,
      [currentQuestion.id]: {
        score: mockScore,
        voiceScore: mockVoiceScore,
        isAudio: isAudioAnswer
      }
    }));
    
    // If this is the last question, complete the test
    if (isLastQuestion) {
      setIsSubmitted(true);
      const finalResults = generateFinalResults({
        ...answers,
        [currentQuestion.id]: answers[currentQuestion.id]
      });
      onComplete(finalResults);
    }
    
    // Close audio modal if it was open
    setShowAnswerModal(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const calculateFinalStats = () => {
    let totalScore = 0;
    let voiceScore = 0;
    Object.values(questionScores).forEach(q => {
      totalScore += q.score;
      voiceScore += q.voiceScore;
    });
    const maxScore = totalQuestionsToDisplay * 10;
    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    return { totalScore, voiceScore, maxScore, percentage };
  };

  const finalStats = calculateFinalStats();

  if (!currentQuestion && !isSubmitted) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar barStyle="dark-content" translucent={false} backgroundColor={colors.background} />
        <Modal
          visible={showLoadingModal}
          transparent
          animationType="fade"
          onRequestClose={() => {}}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.loadingModalContent, { backgroundColor: colors.background, borderColor: colors.primary, borderWidth: 2 }]}>
              <View style={styles.loadingIconContainer}>
                <MaterialCommunityIcons name="loading" size={48} color={colors.primary} />
              </View>
              <Text style={[styles.loadingTitle, { color: colors.text }]}>
                Generating test questions for you...
              </Text>
              <View style={styles.instructionsContainer}>
                <Text style={[styles.instructionTitle, { color: colors.text }]}>Important Instructions:</Text>
                <View style={styles.instructionItem}>
                  <MaterialCommunityIcons name="alert" size={16} color={colors.primary} />
                  <Text style={[styles.instructionText, { color: colors.gray }]}>If you change app, you will be marked as cheating</Text>
                </View>
                <View style={styles.instructionItem}>
                  <MaterialCommunityIcons name="clock" size={16} color={colors.primary} />
                  <Text style={[styles.instructionText, { color: colors.gray }]}>Manage your time wisely</Text>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" translucent={false} backgroundColor={colors.background} />
      
      {/* Header */}
      <View style={[
        styles.header, 
        { 
          backgroundColor: colors.background,
          borderColor: colors.lightGray,
          paddingTop: responsiveSpacing(16, 20, 24),
          paddingBottom: responsiveSpacing(16, 20, 24),
          paddingLeft: responsiveSpacing(12, 16, 20),
          paddingRight: responsiveSpacing(12, 16, 20),
        }
      ]}>
        <View style={styles.leftHeader}>
          <TouchableOpacity
            style={[styles.headerExitButton, { borderColor: colors.gray }]}
            onPress={handleExit}
          >
            <MaterialCommunityIcons name="arrow-left" size={responsiveFontSize(18, 20, 22)} color={colors.text} />
            <Text style={[styles.headerExitText, { color: colors.text }]}>Exit</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.testInfo}>
          <Text style={[styles.headerTestType, { color: colors.text }]}>
            {testConfig?.testType ? testConfig.testType.split('_').map((word: string) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') : 'Test'}
          </Text>
          <Text style={[styles.headerDifficulty, { color: colors.gray }]}>
            {testConfig?.difficulty ? testConfig.difficulty.charAt(0).toUpperCase() + testConfig.difficulty.slice(1) : 'Standard'}
          </Text>
        </View>

        <View style={styles.rightHeader}>
          {testConfig?.timeBased ? (
            <Text style={[styles.headerTotalTime, { color: colors.primary }]}>
              {formatTime(timeRemaining)}
            </Text>
          ) : (
            <Text style={[styles.headerStatusText, { color: colors.text }]}>Infinite</Text>
          )}
          <Text style={[styles.headerQuestionCount, { color: colors.text }]}>
            {currentQuestionIndex + 1}/{totalQuestionsToDisplay}
          </Text>
        </View>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Question Section */}
        <View style={styles.questionSection}>

          <View style={styles.questionHeader}>
            <Text style={[styles.questionLabel, { color: colors.primary }]}>QUESTION {currentQuestionIndex + 1}</Text>
            
            <View style={styles.navigation}>
              <TouchableOpacity
                onPress={handlePrevious}
                style={[
                  styles.navButton,
                  { backgroundColor: 'rgba(255, 255, 255, 0.05)' },
                  currentQuestionIndex === 0 && styles.disabledButton
                ]}
                disabled={currentQuestionIndex === 0}
              >
                <MaterialCommunityIcons name="chevron-left" size={20} color={colors.text} />
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={handleNext}
                style={[
                  styles.navButton,
                  { backgroundColor: colors.primary }
                ]}
              >
                <MaterialCommunityIcons 
                  name={isLastQuestion ? 'check' : 'chevron-right'} 
                  size={20} 
                  color="#000000"
                />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={[styles.questionText, { color: colors.text }]}>
            {currentQuestion?.question}
          </Text>

        <View style={styles.answerContainer}>
          <TextInput
            style={[
              styles.answerInput,
              { 
                backgroundColor: colors.background,
                borderColor: colors.lightGray,
                color: colors.text
              }
            ]}
            multiline
            numberOfLines={8}
            placeholder="Type your answer here..."
            placeholderTextColor={colors.gray}
            value={currentQuestion ? (answers[currentQuestion.id] || '') : ''}
            onChangeText={(text) => {
              if (currentQuestion) {
                setAnswers(prev => ({ ...prev, [currentQuestion.id]: text }));
              }
            }}
            editable={!isSubmitted}
          />
          <TouchableOpacity 
            style={[styles.micButton, { backgroundColor: colors.primary }]}
            onPress={() => setShowAnswerModal(true)}
          >
            <MaterialCommunityIcons name="microphone" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity
          style={[
            styles.submitButton,
            { backgroundColor: colors.primary, marginTop: 10 },
            (!currentQuestion || !answers[currentQuestion.id] || answers[currentQuestion.id].trim().length === 0 || submittedQuestions.has(currentQuestion.id)) && styles.disabledButton
          ]}
          onPress={handleSubmit}
          disabled={!currentQuestion || !answers[currentQuestion.id] || answers[currentQuestion.id].trim().length === 0 || submittedQuestions.has(currentQuestion.id)}
        >
          <Text style={styles.submitButtonText}>
            {isLastQuestion ? 'Submit Test' : 'Submit Question'}
          </Text>
          <MaterialCommunityIcons name="send" size={20} color="#000000" />
        </TouchableOpacity>

        {/* Feedback Area - MOVED INSIDE QUESTION SECTION */}
        {currentQuestion && submittedQuestions.has(currentQuestion.id) && currentScore !== null && (
          <View style={[styles.feedbackArea, { borderTopColor: colors.lightGray }]}>
            <View style={styles.feedbackHeader}>
              <Text style={[styles.feedbackTitle, { color: colors.text }]}>
                Question {currentQuestionIndex + 1} Results
              </Text>
              <View style={[styles.scoreContainer, { backgroundColor: 'rgba(46, 224, 179, 0.12)' }]}>
                <MaterialCommunityIcons name="star" size={16} color={colors.primary} />
                <Text style={[styles.scoreText, { color: colors.primary }]}>
                  {currentScore}/10
                </Text>
              </View>
            </View>
            
            <View style={styles.feedbackContent}>
              <View style={styles.feedbackSection}>
                <Text style={[styles.feedbackSectionTitle, { color: colors.text }]}>AI Feedback</Text>
                <View style={styles.aiFeedbackPlaceholder}>
                  <MaterialCommunityIcons name="robot" size={24} color={colors.primary} />
                  <Text style={[styles.aiFeedbackText, { color: colors.gray }]}>
                    {currentScore >= 9 
                      ? "Excellent answer! You demonstrated deep understanding and provided comprehensive explanation."
                      : currentScore >= 7
                      ? "Good answer! You covered the main points well. Consider adding more specific examples for better clarity."
                      : "Your answer shows basic understanding. Try to be more detailed and provide practical examples."
                    }
                  </Text>
                </View>
              </View>
              
              {!isLastQuestion && (
                <View style={styles.feedbackSection}>
                  <Text style={[styles.feedbackSectionTitle, { color: colors.text }]}>Next Steps</Text>
                  <Text style={[styles.feedbackDescription, { color: colors.gray }]}>
                    Click "Next" to continue with the next question, or review your answer if needed.
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}
      </View>
    </ScrollView>
      
      {/* Final Test Results - Improved Full Screen UI */}
      <Modal
        visible={isSubmitted}
        transparent={false}
        animationType="fade"
        statusBarTranslucent
      >
        <SafeAreaView style={[styles.modalOverlay, { backgroundColor: colors.background }]}>
          <View style={styles.completionContainer}>
            <View style={styles.celebrationIcon}>
              <MaterialCommunityIcons name="trophy-outline" size={120} color={colors.primary} />
            </View>
            
            <Text style={[styles.completionTitle, { color: colors.text }]}>Congratulations!</Text>
            <Text style={[styles.completionSubtitle, { color: colors.gray }]}>You've completed the assessment</Text>

            <View style={styles.statsGrid}>
              <View style={[styles.statBox, { backgroundColor: 'rgba(46, 224, 179, 0.05)', borderColor: colors.primary }]}>
                <Text style={[styles.statValue, { color: colors.primary }]}>{finalStats.percentage.toFixed(0)}%</Text>
                <Text style={[styles.statLabel, { color: colors.gray }]}>Overall Accuracy</Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: 'rgba(255, 255, 255, 0.03)', borderColor: 'rgba(255,255,255,0.1)' }]}>
                <Text style={[styles.statValue, { color: colors.text }]}>{finalStats.totalScore}/{finalStats.maxScore}</Text>
                <Text style={[styles.statLabel, { color: colors.gray }]}>Total Marks</Text>
              </View>
            </View>

            <View style={[styles.voiceBox, { backgroundColor: 'rgba(59, 130, 246, 0.05)', borderColor: 'rgba(59, 130, 246, 0.3)' }]}>
              <View style={styles.voiceBoxHeader}>
                <MaterialCommunityIcons name="microphone" size={24} color="#3B82F6" />
                <Text style={[styles.voiceBoxTitle, { color: colors.text }]}>Voice Performance</Text>
              </View>
              <Text style={[styles.voiceBoxValue, { color: '#3B82F6' }]}>{finalStats.voiceScore} points</Text>
              <Text style={[styles.voiceBoxDesc, { color: colors.gray }]}>Evaluation based on your audio responses</Text>
            </View>

            <TouchableOpacity 
              style={[styles.exitToDashboardButton, { backgroundColor: colors.primary }]}
              onPress={() => onExit()}
            >
              <Text style={styles.exitToDashboardButtonText}>Exit to Dashboard</Text>
              <MaterialCommunityIcons name="home-outline" size={24} color="#000000" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
      
      {/* Exit Confirmation Modal */}
      <Modal
        visible={showExitModal}
        transparent
        animationType="fade"
        onRequestClose={() => {}} // Fix: Add empty function to prevent crashes
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.primary, borderWidth: 2 }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Are you sure you want to exit?
            </Text>
            <Text style={[styles.modalMessage, { color: colors.gray }]}>
              Your current progress will be saved but test will be marked as incomplete.
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, { borderColor: colors.lightGray }]}
                onPress={cancelExit}
              >
                <Text style={[styles.cancelButtonText, { color: colors.text }]}>No</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.exitConfirmButton, { backgroundColor: colors.primary }]}
                onPress={confirmExit}
              >
                <Text style={styles.exitConfirmButtonText}>Exit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      
      {/* Loading Modal */}
      <Modal
        visible={showLoadingModal}
        transparent
        animationType="fade"
        onRequestClose={() => {}} // Prevent closing
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.loadingModalContent, { backgroundColor: colors.background, borderColor: colors.primary, borderWidth: 2 }]}>
            <View style={styles.coolLoadingContainer}>
              {/* Simple rotating circles */}
              <View style={styles.loadingCirclesContainer}>
                <View style={[styles.loadingCircle, { backgroundColor: colors.primary }]} />
                <View style={[styles.loadingCircle, { backgroundColor: colors.primary }]} />
                <View style={[styles.loadingCircle, { backgroundColor: colors.primary }]} />
              </View>
              
              {/* Pulsing ring */}
              <View style={[styles.pulsingRing, { borderColor: colors.primary }]} />
              
              {/* Floating dots */}
              <View style={styles.floatingDots}>
                <View style={[styles.floatingDot, { backgroundColor: colors.primary }]} />
                <View style={[styles.floatingDot, { backgroundColor: colors.primary }]} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
      
      {/* Answer Options Modal */}
      <Modal
        visible={showAnswerModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAnswerModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.answerModalContent, { backgroundColor: colors.background, borderColor: colors.primary, borderWidth: 2 }]}>
            <View style={styles.answerModalHeader}>
              <Text style={[styles.answerModalTitle, { color: colors.text }]}>
                Choose Answer Method
              </Text>
              <TouchableOpacity onPress={() => setShowAnswerModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color={colors.gray} />
              </TouchableOpacity>
            </View>
            
            {/* Tabs */}
            <View style={styles.answerTabs}>
              <TouchableOpacity
                style={[
                  styles.answerTab,
                  answerMode === 'upload' && { 
                    backgroundColor: colors.primary,
                    borderColor: colors.primary 
                  }
                ]}
                onPress={handleSwitchToUpload}
              >
                <Text style={[
                  styles.answerTabText,
                  answerMode === 'upload' ? { color: '#FFFFFF' } : { color: colors.text }
                ]}>
                  Upload
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.answerTab,
                  answerMode === 'record' && { 
                    backgroundColor: colors.primary,
                    borderColor: colors.primary 
                  }
                ]}
                onPress={handleSwitchToRecord}
              >
                <Text style={[
                  styles.answerTabText,
                  answerMode === 'record' ? { color: '#FFFFFF' } : { color: colors.text }
                ]}>
                  Record
                </Text>
              </TouchableOpacity>
            </View>
            
            {/* Content based on selected mode */}
            {answerMode === 'upload' && (
              <View style={styles.uploadContent}>
                {isUploading ? (
                  <View style={styles.uploadProgress}>
                    <MaterialCommunityIcons name="upload" size={48} color={colors.primary} />
                    <Text style={[styles.uploadPromptText, { color: colors.text }]}>
                      Uploading file...
                    </Text>
                    <View style={styles.progressBar}>
                      <View 
                        style={[
                          styles.progressFill, 
                          { 
                            backgroundColor: colors.primary,
                            width: `${uploadProgress}%` 
                          }
                        ]} 
                      />
                    </View>
                    <Text style={[styles.progressText, { color: colors.gray }]}>
                      {uploadProgress}%
                    </Text>
                  </View>
                ) : !uploadedFile ? (
                  <View style={styles.uploadPrompt}>
                    <MaterialCommunityIcons name="music-note" size={48} color={colors.primary} />
                    <Text style={[styles.uploadPromptText, { color: colors.text }]}>
                      Select an audio file to upload
                    </Text>
                    <Text style={[styles.uploadSubtext, { color: colors.gray }]}>
                      Supported: MP3, WAV, M4A, AAC, OGG (Max 1 minute)
                    </Text>
                    <TouchableOpacity
                      style={[styles.selectFileButton, { backgroundColor: colors.primary }]}
                      onPress={handleSelectFile}
                    >
                      <Text style={styles.selectFileButtonText}>Select Audio File</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.uploadSuccess}>
                    <MaterialCommunityIcons name="check-circle" size={48} color={colors.primary} />
                    <Text style={[styles.uploadFileName, { color: colors.text }]}>
                      {uploadedFile}
                    </Text>
                    <Text style={[styles.uploadSuccessText, { color: colors.gray }]}>
                      File uploaded successfully
                    </Text>
                    <TouchableOpacity
                      style={[styles.doneButton, { backgroundColor: colors.primary }]}
                      onPress={handleUploadDone}
                    >
                      <Text style={styles.doneButtonText}>Done</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
            {answerMode === 'record' && (
              <View style={styles.recordContent}>
                {!isRecording ? (
                  <View style={styles.recordPrompt}>
                    {currentQuestion && answers[currentQuestion.id] && answers[currentQuestion.id].includes('Audio recording') ? (
                      <>
                        <MaterialCommunityIcons name="check-circle" size={48} color={colors.primary} />
                        <Text style={[styles.recordPromptText, { color: colors.text }]}>
                          Recording Ready
                        </Text>
                        <Text style={[styles.uploadSubtext, { color: colors.gray }]}>
                          {currentQuestion ? answers[currentQuestion.id] : ''}
                        </Text>
                        <TouchableOpacity
                          style={[styles.startRecordButton, { backgroundColor: colors.lightGray, marginTop: 10 }]}
                          onPress={() => {
                            if (currentQuestion) {
                              setAnswers(prev => ({ ...prev, [currentQuestion.id]: '' }));
                            }
                            setUploadedFile(null);
                          }}
                        >
                          <MaterialCommunityIcons name="refresh" size={20} color={colors.text} />
                          <Text style={[styles.recordButtonText, { color: colors.text }]}>Record Again</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <>
                        <MaterialCommunityIcons name="microphone" size={48} color={colors.primary} />
                        <Text style={[styles.recordPromptText, { color: colors.text }]}>
                          Ready to record
                        </Text>
                        <TouchableOpacity
                          style={[styles.startRecordButton, { backgroundColor: colors.primary }]}
                          onPress={handleStartRecording}
                        >
                          <MaterialCommunityIcons name="microphone" size={20} color="#000000" />
                          <Text style={[styles.recordButtonText, { color: '#000000' }]}>Start Recording</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                ) : (
                  <View style={styles.recordingInterface}>
                    <View style={styles.recordingStatus}>
                      <MaterialCommunityIcons 
                        name={isPaused ? "microphone-off" : "microphone"} 
                        size={32} 
                        color={isPaused ? colors.gray : colors.primary} 
                      />
                      <Text style={[styles.recordingText, { color: colors.text }]}>
                        {isPaused ? "Paused" : "Recording..."}
                      </Text>
                      <Text style={[styles.recordingTimer, { color: colors.primary }]}>
                        {formatTime(recordingTime)}
                      </Text>
                    </View>
                    
                    <View style={styles.recordingControls}>
                      <TouchableOpacity
                        style={[styles.recordingControlButtonLong, { backgroundColor: colors.lightGray }]}
                        onPress={handleCloseRecording}
                      >
                         <Text style={{ color: colors.text, fontWeight: '700' }}>Cancel</Text>
                      </TouchableOpacity>
                      
                      <TouchableOpacity
                        style={[styles.recordingControlButtonLong, { backgroundColor: colors.lightGray }]}
                        onPress={handlePauseRecording}
                      >
                         <Text style={{ color: colors.text, fontWeight: '700' }}>{isPaused ? "Resume" : "Pause"}</Text>
                      </TouchableOpacity>
                      
                      <TouchableOpacity
                        style={[styles.recordingControlButtonLong, { backgroundColor: '#FF3B30' }]}
                        onPress={handleStopRecording}
                      >
                         <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Stop</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Submit Button - MOVED TO VERY BOTTOM */}
            {!isRecording && recordingTime === 0 && (uploadedFile || (currentQuestion && answers[currentQuestion.id] && (answers[currentQuestion.id].includes('Audio recording') || answers[currentQuestion.id].includes('recording ready')))) && currentQuestion && !submittedQuestions.has(currentQuestion.id) && (
              <View style={styles.submitSection}>
                <TouchableOpacity
                  style={[styles.submitButton, { backgroundColor: colors.primary }]}
                  onPress={handleSubmit}
                >
                  <Text style={styles.submitButtonText}>Submit Answer</Text>
                  <MaterialCommunityIcons name="send" size={20} color="#000000" />
                </TouchableOpacity>
              </View>
            )}
            
            {/* Feedback Section - Show when answer is submitted */}
            {currentQuestion && submittedQuestions.has(currentQuestion.id) && currentScore !== null && (
              <View style={[styles.feedbackArea, { borderTopColor: colors.lightGray }]}>
                <View style={styles.feedbackHeader}>
                  <View style={[styles.scoreContainer, { backgroundColor: 'rgba(46, 224, 179, 0.12)' }]}>
                    <MaterialCommunityIcons name="check-circle" size={16} color={colors.primary} />
                    <Text style={[styles.scoreText, { color: colors.primary }]}>
                      Score: {currentScore}/10
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.submitButton, { backgroundColor: colors.primary }]}
                  onPress={() => setShowAnswerModal(false)}
                >
                  <Text style={styles.submitButtonText}>Submit</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: responsiveSpacing(20, 25, 30),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: responsiveSpacing(12, 16, 20),
    borderBottomWidth: 1,
  },
  leftHeader: {
    flex: 1,
    alignItems: 'flex-start',
  },
  rightHeader: {
    flex: 1,
    alignItems: 'flex-end',
  },
  testInfo: {
    flex: 1.5,
    alignItems: 'center',
  },
  exitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: responsiveSpacing(6, 8, 10),
    paddingHorizontal: responsiveSpacing(10, 12, 16),
    borderRadius: responsiveSpacing(6, 8, 10),
    borderWidth: 1,
  },
  exitText: {
    fontSize: responsiveFontSize(12, 14, 16),
    fontWeight: '600',
    marginLeft: responsiveSpacing(3, 4, 6),
  },
  headerExitButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerExitText: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 4,
  },
  headerTestType: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerDifficulty: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  headerTimeLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    opacity: 0.6,
  },
  rightHeaderBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  headerStatusText: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerDivider: {
    fontSize: 14,
    opacity: 0.4,
  },
  headerTotalTime: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'right',
  },
  headerQuestionCount: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
    opacity: 0.9,
  },
  questionSection: {
    flex: 1,
    padding: responsiveSpacing(12, 16, 20),
    backgroundColor: '#F8FAFC', 
    margin: 16,
    marginTop: 24,
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: '#00000010',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  questionTimerContainer: {
    marginBottom: responsiveSpacing(20, 24, 28),
    backgroundColor: '#00000005',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#00000010',
  },
  timerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  timerLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timerLabel: {
    fontSize: responsiveFontSize(11, 12, 13),
    fontWeight: '600',
    marginLeft: 6,
    opacity: 0.7,
  },
  timerValue: {
    fontSize: responsiveFontSize(13, 15, 17),
    fontWeight: '800',
  },
  timerProgressBarContainer: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  timerProgressBar: {
    height: '100%',
    borderRadius: 3,
  },
  questionLabel: {
    fontSize: responsiveFontSize(10, 11, 12),
    fontWeight: '800',
    letterSpacing: 1.5,
    opacity: 0.6,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveSpacing(12, 16, 20),
  },
  questionNumber: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
  },
  navigation: {
    flexDirection: 'row',
    gap: responsiveSpacing(8, 12, 16),
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: responsiveSpacing(6, 8, 10),
    paddingHorizontal: responsiveSpacing(12, 16, 20),
    borderRadius: responsiveSpacing(6, 8, 10),
  },
  disabledButton: {
    opacity: 0.5,
  },
  navText: {
    fontSize: responsiveFontSize(12, 14, 16),
    fontWeight: '600',
    marginHorizontal: responsiveSpacing(3, 4, 6),
  },
  questionTime: {
    marginBottom: responsiveSpacing(12, 16, 20),
  },
  questionTimeText: {
    fontSize: responsiveFontSize(10, 12, 14),
  },
  questionText: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '500',
    marginBottom: responsiveSpacing(16, 20, 24),
    lineHeight: responsiveFontSize(20, 24, 28),
  },
  answerContainer: {
    position: 'relative',
  },
  answerInput: {
    borderWidth: 1,
    borderRadius: responsiveSpacing(10, 12, 14),
    padding: responsiveSpacing(12, 16, 20),
    fontSize: responsiveFontSize(14, 16, 18),
    textAlignVertical: 'top',
    minHeight: responsiveSpacing(150, 200, 250),
    paddingRight: responsiveSpacing(45, 50, 60), // Space for mic button
  },
  micButton: {
    position: 'absolute',
    bottom: responsiveSpacing(10, 12, 16),
    right: responsiveSpacing(10, 12, 16),
    width: responsiveSpacing(32, 36, 40),
    height: responsiveSpacing(32, 36, 40),
    borderRadius: responsiveSpacing(16, 18, 20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: responsiveSpacing(12, 16, 20),
    borderRadius: responsiveSpacing(10, 12, 14),
    marginTop: 0, // Removed top margin to close gap
    marginBottom: 0,
  },
  submitButtonText: {
    color: '#000000',
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '800',
    marginRight: responsiveSpacing(6, 8, 10),
  },
  feedbackArea: {
    paddingVertical: responsiveSpacing(12, 16, 20),
    marginTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#00000010',
  },
  finalResultsSection: {
    padding: 20,
    backgroundColor: '#F8FAFC',
    margin: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#00000010',
  },
  feedbackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveSpacing(12, 16, 20),
  },
  feedbackTitle: {
    fontSize: responsiveFontSize(16, 18, 20),
    fontWeight: 'bold',
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: responsiveSpacing(10, 12, 16),
    paddingVertical: responsiveSpacing(5, 6, 8),
    borderRadius: responsiveSpacing(14, 16, 18),
  },
  scoreText: {
    fontSize: responsiveFontSize(12, 14, 16),
    fontWeight: '600',
    marginLeft: responsiveSpacing(3, 4, 6),
  },
  feedbackContent: {
    gap: responsiveSpacing(16, 20, 24),
  },
  feedbackSection: {
    gap: responsiveSpacing(6, 8, 10),
  },
  feedbackSectionTitle: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
  },
  feedbackDescription: {
    fontSize: responsiveFontSize(12, 14, 16),
    lineHeight: responsiveFontSize(18, 20, 22),
  },
  aiFeedbackPlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: responsiveSpacing(12, 16, 20),
    borderRadius: responsiveSpacing(6, 8, 10),
    borderWidth: 1,
    backgroundColor: 'rgba(46, 224, 179, 0.05)',
  },
  aiFeedbackText: {
    fontSize: responsiveFontSize(12, 14, 16),
    marginLeft: responsiveSpacing(10, 12, 16),
    flex: 1,
  },
  questionAnalysisPlaceholder: {
    gap: responsiveSpacing(3, 4, 6),
  },
  placeholderText: {
    fontSize: responsiveFontSize(12, 14, 16),
    lineHeight: responsiveFontSize(18, 20, 22),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    borderRadius: responsiveSpacing(12, 16, 20),
    padding: responsiveSpacing(20, 24, 28),
    width: '90%',
    maxWidth: responsiveSpacing(280, 320, 400),
  },
  modalTitle: {
    fontSize: responsiveFontSize(16, 18, 20),
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: responsiveSpacing(12, 16, 20),
  },
  modalMessage: {
    fontSize: responsiveFontSize(12, 14, 16),
    textAlign: 'center',
    marginBottom: responsiveSpacing(20, 24, 28),
    lineHeight: responsiveFontSize(18, 20, 22),
  },
  modalButtons: {
    flexDirection: 'row',
    gap: responsiveSpacing(10, 12, 16),
  },
  modalButton: {
    flex: 1,
    paddingVertical: responsiveSpacing(10, 12, 16),
    borderRadius: responsiveSpacing(6, 8, 10),
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
    backgroundColor: 'transparent', // Add transparent background
  },
  cancelButtonText: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
  },
  exitConfirmButton: {},
  exitConfirmButtonText: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
  },
  loadingModalContent: {
    borderRadius: responsiveSpacing(12, 16, 20),
    padding: responsiveSpacing(20, 24, 28),
    width: '90%',
    maxWidth: responsiveSpacing(320, 360, 440),
  },
  loadingIconContainer: {
    alignItems: 'center',
    marginBottom: responsiveSpacing(16, 20, 24),
  },
  coolLoadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: responsiveSpacing(30, 40, 50),
  },
  loadingCirclesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: responsiveSpacing(30, 40, 50),
  },
  loadingCircle: {
    width: responsiveSpacing(12, 14, 16),
    height: responsiveSpacing(12, 14, 16),
    borderRadius: responsiveSpacing(6, 7, 8),
    marginHorizontal: responsiveSpacing(4, 5, 6),
    opacity: 0.8,
  },
  pulsingRing: {
    width: responsiveSpacing(60, 70, 80),
    height: responsiveSpacing(60, 70, 80),
    borderRadius: responsiveSpacing(30, 35, 40),
    borderWidth: responsiveSpacing(3, 4, 5),
    borderColor: '#2EE0B3',
    marginBottom: responsiveSpacing(30, 40, 50),
  },
  floatingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingDot: {
    width: responsiveSpacing(8, 10, 12),
    height: responsiveSpacing(8, 10, 12),
    borderRadius: responsiveSpacing(4, 5, 6),
    marginHorizontal: responsiveSpacing(3, 4, 5),
    opacity: 0.6,
  },
  loadingTitle: {
    fontSize: responsiveFontSize(16, 18, 20),
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: responsiveSpacing(20, 24, 28),
  },
  instructionsContainer: {
    gap: responsiveSpacing(14, 16, 18),
  },
  instructionTitle: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
    marginBottom: responsiveSpacing(6, 8, 10),
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: responsiveSpacing(6, 8, 10),
  },
  instructionText: {
    fontSize: responsiveFontSize(12, 14, 16),
    flex: 1,
    lineHeight: responsiveFontSize(18, 20, 22),
  },
  completionContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    width: '100%',
  },
  celebrationIcon: {
    marginBottom: 20,
    transform: [{ scale: 1.1 }],
  },
  completionTitle: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  completionSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 40,
    opacity: 0.8,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  voiceBox: {
    width: '100%',
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 40,
    alignItems: 'center',
  },
  voiceBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  voiceBoxTitle: {
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  voiceBoxValue: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
  },
  voiceBoxDesc: {
    fontSize: 12,
    opacity: 0.6,
  },
  exitToDashboardButton: {
    width: '100%',
    paddingVertical: 18,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  exitToDashboardButtonText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#000000',
  },
  answerModalContent: {
    borderRadius: responsiveSpacing(12, 16, 20),
    padding: responsiveSpacing(20, 24, 28),
    width: '90%',
    maxWidth: responsiveSpacing(320, 360, 440),
  },
  answerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveSpacing(20, 24, 28),
  },
  answerModalTitle: {
    fontSize: responsiveFontSize(16, 18, 20),
    fontWeight: 'bold',
  },
  answerTabs: {
    flexDirection: 'row',
    marginBottom: responsiveSpacing(20, 24, 28),
    borderRadius: responsiveSpacing(6, 8, 10),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  answerTab: {
    flex: 1,
    paddingVertical: responsiveSpacing(10, 12, 16),
    alignItems: 'center',
    borderRadius: responsiveSpacing(4, 6, 8),
  },
  answerTabText: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
  },
  uploadContent: {
    minHeight: responsiveSpacing(180, 200, 250),
  },
  uploadPrompt: {
    alignItems: 'center',
    paddingVertical: responsiveSpacing(24, 32, 40),
  },
  uploadPromptText: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '500',
    marginTop: responsiveSpacing(14, 16, 20),
    marginBottom: responsiveSpacing(6, 8, 10),
  },
  uploadSubtext: {
    fontSize: responsiveFontSize(12, 14, 16),
    marginBottom: responsiveSpacing(20, 24, 28),
    textAlign: 'center',
  },
  uploadProgress: {
    alignItems: 'center',
    paddingVertical: responsiveSpacing(24, 32, 40),
  },
  progressBar: {
    width: '100%',
    height: responsiveSpacing(3, 4, 5),
    backgroundColor: '#E5E7EB',
    borderRadius: responsiveSpacing(1, 2, 3),
    marginTop: responsiveSpacing(14, 16, 20),
    marginBottom: responsiveSpacing(6, 8, 10),
  },
  progressFill: {
    height: '100%',
    borderRadius: responsiveSpacing(1, 2, 3),
  },
  progressText: {
    fontSize: responsiveFontSize(12, 14, 16),
    fontWeight: '500',
  },
  selectFileButton: {
    paddingVertical: responsiveSpacing(10, 12, 16),
    paddingHorizontal: responsiveSpacing(20, 24, 28),
    borderRadius: responsiveSpacing(6, 8, 10),
  },
  selectFileButtonText: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
  },
  uploadSuccess: {
    alignItems: 'center',
    paddingVertical: responsiveSpacing(24, 32, 40),
  },
  uploadFileName: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
    marginTop: responsiveSpacing(14, 16, 20),
    marginBottom: responsiveSpacing(6, 8, 10),
  },
  uploadSuccessText: {
    fontSize: responsiveFontSize(12, 14, 16),
    marginBottom: responsiveSpacing(20, 24, 28),
  },
  doneButton: {
    paddingVertical: responsiveSpacing(10, 12, 16),
    paddingHorizontal: responsiveSpacing(20, 24, 28),
    borderRadius: responsiveSpacing(6, 8, 10),
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
  },
  recordContent: {
    minHeight: responsiveSpacing(180, 200, 250),
  },
  recordPrompt: {
    alignItems: 'center',
    paddingVertical: responsiveSpacing(24, 32, 40),
  },
  recordPromptText: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '500',
    marginTop: responsiveSpacing(14, 16, 20),
    marginBottom: responsiveSpacing(20, 24, 28),
  },
  startRecordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: responsiveSpacing(10, 12, 16),
    paddingHorizontal: responsiveSpacing(20, 24, 28),
    borderRadius: responsiveSpacing(6, 8, 10),
    gap: responsiveSpacing(6, 8, 10),
  },
  recordButtonText: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '600',
  },
  recordingInterface: {
    alignItems: 'center',
    paddingVertical: responsiveSpacing(24, 32, 40),
  },
  recordingStatus: {
    alignItems: 'center',
    marginBottom: responsiveSpacing(28, 32, 40),
  },
  recordingText: {
    fontSize: responsiveFontSize(14, 16, 18),
    fontWeight: '500',
    marginTop: responsiveSpacing(10, 12, 16),
  },
  recordingTimer: {
    fontSize: responsiveFontSize(20, 24, 28),
    fontWeight: 'bold',
    marginTop: responsiveSpacing(6, 8, 10),
  },
  recordingLimit: {
    fontSize: responsiveFontSize(10, 12, 14),
    marginTop: responsiveSpacing(3, 4, 6),
  },
  recordingControls: {
    flexDirection: 'row',
    gap: responsiveSpacing(14, 16, 20),
  },
  recordingControlButton: {
    width: responsiveSpacing(44, 48, 52),
    height: responsiveSpacing(44, 48, 52),
    borderRadius: responsiveSpacing(22, 24, 26),
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordingControlButtonLong: {
    paddingHorizontal: 20,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  submitSection: {
    marginTop: responsiveSpacing(16, 20, 24),
    paddingTop: responsiveSpacing(16, 20, 24),
    borderTopWidth: 1,
    borderTopColor: '#00000010',
  },
});
