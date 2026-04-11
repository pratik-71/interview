import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Dimensions,
  SafeAreaView,
  StatusBar,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
const isSmallScreen = width < 375;

// Platform detection
const isWeb = Platform.OS === 'web';

type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

interface TestConfigModalProps {
  visible: boolean;
  onClose: () => void;
  onStartTest: (config: {
    difficulty: Difficulty;
    totalQuestions: number;
    timeBased: boolean;
  }) => void;
  mode?: 'practice' | 'test';
}

const difficulties: { value: Difficulty; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
  { value: 'easy', label: 'Easy', icon: 'emoticon-happy-outline' },
  { value: 'medium', label: 'Medium', icon: 'emoticon-neutral-outline' },
  { value: 'hard', label: 'Hard', icon: 'emoticon-sad-outline' },
  { value: 'expert', label: 'Expert', icon: 'emoticon-devil-outline' },
];

export default function TestConfigModal({ visible, onClose, onStartTest, mode }: TestConfigModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [selectedDifficulty, setSelectedDifficulty] = React.useState<Difficulty>('medium');
  const [totalQuestions, setTotalQuestions] = React.useState(10);
  const [timeBased, setTimeBased] = React.useState(false);

  const handleStartTest = () => {
    onStartTest({
      difficulty: selectedDifficulty,
      totalQuestions: mode === 'practice' ? 50 : totalQuestions, // default for practice
      timeBased: mode === 'practice' ? false : timeBased,
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="overFullScreen" transparent>
      <View style={[styles.overlay, { backgroundColor: 'rgba(0, 0, 0, 0.7)' }]}>
        <StatusBar barStyle="dark-content" translucent />
        
        <View style={[
          styles.modalContainer, 
          { 
            backgroundColor: colors.background,
            borderColor: colors.primary,
            borderWidth: 2,
            borderBottomWidth: 0,
            paddingBottom: 24 + insets.bottom,
          }
        ]}>
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.text }]}>Configuration</Text>
              <Text style={[styles.subtitle, { color: colors.gray }]}>Setup your session parameters</Text>
            </View>
            <TouchableOpacity 
              style={[styles.closeButton, { backgroundColor: colors.lightGray }]} 
              onPress={onClose}
            >
              <MaterialCommunityIcons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Complexity Level</Text>
            <View style={styles.difficultyGrid}>
              {difficulties.map((diff) => {
                const isSelected = selectedDifficulty === diff.value;
                return (
                  <TouchableOpacity
                    key={diff.value}
                    style={[
                      styles.difficultyCard,
                      {
                        backgroundColor: isSelected ? 'rgba(23, 208, 140, 0.1)' : colors.lightGray,
                        borderColor: isSelected ? colors.primary : 'transparent',
                        borderWidth: 2,
                      },
                    ]}
                    onPress={() => setSelectedDifficulty(diff.value)}
                    activeOpacity={0.8}
                  >
                    <MaterialCommunityIcons
                      name={diff.icon}
                      size={24}
                      color={isSelected ? colors.primary : colors.gray}
                    />
                    <Text
                      style={[
                        styles.difficultyLabel,
                        { color: isSelected ? colors.primary : colors.text },
                        isSelected && { fontWeight: '800' }
                      ]}
                    >
                      {diff.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {mode !== 'practice' && (
              <View style={styles.row}>
                <View style={styles.counterSection}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Questions</Text>
                  <View style={styles.questionCounter}>
                    <TouchableOpacity
                      style={[styles.counterButton, { backgroundColor: colors.lightGray }]}
                      onPress={() => setTotalQuestions(Math.max(5, totalQuestions - 5))}
                    >
                      <MaterialCommunityIcons name="minus" size={18} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={[styles.questionCount, { color: colors.text }]}>{totalQuestions}</Text>
                    <TouchableOpacity
                      style={[styles.counterButton, { backgroundColor: colors.lightGray }]}
                      onPress={() => setTotalQuestions(Math.min(25, totalQuestions + 5))}
                    >
                      <MaterialCommunityIcons name="plus" size={18} color={colors.text} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.toggleSection}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Time Limit</Text>
                  <TouchableOpacity
                    style={[
                      styles.toggle,
                      { backgroundColor: timeBased ? colors.primary : colors.lightGray },
                    ]}
                    onPress={() => setTimeBased(!timeBased)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.toggleKnob,
                        { left: timeBased ? 28 : 4 }
                      ]}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={[styles.infoBox, { borderColor: colors.primary, borderWidth: 1 }]}>
               <MaterialCommunityIcons name="information-outline" size={18} color={colors.primary} />
               <Text style={[styles.infoText, { color: colors.text }]}>
                 Questions are generated dynamically based on your chosen difficulty and roles.
               </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.startButton, { backgroundColor: colors.primary }]}
            onPress={handleStartTest}
            activeOpacity={0.8}
          >
            <Text style={styles.startButtonText}>Begin Assessment</Text>
            <MaterialCommunityIcons name="rocket-launch" size={20} color="#000000" />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContainer: {
    width,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 28,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  difficultyGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  difficultyCard: {
    flex: 1,
    height: 90,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  difficultyLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  counterSection: {
    flex: 1,
  },
  toggleSection: {
    alignItems: 'flex-end',
  },
  questionCounter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionCount: {
    fontSize: 18,
    fontWeight: '800',
    marginHorizontal: 16,
  },
  toggle: {
    width: 56,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
  },
  infoBox: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(23, 208, 140, 0.05)',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 12,
    marginLeft: 10,
    flex: 1,
    lineHeight: 18,
    opacity: 0.8,
  },
  startButton: {
    height: 64,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#000000',
    marginRight: 10,
  },
});
