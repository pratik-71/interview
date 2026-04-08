import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  StatusBar,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  ViewStyle
} from 'react-native';
import { useColors } from '../stores/themeStore';

interface QualificationScreenProps {
  onNext: (qualification: string) => void;
  onSkip: () => void;
}

export default function QualificationScreen({ onNext, onSkip }: QualificationScreenProps) {
  const [selectedQualification, setSelectedQualification] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const colors = useColors();

  const itQualifications = [
    'MCA - Master of Computer Applications',
    'BCA - Bachelor of Computer Applications',
    'B.Tech Computer Science',
    'B.Tech Information Technology',
    'M.Tech Computer Science',
    'M.Sc Computer Science',
    'B.Sc Computer Science',
    'Diploma in Computer Engineering',
    'Post Graduate Diploma in Computer Applications',
    'PhD Computer Science'
  ];

  const handleQualificationSelect = (qualification: string) => {
    setSelectedQualification(qualification);
    setShowDropdown(false);
  };

  const handleNext = () => {
    if (selectedQualification) {
      onNext(selectedQualification);
    }
  };

  const dynamicStyles = {
    dropdownButtonActive: {
      borderColor: colors.primary,
    } as ViewStyle,
    nextButton: {
      backgroundColor: colors.primary,
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
    } as ViewStyle,
  } as { dropdownButtonActive: ViewStyle; nextButton: ViewStyle };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
              <View style={styles.header}>
                <Text style={styles.title}>What's your qualification?</Text>
                <Text style={styles.subtitle}>Select your IT qualification</Text>
              </View>

              <View style={styles.qualificationContainer}>
                <TouchableOpacity
                  style={[styles.dropdownButton, showDropdown && dynamicStyles.dropdownButtonActive]}
                  onPress={() => setShowDropdown(!showDropdown)}
                >
                  <Text style={styles.dropdownButtonText}>
                    {selectedQualification || 'Select your qualification'}
                  </Text>
                  <Text style={styles.dropdownArrow}>
                    {showDropdown ? '▲' : '▼'}
                  </Text>
                </TouchableOpacity>

                {showDropdown && (
                  <View style={styles.dropdownList}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                      {itQualifications.map((qualification, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.dropdownItem}
                          onPress={() => handleQualificationSelect(qualification)}
                        >
                          <Text style={styles.dropdownItemText}>{qualification}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              <View style={styles.buttonContainer}>
                <TouchableOpacity 
                  style={[dynamicStyles.nextButton, { opacity: selectedQualification ? 1 : 0.5 }]}
                  onPress={handleNext}
                  disabled={!selectedQualification}
                >
                  <Text style={styles.nextButtonText}>Complete</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.skipButton}
                  onPress={onSkip}
                >
                  <Text style={styles.skipButtonText}>Skip for now</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    paddingBottom: 40,
    minHeight: '100%',
  },
  header: {
    marginTop: 60,
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  qualificationContainer: {
    marginBottom: 20,
  },
  dropdownButton: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FAFAFA',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownButtonActive: {
    borderColor: '#2EE0B3',
  },
  dropdownButtonText: {
    fontSize: 16,
    color: '#1A1A1A',
    flex: 1,
  },
  dropdownArrow: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    maxHeight: 200,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#1A1A1A',
  },
  buttonContainer: {
    gap: 12,
  },
  nextButton: {
    backgroundColor: '#2EE0B3',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  skipButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  skipButtonText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '600',
  },
});
