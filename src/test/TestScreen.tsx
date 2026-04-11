import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../stores/themeStore';
import RoleSelection from '../common/RoleSelection';
import TechnologySelection from '../common/TechnologySelection';
import TestConfigModal from '../common/TestConfigModal';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');
const isSmallScreen = width < 375;
const isMediumScreen = width >= 375 && width < 768;

// Platform detection
const isWeb = Platform.OS === 'web';

// Responsive utilities
const responsiveSpacing = (small: number, medium: number, large: number) => {
  if (isSmallScreen) return small;
  if (isMediumScreen) return medium;
  return isWeb ? large + 8 : large;
};

type ScreenStep = 'role' | 'technology';
type TestType = 'technical' | 'aptitude' | 'soft_skills' | 'hr';

const testTypeLabel: Record<TestType, string> = {
  technical: 'Technical',
  aptitude: 'Aptitude',
  soft_skills: 'Soft Skills',
  hr: 'HR Round',
};

interface TestScreenProps {
  onNavigate: (tab: string, config?: any) => void;
  config?: {
    selectedRole?: string;
    mode?: 'practice' | 'test';
    testType?: TestType;
  } | null;
}

export default function TestScreen({ onNavigate, config }: TestScreenProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  
  const [currentStep, setCurrentStep] = useState<ScreenStep>(config?.selectedRole ? 'technology' : 'role');
  const [testType, setTestType] = useState<TestType>(config?.testType || 'technical');
  const [isTestTypeOpen, setIsTestTypeOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string | null>(config?.selectedRole || null);
  const [selectedTechnologies, setSelectedTechnologies] = useState<string[]>([]);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  useEffect(() => {
    if (config?.selectedRole) {
      setSelectedRole(config.selectedRole);
      setCurrentStep('technology');
    }
    if (config?.testType) {
      setTestType(config.testType);
    }
  }, [config]);

  const headerHeight = responsiveSpacing(48, 56, 64) + insets.top;

  const handleRoleSelect = (roleId: string) => {
    setSelectedRole(roleId);
    setCurrentStep('technology');
  };

  const handleTechnologyToggle = (techId: string) => {
    setSelectedTechnologies(prev => {
      if (prev.includes(techId)) {
        return prev.filter(id => id !== techId);
      } else {
        return [...prev, techId];
      }
    });
  };

  const handleSetSelectedTechnologies = (nextIds: string[]) => {
    setSelectedTechnologies(nextIds);
  };

  const handleProceed = () => {
    setIsConfigModalOpen(true);
  };

  const handleStartTest = (testOptions: {
    difficulty: 'easy' | 'medium' | 'hard' | 'expert';
    totalQuestions: number;
    timeBased: boolean;
  }) => {
    const fullConfig = {
      testType,
      selectedRole,
      selectedTechnologies,
      mode: config?.mode || 'test',
      ...testOptions
    };
    
    if (fullConfig.mode === 'practice') {
      onNavigate('practiceQuestions', fullConfig);
    } else {
      onNavigate('testTaking', fullConfig);
    }
  };

  const handleBack = () => {
    if (currentStep === 'technology') {
      if (testType === 'technical' && !config?.selectedRole) {
        setCurrentStep('role');
        setSelectedTechnologies([]);
        return;
      }
      onNavigate('home');
      return;
    }
    onNavigate('home');
  };

  const handleChangeTestType = (nextType: TestType) => {
    setTestType(nextType);
    setIsTestTypeOpen(false);
    setCurrentStep(nextType === 'technical' ? 'role' : 'technology');
    setSelectedRole(null);
    setSelectedTechnologies([]);
  };

  const titleText = config?.mode === 'practice' ? 'levelUP Practice' : 'levelUP Test';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" />

      {/* Modern Clean Header */}
      <View style={[
        styles.header, 
        { 
          height: headerHeight,
          paddingTop: insets.top,
          borderBottomWidth: 1,
          borderBottomColor: colors.lightGray,
        }
      ]}>
        <TouchableOpacity
          style={[styles.headerIconButton, { backgroundColor: colors.lightGray }]}
          onPress={handleBack}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.titleContainer}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {titleText}
          </Text>
       
        </View>

        <TouchableOpacity
          style={[styles.testTypeButton, { backgroundColor: colors.lightGray, borderColor: colors.primary, borderWidth: 1 }]}
          onPress={() => setIsTestTypeOpen(true)}
          activeOpacity={0.8}
        >
          <Text style={[styles.testTypeText, { color: colors.primary }]} numberOfLines={1}>
            {testTypeLabel[testType]}
          </Text>
          <MaterialCommunityIcons name="chevron-down" size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <Modal
        visible={isTestTypeOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsTestTypeOpen(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setIsTestTypeOpen(false)}>
          <View style={[styles.modalCard, { backgroundColor: colors.background, borderColor: colors.primary, borderWidth: 1.5 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Category</Text>
            </View>
            {(Object.keys(testTypeLabel) as TestType[]).map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  styles.modalItem, 
                  { borderTopColor: colors.lightGray, borderTopWidth: 1 },
                  t === testType && { backgroundColor: 'rgba(23, 208, 140, 0.08)' }
                ]}
                onPress={() => handleChangeTestType(t)}
                activeOpacity={0.8}
              >
                <Text style={[
                  styles.modalItemText, 
                  { color: t === testType ? colors.primary : colors.text }
                ]}>
                  {testTypeLabel[t]}
                </Text>
                {t === testType && (
                  <MaterialCommunityIcons name="check-circle" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>
      
      <View style={styles.content}>
        {currentStep === 'role' && testType === 'technical' && (
          <RoleSelection selectedRole={selectedRole} onRoleSelect={handleRoleSelect} />
        )}

        {(currentStep === 'technology' || testType !== 'technical') && (
          <TechnologySelection
            testType={testType}
            selectedRole={selectedRole ?? ''}
            selectedTechnologies={selectedTechnologies}
            onTechnologyToggle={handleTechnologyToggle}
            onSetSelectedTechnologies={handleSetSelectedTechnologies}
            onProceed={handleProceed}
          />
        )}
      </View>
      
      <TestConfigModal
        visible={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        onStartTest={handleStartTest}
        mode={config?.mode}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  headerIconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginRight: 6,
  },
  titleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  testTypeButton: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  testTypeText: {
    fontSize: 13,
    fontWeight: '800',
    marginRight: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeader: {
    padding: 20,
    paddingBottom: 15,
  },
  modalTitle: {
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    opacity: 0.6,
  },
  modalItem: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalItemText: {
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
});
