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
  ActivityIndicator,
  AppState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { generateTestQuestions, evaluateAnswer } from '../services/openRouter';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';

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
    feedback: string;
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
  const [finalTestResults, setFinalTestResults] = useState<any>(null); // store for results modal
  const [showExitModal, setShowExitModal] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [showLoadingModal, setShowLoadingModal] = useState(true); // default true for api fetch
  const [submittedQuestions, setSubmittedQuestions] = useState<Set<number>>(new Set());
  const [currentScore, setCurrentScore] = useState<number | null>(null);
  const [showAnswerModal, setShowAnswerModal] = useState(false);
  const [answerMode, setAnswerMode] = useState<'text' | 'upload' | 'record'>('record');
  const [questionScores, setQuestionScores] = useState<Record<number, { score: number, voiceScore: number, isAudio: boolean, feedback: string }>>({});
  const [permissionStatus, setPermissionStatus] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [maxRecordingTime] = useState(60); // 1 minute max
  const [timeRemaining, setTimeRemaining] = useState(testConfig?.totalQuestions ? testConfig.totalQuestions * 60 : 600);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const [audioFiles, setAudioFiles] = useState<Record<number, { uri: string, mimeType: string }>>({});
  const uploadedFileRef = useRef(uploadedFile);
  const answersRef = useRef(answers);

  const questionsRef = useRef(questions);
  const questionScoresRef = useRef(questionScores);
  const isSubmittedRef = useRef(isSubmitted);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => { questionsRef.current = questions; }, [questions]);
  useEffect(() => { questionScoresRef.current = questionScores; }, [questionScores]);
  useEffect(() => { isSubmittedRef.current = isSubmitted; }, [isSubmitted]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        if (!isSubmittedRef.current && questionsRef.current.length > 0) {
          setIsSubmitted(true);
          isSubmittedRef.current = true;
          const finalResults = generateFinalResults(answersRef.current, questionsRef.current, questionScoresRef.current);
          onComplete(finalResults);
        }
      }
    });
    return () => {
      subscription.remove();
    };
  }, [onComplete]);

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
  const headerHeight = responsiveSpacing(48, 56, 64) + insets.top;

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
          const finalResults = generateFinalResults(answersRef.current, questionsRef.current, questionScoresRef.current);
          onComplete(finalResults);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [testConfig?.timeBased]);

  useEffect(() => {
    let recordingTimer: NodeJS.Timeout;
    if (isRecording && !isPaused) {
      recordingTimer = setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= maxRecordingTime) {
            handleStopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => {
      if (recordingTimer) clearInterval(recordingTimer);
    };
  }, [isRecording, isPaused, maxRecordingTime]);

  const generateFinalResults = (
    finalAnswers: Record<number, string>,
    currentQuestions: Question[],
    currentScores: Record<number, { score: number, voiceScore: number, isAudio: boolean, feedback: string }>
  ): TestResults => {
    const answeredCount = Object.keys(finalAnswers).length;
    let totalScore = 0;
    let voiceScoreTotal = 0;
    
    // Fallbacks just in case
    const safeQuestions = currentQuestions || questions;
    const safeScores = currentScores || questionScores;
    const answeredQuestionsCount = safeQuestions.length > 0 ? safeQuestions.length : (testConfig?.totalQuestions || 0);

    const questionDetails = safeQuestions.map(q => {
      const qScore = safeScores[q.id] || { score: 0, voiceScore: 0, isAudio: false, feedback: '' };
      totalScore += qScore.score;
      voiceScoreTotal += qScore.voiceScore;
      
      return {
        id: q.id,
        question: q.question,
        answer: finalAnswers[q.id] || '',
        score: Number(qScore.score) || 0,
        voiceScore: Number(qScore.voiceScore) || 0,
        isAudio: qScore.isAudio || false,
        feedback: qScore.feedback || ''
      };
    });

    return {
      testType: testConfig.testType,
      difficulty: testConfig.difficulty,
      totalQuestions: Number(answeredQuestionsCount) || 0,
      questionsAnswered: Number(answeredCount) || 0,
      totalMarks: Number(totalScore) || 0,
      voiceMarks: Number(voiceScoreTotal) || 0,
      maxPossibleMarks: (Number(answeredQuestionsCount) || 0) * 10,
      timeSpent: ((Number(testConfig.totalQuestions) || 0) * 60) - (Number(timeRemaining) || 0),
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
      const maxFileSize = 1 * 1024 * 1024; // 1MB in bytes
      
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return; // User cancelled
      }

      const file = result.assets[0];
      
      if (file.size && file.size > maxFileSize) {
        Alert.alert(
          "File Too Large", 
          "Audio file must be less than 1 minute (approximately 1MB)."
        );
        return;
      }
      
      setIsUploading(true);
      setUploadProgress(0);
      
      console.log('File selected:', file.name, 'Size:', file.size, 'Type:', file.mimeType);
      
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return prev + 10;
        });
      }, 200);
      
      setTimeout(() => {
        clearInterval(progressInterval);
        setUploadedFile(file.name);
        setUploadProgress(100);
        setIsUploading(false);
        
        if (currentQuestion) {
          setAnswers(prev => ({
            ...prev,
            [currentQuestion.id]: `Audio recording uploaded: ${file.name}`
          }));
          setAudioFiles(prev => ({
            ...prev,
            [currentQuestion.id]: { uri: file.uri, mimeType: file.mimeType || 'audio/mp3' }
          }));
        }
        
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
      const candidateAnswer = answers[currentQuestion?.id || 0] || '';
      if (candidateAnswer.trim().length > 0 && !submittedQuestions.has(currentQuestion?.id || 0)) {
        handleSubmit();
      } else {
        handleFinish();
      }
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
      setQuestionTimeRemaining(60);
    }
  };

  const handleFinish = () => {
    const finalResults = generateFinalResults(answersRef.current, questionsRef.current, questionScoresRef.current);
    setFinalTestResults(finalResults);
    setIsSubmitted(true);
  };

  const handleSubmit = async (overrideAnswer?: any) => {
    if (!currentQuestion) return;
    
    // Safety check: ignore event objects from onPress
    const safeOverride = typeof overrideAnswer === 'string' ? overrideAnswer : undefined;
    
    const candidateAnswer = safeOverride || answers[currentQuestion.id] || '';
    
    // If empty answer, we don't evaluate but we don't just return if it's the last question
    // Actually, handleSubmit is for evaluating. We handle "finish without answer" in handleNext/Finish.
    if (!candidateAnswer || (typeof candidateAnswer === 'string' && !candidateAnswer.trim())) {
       if (isLastQuestion) {
          handleFinish();
       } else {
          Alert.alert("Empty Answer", "Please provide an answer before moving to evaluation.");
       }
       return;
    }

    setIsEvaluating(true);
    // Close audio modal immediately so user sees evaluating state
    setShowAnswerModal(false);
    
    try {
      const isAudioAnswer = candidateAnswer.includes('Audio recording') || false;
      let base64Audio = undefined;
      let mimeType = undefined;

      if (isAudioAnswer && audioFiles[currentQuestion.id]) {
        try {
           const fileData = audioFiles[currentQuestion.id];
           const base64String = await FileSystem.readAsStringAsync(fileData.uri, {
             encoding: 'base64' as any,
           });
           base64Audio = `data:${fileData.mimeType};base64,${base64String}`;
           mimeType = fileData.mimeType;
        } catch(e) {
           console.error("Failed to read audio file:", e);
        }
      }

      const evaluation = await evaluateAnswer(currentQuestion.question, candidateAnswer, isAudioAnswer, base64Audio, mimeType);
      
      const aiScore = Number(evaluation?.score) || 0;
      const aiFeedback = evaluation?.feedback || "No feedback provided.";
      const mockVoiceScore = isAudioAnswer ? aiScore : 0;
      
      setCurrentScore(aiScore);
      
      // Update scores ref immediately so generateFinalResults sees fresh data
      const updatedScores = {
        ...questionScoresRef.current,
        [currentQuestion.id]: {
          score: aiScore,
          voiceScore: mockVoiceScore,
          isAudio: isAudioAnswer,
          feedback: aiFeedback
        }
      };

      setQuestionScores(updatedScores);
      questionScoresRef.current = updatedScores;
      
      // Also ensure answer is stored in state
      const updatedAnswers = { ...answersRef.current, [currentQuestion.id]: candidateAnswer };
      setAnswers(updatedAnswers);
      answersRef.current = updatedAnswers;

      // Mark current question as submitted
      setSubmittedQuestions(prev => new Set(prev).add(currentQuestion.id));
      
      // If this is the last question, show results (do NOT call onComplete yet — wait for user to exit)
      if (isLastQuestion) {
        const finalResults = generateFinalResults(
          updatedAnswers,
          questionsRef.current,
          updatedScores
        );
        setFinalTestResults(finalResults);
        setIsSubmitted(true);
        // onComplete is called when user presses "Exit to Dashboard"
      }
    } catch (e) {
       Alert.alert("Evaluation Error", "Something went wrong while checking your answer. Please try again.");
    } finally {
       setIsEvaluating(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const calculateFinalStats = () => {
    // Prefer finalTestResults if available (avoids NaN from stale questionScores)
    if (finalTestResults) {
      const totalScore = finalTestResults.totalMarks || 0;
      const voiceScore = finalTestResults.voiceMarks || 0;
      const maxScore = finalTestResults.maxPossibleMarks || 1;
      const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
      return { totalScore, voiceScore, maxScore, percentage };
    }
    let totalScore = 0;
    let voiceScore = 0;
    Object.values(questionScores).forEach(q => {
      totalScore += q.score;
      voiceScore += q.voiceScore;
    });
    const maxScore = (totalQuestionsToDisplay || 1) * 10;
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
            <View style={[styles.modernLoadingContent, { backgroundColor: colors.background }]}>
               <View style={styles.animationWrapper}>
                  <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulseScale }], borderColor: colors.primary }]} />
                  <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulseScale2 }], borderColor: colors.primary, opacity: 0.3 }]} />
                  <View style={[styles.centralIcon, { backgroundColor: colors.primary }]}>
                     <MaterialCommunityIcons name="brain" size={40} color="#000000" />
                  </View>
               </View>
               
               <Text style={[styles.modernLoadingTitle, { color: colors.text }]}>
                 Architecting Questions...
               </Text>
               <View style={styles.dotsWrapper}>
                  <Animated.View style={[styles.loadingDot, { backgroundColor: colors.primary, opacity: dotAnim1 }]} />
                  <Animated.View style={[styles.loadingDot, { backgroundColor: colors.primary, opacity: dotAnim2 }]} />
                  <Animated.View style={[styles.loadingDot, { backgroundColor: colors.primary, opacity: dotAnim3 }]} />
               </View>

               <View style={[styles.proTipsBox, { backgroundColor: colors.lightGray }]}>
                  <View style={styles.proTipHeader}>
                    <MaterialCommunityIcons name="lightbulb-on" size={16} color={colors.primary} />
                    <Text style={[styles.proTipTitle, { color: colors.primary }]}>EXAM MODE</Text>
                  </View>
                  <Text style={[styles.proTipText, { color: colors.text }]}>
                    Stay focused. Changing apps might flag your session as suspicious.
                  </Text>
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
          {isLastQuestion && !submittedQuestions.has(currentQuestion?.id || 0) && (
            <TouchableOpacity 
              onPress={handleFinish}
              style={{ marginRight: 12, backgroundColor: 'rgba(23, 208, 140, 0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: colors.primary }}>Finish</Text>
            </TouchableOpacity>
          )}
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
            (isEvaluating || !currentQuestion || !answers[currentQuestion.id] || answers[currentQuestion.id].trim().length === 0 || submittedQuestions.has(currentQuestion.id)) && styles.disabledButton
          ]}
          onPress={() => handleSubmit()}
          disabled={isEvaluating || !currentQuestion || !answers[currentQuestion.id] || answers[currentQuestion.id].trim().length === 0 || submittedQuestions.has(currentQuestion.id)}
        >
          {isEvaluating ? (
             <ActivityIndicator color="#000000" size="small" />
          ) : (
            <>
              <Text style={styles.submitButtonText}>
                {isLastQuestion ? 'Submit Test' : 'Submit Question'}
              </Text>
              <MaterialCommunityIcons name="send" size={20} color="#000000" />
            </>
          )}
        </TouchableOpacity>

        {/* Feedback Area */}
        {currentQuestion && submittedQuestions.has(currentQuestion.id) && currentScore !== null && (() => {
          const rawFeedback = questionScores[currentQuestion.id]?.feedback || "Awaiting feedback...";
          const isAudioQ = questionScores[currentQuestion.id]?.isAudio;

          // Parse Confidence/Clarity/Fluency from feedback string
          const confidenceMatch = rawFeedback.match(/Confidence:\s*(\d+)\/10/i);
          const clarityMatch = rawFeedback.match(/Clarity:\s*(\d+)\/10/i);
          const fluencyMatch = rawFeedback.match(/Fluency:\s*(\d+)\/10/i);
          const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : null;
          const clarity = clarityMatch ? parseInt(clarityMatch[1]) : null;
          const fluency = fluencyMatch ? parseInt(fluencyMatch[1]) : null;

          // Strip metric lines from the main feedback body
          const mainFeedback = rawFeedback
            .replace(/Confidence:\s*\d+\/10[,.]?/gi, '')
            .replace(/Clarity:\s*\d+\/10[,.]?/gi, '')
            .replace(/Fluency:\s*\d+\/10[,.]?/gi, '')
            .replace(/\s{2,}/g, ' ')
            .trim();

          const metricColor = (val: number) => val >= 8 ? '#22C55E' : val >= 5 ? '#F59E0B' : '#EF4444';

          return (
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
                    <Text style={[styles.aiFeedbackText, { color: colors.gray }]}>{mainFeedback}</Text>
                  </View>
                </View>

                {isAudioQ && (confidence !== null || clarity !== null || fluency !== null) && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={[styles.feedbackSectionTitle, { color: colors.text, marginBottom: 10 }]}>Speech Metrics</Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      {confidence !== null && (
                        <View style={{ flex: 1, backgroundColor: `${metricColor(confidence)}18`, borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: `${metricColor(confidence)}40` }}>
                          <MaterialCommunityIcons name="shield-star" size={22} color={metricColor(confidence)} />
                          <Text style={{ fontSize: 20, fontWeight: '800', color: metricColor(confidence), marginTop: 4 }}>{confidence}</Text>
                          <Text style={{ fontSize: 11, color: colors.gray, fontWeight: '600', marginTop: 2 }}>Confidence</Text>
                        </View>
                      )}
                      {clarity !== null && (
                        <View style={{ flex: 1, backgroundColor: `${metricColor(clarity)}18`, borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: `${metricColor(clarity)}40` }}>
                          <MaterialCommunityIcons name="account-voice" size={22} color={metricColor(clarity)} />
                          <Text style={{ fontSize: 20, fontWeight: '800', color: metricColor(clarity), marginTop: 4 }}>{clarity}</Text>
                          <Text style={{ fontSize: 11, color: colors.gray, fontWeight: '600', marginTop: 2 }}>Clarity</Text>
                        </View>
                      )}
                      {fluency !== null && (
                        <View style={{ flex: 1, backgroundColor: `${metricColor(fluency)}18`, borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: `${metricColor(fluency)}40` }}>
                          <MaterialCommunityIcons name="waves" size={22} color={metricColor(fluency)} />
                          <Text style={{ fontSize: 20, fontWeight: '800', color: metricColor(fluency), marginTop: 4 }}>{fluency}</Text>
                          <Text style={{ fontSize: 11, color: colors.gray, fontWeight: '600', marginTop: 2 }}>Fluency</Text>
                        </View>
                      )}
                    </View>
                  </View>
                )}

                {!isLastQuestion && (
                  <View style={[styles.feedbackSection, { marginTop: 12 }]}>
                    <Text style={[styles.feedbackSectionTitle, { color: colors.text }]}>Next Steps</Text>
                    <Text style={[styles.feedbackDescription, { color: colors.gray }]}>
                      Click "Next" to continue with the next question.
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        })()}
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
              onPress={() => {
                // Now call onComplete to save results and navigate away
                if (finalTestResults) {
                  onComplete(finalTestResults);
                } else {
                  onExit();
                }
              }}
            >
              <Text style={styles.exitToDashboardButtonText}>Save &amp; Exit</Text>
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
            
            {/* Submit Test option */}
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.primary, marginBottom: 12, width: '100%', borderRadius: 12 }]}
              onPress={() => {
                setShowExitModal(false);
                const finalResults = generateFinalResults(answersRef.current, questionsRef.current, questionScoresRef.current);
                setFinalTestResults(finalResults);
                setIsSubmitted(true);
                // onComplete called when user exits the results modal
              }}
            >
              <Text style={[styles.exitConfirmButtonText, { textAlign: 'center' }]}>Submit &amp; View Results</Text>
            </TouchableOpacity>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, { borderColor: colors.lightGray }]}
                onPress={cancelExit}
              >
                <Text style={[styles.cancelButtonText, { color: colors.text }]}>Continue</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.exitConfirmButton, { backgroundColor: 'rgba(239,68,68,0.1)', borderWidth: 1, borderColor: '#EF4444' }]}
                onPress={confirmExit}
              >
                <Text style={[styles.exitConfirmButtonText, { color: '#EF4444' }]}>Exit</Text>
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

                    {/* Stop & Submit — builds answer text inline to avoid stale state */}
                    <TouchableOpacity
                      style={[
                        {
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 10,
                          marginTop: 20,
                          marginHorizontal: 4,
                          paddingVertical: 16,
                          borderRadius: 18,
                          backgroundColor: colors.primary,
                          shadowColor: colors.primary,
                          shadowOffset: { width: 0, height: 6 },
                          shadowOpacity: 0.4,
                          shadowRadius: 12,
                          elevation: 8,
                        },
                        isEvaluating && { opacity: 0.5 }
                      ]}
                      onPress={() => {
                        // Build answer text right now (don't rely on setState being flushed)
                        const recordingAnswer = `Audio recording ready for evaluation (${formatTime(recordingTime)})`;
                        const finalRecordingTime = recordingTime;
                        
                        // Proper cleanup
                        if (isRecording) {
                          handleStopRecording();
                        }
                        
                        // Force local state update for this closure and for UI
                        if (currentQuestion) {
                          setAnswers(prev => ({ ...prev, [currentQuestion.id]: recordingAnswer }));
                          answersRef.current = { ...answersRef.current, [currentQuestion.id]: recordingAnswer };
                        }
                        
                        // Submit with the answer text directly (avoids stale state)
                        handleSubmit(recordingAnswer);
                      }}
                      disabled={isEvaluating}
                    >
                      {isEvaluating ? (
                        <>
                          <ActivityIndicator color="#000000" size="small" />
                          <Text style={[styles.submitButtonText, { color: '#000' }]}>Evaluating...</Text>
                        </>
                      ) : (
                        <>
                          <MaterialCommunityIcons name="stop-circle" size={22} color="#000000" />
                          <Text style={[styles.submitButtonText, { color: '#000', fontSize: 16 }]}>Stop &amp; Submit</Text>
                          <MaterialCommunityIcons name="send" size={18} color="#000000" />
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* Submit Button — shown after recording stopped or file uploaded */}
            {!isRecording && currentQuestion && !submittedQuestions.has(currentQuestion.id) && 
              answers[currentQuestion.id] && (
                answers[currentQuestion.id].includes('Audio recording') ||
                answers[currentQuestion.id].includes('recording ready') ||
                uploadedFile
              ) && (
              <View style={styles.submitSection}>
                <TouchableOpacity
                  style={[styles.submitButton, { backgroundColor: colors.primary }, isEvaluating && styles.disabledButton]}
                  onPress={() => handleSubmit()}
                  disabled={isEvaluating}
                >
                  {isEvaluating ? (
                     <ActivityIndicator color="#000000" size="small" />
                  ) : (
                    <>
                      <Text style={styles.submitButtonText}>Submit Answer</Text>
                      <MaterialCommunityIcons name="send" size={20} color="#000000" />
                    </>
                  )}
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
    paddingHorizontal: responsiveSpacing(12, 16, 20),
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
  modernLoadingContent: {
    padding: 32,
    borderRadius: 32,
    width: '85%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.2,
    shadowRadius: 30,
    elevation: 20,
  },
  animationWrapper: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  pulseRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
  },
  centralIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  modernLoadingTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 16,
  },
  dotsWrapper: {
    flexDirection: 'row',
    marginBottom: 32,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  proTipsBox: {
    width: '100%',
    padding: 20,
    borderRadius: 20,
  },
  proTipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  proTipTitle: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  proTipText: {
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.7,
    fontWeight: '500',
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
