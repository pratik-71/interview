import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  TextStyle,
  ViewStyle
} from 'react-native';
import { useColors } from '../stores/themeStore';

interface OnboardingData {
  username: string;
  birthdate: string;
  qualification: string;
}

interface StepperScreenProps {
  onComplete: (data: OnboardingData) => void;
  onBack?: () => void;
}

export default function StepperScreen({ onComplete, onBack }: StepperScreenProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedDay, setSelectedDay] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [birthdateStep, setBirthdateStep] = useState(1); // 1=year, 2=month, 3=day
  const colors = useColors();

  const [formData, setFormData] = useState<OnboardingData>({
    username: '',
    birthdate: '',
    qualification: ''
  });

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

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const generateDays = () => {
    const days = [];
    for (let i = 1; i <= 31; i++) {
      days.push(i);
    }
    return days;
  };

  const getCurrentDate = () => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate()
    };
  };

  const getDaysInMonth = (month: number, year: number) => {
    const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (month === 2 && ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0)) {
      return 29;
    }
    return daysInMonth[month - 1] || 31;
  };

  const generateYears = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear; i >= 1940; i--) {
      years.push(i);
    }
    return years;
  };

  const handleQualificationSelect = (qualification: string) => {
    setFormData(prev => ({ ...prev, qualification }));
    setShowDropdown(false);
  };

  const handleUsernameChange = (text: string) => {
    setFormData(prev => ({ ...prev, username: text }));
    if (text.length < 3) {
      setUsernameError('Username must be at least 3 characters');
    } else if (text.length > 20) {
      setUsernameError('Username must be no more than 20 characters');
    } else {
      setUsernameError('');
    }
  };

  const handleYearSelect = (year: number) => {
    setSelectedYear(year.toString());
    setSelectedMonth('');
    setSelectedDay('');
    setBirthdateStep(2);
  };

  const handleMonthSelect = (month: string, index: number) => {
    setSelectedMonth((index + 1).toString());
    setSelectedDay('');
    setBirthdateStep(3);
  };

  const handleDaySelect = (day: number) => {
    setSelectedDay(day.toString());
  };

  const handleNext = () => {
    if (currentStep < 3) {
      if (currentStep === 2) {
        const formattedBirthdate = `${selectedDay}/${selectedMonth}/${selectedYear}`;
        setFormData(prev => ({ ...prev, birthdate: formattedBirthdate }));
      }
      setCurrentStep(currentStep + 1);
    } else {
      // Step 3 Completion
      onComplete(formData);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.username.trim().length >= 3 && formData.username.trim().length <= 20;
      case 2:
        return selectedDay && selectedMonth && selectedYear;
      case 3:
        return true;
      default:
        return false;
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      <View style={styles.stepLineContainer}>
        <View style={styles.stepCircleWithLabel}>
          <View style={[
            styles.stepCircle,
            currentStep >= 1 && { backgroundColor: colors.primary }
          ]} />
          <Text style={[
            styles.stepLabel,
            currentStep >= 1 && { color: colors.primary, fontWeight: '700' }
          ]}>Who</Text>
        </View>
        <View style={[
          styles.stepLine,
          currentStep > 1 && { backgroundColor: colors.primary }
        ]} />
        <View style={styles.stepCircleWithLabel}>
          <View style={[
            styles.stepCircle,
            currentStep >= 2 && { backgroundColor: colors.primary }
          ]} />
          <Text style={[
            styles.stepLabel,
            currentStep >= 2 && { color: colors.primary, fontWeight: '700' }
          ]}>When</Text>
        </View>
        <View style={[
          styles.stepLine,
          currentStep > 2 && { backgroundColor: colors.primary }
        ]} />
        <View style={styles.stepCircleWithLabel}>
          <View style={[
            styles.stepCircle,
            currentStep >= 3 && { backgroundColor: colors.primary }
          ]} />
          <Text style={[
            styles.stepLabel,
            currentStep >= 3 && { color: colors.primary, fontWeight: '700' }
          ]}>What</Text>
        </View>
      </View>
    </View>
  );

  const renderInputSection = () => {
    switch (currentStep) {
      case 1:
        return (
          <View style={styles.inputSection}>
            <Text style={[styles.inputTitle, { color: colors.text }]}>What's your name?</Text>
            <Text style={styles.inputSubtitle}>3-20 characters</Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: colors.lightGray, borderColor: 'rgba(255,255,255,0.05)', color: colors.text }]}
              placeholder="Enter your name"
              placeholderTextColor={colors.gray}
              value={formData.username}
              onChangeText={handleUsernameChange}
              autoFocus
              maxLength={20}
              blurOnSubmit={false}
              returnKeyType="next"
              onSubmitEditing={handleNext}
            />
            {usernameError ? (
              <Text style={styles.errorText}>{usernameError}</Text>
            ) : null}
          </View>
        );

      case 2:
        return (
          <View style={styles.inputSection}>
            <Text style={[styles.inputTitle, { color: colors.text }]}>What's your birthdate?</Text>

            <View style={styles.birthdateTabsContainer}>
              {['Year', 'Month', 'Day'].map((tab, idx) => {
                const step = idx + 1;
                const isActive = birthdateStep === step;
                const value = step === 1 ? selectedYear : step === 2 ? (selectedMonth ? months[parseInt(selectedMonth)-1] : '') : selectedDay;
                const isDisabled = (step === 2 && !selectedYear) || (step === 3 && (!selectedYear || !selectedMonth));

                return (
                  <TouchableOpacity
                    key={tab}
                    style={[
                      styles.birthdateTab,
                      isActive && { backgroundColor: colors.primary },
                      isDisabled && { opacity: 0.3 }
                    ]}
                    onPress={() => !isDisabled && setBirthdateStep(step)}
                    disabled={isDisabled}
                  >
                    <Text style={[styles.birthdateTabText, isActive && { color: '#000000', fontWeight: '700' }]}>{tab}</Text>
                    {value ? <Text style={[styles.birthdateTabValue, isActive && { color: '#000000' }]}>{value}</Text> : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.singleDateColumn}>
              <ScrollView style={styles.singleDateScroll} showsVerticalScrollIndicator={false}>
                {birthdateStep === 1 && (
                  <View style={styles.yearGrid}>
                    {generateYears().map((year) => (
                      <TouchableOpacity
                        key={year}
                        style={[
                          styles.yearButton,
                          { backgroundColor: colors.lightGray, borderColor: 'rgba(255,255,255,0.05)' },
                          selectedYear === year.toString() && { backgroundColor: colors.primary, borderColor: colors.primary }
                        ]}
                        onPress={() => handleYearSelect(year)}
                      >
                        <Text style={[styles.yearButtonText, { color: colors.text }, selectedYear === year.toString() && { color: '#000000', fontWeight: '800' }]}>{year}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                {birthdateStep === 2 && (
                  <View style={styles.monthGrid}>
                    {months.map((month, index) => {
                      const currentDate = getCurrentDate();
                      const isCurrentYear = parseInt(selectedYear) === currentDate.year;
                      const isFutureMonth = isCurrentYear && (index + 1) > currentDate.month;
                      return (
                        <TouchableOpacity
                          key={month}
                          style={[
                            styles.monthButton,
                            { backgroundColor: colors.lightGray, borderColor: 'rgba(255,255,255,0.05)' },
                            selectedMonth === (index+1).toString() && { backgroundColor: colors.primary, borderColor: colors.primary },
                            isFutureMonth && { opacity: 0.2 }
                          ]}
                          onPress={() => !isFutureMonth && handleMonthSelect(month, index)}
                          disabled={isFutureMonth}
                        >
                          <Text style={[styles.monthButtonText, { color: colors.text }, selectedMonth === (index+1).toString() && { color: '#000000', fontWeight: '800' }]}>{month}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
                {birthdateStep === 3 && (
                  <View style={styles.dayGrid}>
                    {generateDays().map((day) => {
                      const maxDays = selectedMonth && selectedYear ? getDaysInMonth(parseInt(selectedMonth), parseInt(selectedYear)) : 31;
                      const isValidDay = day <= maxDays;
                      const currentDate = getCurrentDate();
                      const isCurrentYearAndMonth = parseInt(selectedYear) === currentDate.year && parseInt(selectedMonth) === currentDate.month;
                      const isFutureDay = isCurrentYearAndMonth && day > currentDate.day;
                      const isDisabled = !isValidDay || isFutureDay;
                      return (
                        <View key={day} style={styles.dayButtonContainer}>
                          <TouchableOpacity
                            style={[
                              styles.dayButton,
                              { backgroundColor: colors.lightGray, borderColor: 'rgba(255,255,255,0.05)' },
                              selectedDay === day.toString() && { backgroundColor: colors.primary, borderColor: colors.primary },
                              isDisabled && { opacity: 0.2 }
                            ]}
                            onPress={() => !isDisabled && handleDaySelect(day)}
                            disabled={isDisabled}
                          >
                            <Text style={[styles.dayButtonText, { color: colors.text }, selectedDay === day.toString() && { color: '#000000', fontWeight: '800' }]}>{day}</Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        );

      case 3:
        return (
          <View style={styles.inputSection}>
            <Text style={[styles.inputTitle, { color: colors.text }]}>What's your qualification?</Text>
            <Text style={styles.inputSubtitle}>Select your IT qualification (optional)</Text>

            <TouchableOpacity
              style={[styles.dropdownButton, { backgroundColor: colors.lightGray, borderColor: showDropdown ? colors.primary : 'rgba(255,255,255,0.05)' }]}
              onPress={() => setShowDropdown(!showDropdown)}
            >
              <Text style={[styles.dropdownButtonText, { color: formData.qualification ? colors.text : colors.gray }]}>
                {formData.qualification || 'Select your qualification'}
              </Text>
              <Text style={[styles.dropdownArrow, { color: colors.gray }]}>
                {showDropdown ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {showDropdown && (
              <View style={[styles.dropdownList, { backgroundColor: colors.lightGray, borderColor: 'rgba(255,255,255,0.05)' }]}>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {itQualifications.map((qualification, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[styles.dropdownItem, { borderBottomColor: 'rgba(255,255,255,0.03)' }]}
                      onPress={() => handleQualificationSelect(qualification)}
                    >
                      <Text style={[styles.dropdownItemText, { color: colors.text }]}>{qualification}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          style={styles.scrollView} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.content}>
            {renderStepIndicator()}
            {renderInputSection()}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.bottomSection, { borderTopColor: 'rgba(255,255,255,0.05)' }]}>
        <View style={styles.buttonContainer}>
          {currentStep > 1 && (
            <TouchableOpacity
              style={[styles.backButton, { backgroundColor: colors.lightGray }]}
              onPress={handleBack}
            >
              <Text style={[styles.backButtonText, { color: colors.text }]}>Back</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.nextButton,
              { backgroundColor: colors.primary, opacity: canProceed() ? 1 : 0.5 }
            ]}
            onPress={handleNext}
            disabled={!canProceed()}
          >
            <Text style={[styles.nextButtonText, { color: '#000000' }]}>
              {currentStep === 3 ? 'Complete' : 'Next'}
            </Text>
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
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  stepIndicator: {
    marginBottom: 40,
  },
  stepLineContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingTop: 6,
  },
  stepLine: {
    width: 60,
    height: 2,
    backgroundColor: '#334155',
    marginHorizontal: 2,
    marginTop: 5,
  },
  stepCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#334155',
  },
  stepCircleWithLabel: {
    alignItems: 'center',
    flex: 1,
  },
  stepLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
    fontWeight: '500',
  },
  inputSection: {
    marginBottom: 30,
  },
  inputTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  inputSubtitle: {
    fontSize: 16,
    color: '#94A3B8',
    marginBottom: 24,
  },
  textInput: {
    borderWidth: 1.5,
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontSize: 18,
    minHeight: 64,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 8,
    marginLeft: 4,
  },
  birthdateTabsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  birthdateTab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  birthdateTabText: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 2,
  },
  birthdateTabValue: {
    fontSize: 14,
    color: '#F8FAFC',
    fontWeight: '700',
  },
  singleDateColumn: {
    flex: 1,
  },
  singleDateScroll: {
    maxHeight: 400,
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  yearButton: {
    width: '23%',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthButton: {
    width: '31%',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayButtonContainer: {
    width: '20%',
    padding: 4,
  },
  dayButton: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  yearButtonText: { fontSize: 13 },
  monthButtonText: { fontSize: 12 },
  dayButtonText: { fontSize: 13 },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  dropdownButtonText: {
    fontSize: 16,
  },
  dropdownArrow: {
    fontSize: 12,
  },
  dropdownList: {
    marginTop: 8,
    borderRadius: 18,
    borderWidth: 1,
    maxHeight: 300,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  dropdownItemText: {
    fontSize: 15,
  },
  bottomSection: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: '28%',
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  nextButton: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
