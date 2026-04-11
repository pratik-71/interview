import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Dimensions,
  ActivityIndicator,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { generatePracticeQuestions } from '../services/openRouter';

const { width } = Dimensions.get('window');

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Question {
  id: number;
  question: string;
  answer: string;
}

interface PracticeQuestionsScreenProps {
  testConfig: {
    difficulty: string;
    selectedRole?: string;
    selectedTechnologies: string[];
  };
  onBack: () => void;
}

const AccordionItem = ({ index, question, answer, colors }: { index: number; question: string; answer: string, colors: any }) => {
  const [expanded, setExpanded] = useState(false);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <View style={[styles.accordionContainer, { backgroundColor: colors.lightGray, borderColor: expanded ? colors.primary : 'transparent' }]}>
      <TouchableOpacity 
        style={styles.accordionHeader} 
        onPress={toggleExpand}
        activeOpacity={0.7}
      >
        <Text style={[styles.questionText, { color: colors.text }]}>
          <Text style={{ color: colors.primary, fontWeight: '900' }}>Q{index + 1}. </Text>
          {question}
        </Text>
        <MaterialCommunityIcons 
          name={expanded ? "chevron-up" : "chevron-down"} 
          size={24} 
          color={expanded ? colors.primary : colors.gray} 
        />
      </TouchableOpacity>
      
      {expanded && (
        <View style={styles.accordionContent}>
          <View style={[styles.divider, { backgroundColor: colors.primary, opacity: 0.2 }]} />
          <View style={styles.answerHeader}>
            <MaterialCommunityIcons name="check-decagram" size={16} color={colors.primary} />
            <Text style={[styles.answerTitle, { color: colors.primary }]}>Easy Explanation</Text>
          </View>
          <Text style={[styles.answerText, { color: colors.text }]}>{answer}</Text>
        </View>
      )}
    </View>
  );
};

export default function PracticeQuestionsScreen({ testConfig, onBack }: PracticeQuestionsScreenProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await generatePracticeQuestions(testConfig);
      setQuestions(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to generate questions');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>AI is preparing practice questions...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" />
      
      <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: colors.lightGray }]}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Practice Mode</Text>
          <Text style={[styles.headerSubtitle, { color: colors.gray }]}>Study & Learn</Text>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={loadQuestions}>
          <MaterialCommunityIcons name="refresh" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.infoCard, { backgroundColor: 'rgba(23, 208, 140, 0.05)', borderColor: colors.primary }]}>
          <MaterialCommunityIcons name="lightbulb-outline" size={20} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.text }]}>
            Review these questions to prepare for your actual test. Tap to see sample answers.
          </Text>
        </View>

        {error ? (
          <View style={styles.errorContainer}>
            <Text style={[styles.errorText, { color: 'red' }]}>{error}</Text>
            <TouchableOpacity style={[styles.retryButton, { backgroundColor: colors.primary }]} onPress={loadQuestions}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          questions.map((q, index) => (
            <AccordionItem 
              key={q.id} 
              index={index}
              question={q.question} 
              answer={q.answer} 
              colors={colors}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    opacity: 0.8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    marginLeft: 10,
    lineHeight: 18,
  },
  accordionContainer: {
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  questionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    marginRight: 10,
    lineHeight: 22,
  },
  accordionContent: {
    padding: 16,
    paddingTop: 0,
  },
  divider: {
    height: 1,
    marginBottom: 12,
  },
  answerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  answerTitle: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginLeft: 6,
    opacity: 0.8,
  },
  answerText: {
    fontSize: 15,
    lineHeight: 22,
    opacity: 0.9,
  },
  errorContainer: {
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#000',
    fontWeight: '800',
  },
});
