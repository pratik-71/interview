import React, { useState, useRef } from 'react';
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
  TextStyle,
  ViewStyle
} from 'react-native';
import { useColors } from '../stores/themeStore';

interface BirthdateScreenProps {
  onNext: (birthdate: string) => void;
}

export default function BirthdateScreen({ onNext }: BirthdateScreenProps) {
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const monthSectionRef = useRef<View>(null);
  const daySectionRef = useRef<View>(null);
  const colors = useColors();

  const currentYear = new Date().getFullYear();
  
  const generateYears = () => {
    const years = [];
    for (let i = currentYear - 100; i <= currentYear; i++) {
      years.push(i);
    }
    return years.reverse();
  };

  const generateMonths = () => {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];
    return months;
  };

  const generateDays = () => {
    if (!selectedYear || !selectedMonth) return [];
    
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const days = [];
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  };

  const handleYearSelect = (year: number) => {
    setSelectedYear(year);
    setSelectedMonth(null);
    setSelectedDay(null);
    // Immediate jump to month section - use higher position to ensure it reaches
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 500, animated: true });
    }, 100);
  };

  const handleMonthSelect = (monthIndex: number) => {
    setSelectedMonth(monthIndex + 1);
    setSelectedDay(null);
    // Immediate jump to day section - use higher position to ensure it reaches
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 700, animated: true });
    }, 100);
  };

  const handleDaySelect = (day: number) => {
    setSelectedDay(day);
  };

  const handleNext = () => {
    if (selectedYear && selectedMonth && selectedDay) {
      const birthdate = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}-${selectedDay.toString().padStart(2, '0')}`;
      onNext(birthdate);
    }
  };

  const getSelectedDateText = () => {
    if (selectedYear && selectedMonth && selectedDay) {
      const monthNames = generateMonths();
      return `${monthNames[selectedMonth - 1]} ${selectedDay}, ${selectedYear}`;
    }
    if (selectedYear && selectedMonth) {
      const monthNames = generateMonths();
      return `${monthNames[selectedMonth - 1]} ${selectedYear}`;
    }
    if (selectedYear) {
      return `${selectedYear}`;
    }
    return 'Select your birthdate';
  };

  const dynamicStyles = {
    selectedDate: {
      fontSize: 18,
      fontWeight: '600' as const,
      color: colors.primary,
      textAlign: 'center' as const,
      marginBottom: 30,
    } as TextStyle,
    selectedButton: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    } as ViewStyle,
    nextButton: {
      backgroundColor: colors.primary,
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center' as const,
    } as ViewStyle,
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView ref={scrollViewRef} style={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <Text style={styles.title}>What's your birthdate?</Text>
            </View>

            <View style={styles.dateContainer}>
              <Text style={dynamicStyles.selectedDate}>
                {getSelectedDateText()}
              </Text>
            </View>

            <View style={styles.dateContainer}>
             
              
              {/* Year Selection */}
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Year</Text>
                <View style={styles.yearsContainer}>
                  {generateYears().map((year, index) => (
                    <View key={year} style={styles.yearColumn}>
                      <TouchableOpacity
                        style={[
                          styles.yearButton,
                          selectedYear === year && dynamicStyles.selectedButton
                        ]}
                        onPress={() => handleYearSelect(year)}
                      >
                        <Text style={[
                          styles.yearText,
                          selectedYear === year && styles.selectedText
                        ]}>
                          {year.toString().slice(-2)}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>

              {/* Month Selection */}
              {selectedYear && (
                <View ref={monthSectionRef} style={styles.sectionContainer}>
                  <Text style={styles.sectionTitle}>Month</Text>
                  <View style={styles.monthsGrid}>
                    {generateMonths().map((month, index) => (
                      <TouchableOpacity
                        key={month}
                        style={[
                          styles.monthButton,
                          selectedMonth === index + 1 && dynamicStyles.selectedButton
                        ]}
                        onPress={() => handleMonthSelect(index)}
                      >
                        <Text style={[
                          styles.monthText,
                          selectedMonth === index + 1 && styles.selectedText
                        ]}>
                          {month}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Day Selection */}
              {selectedYear && selectedMonth && (
                <View ref={daySectionRef} style={styles.sectionContainer}>
                  <Text style={styles.sectionTitle}>Day</Text>
                  <View style={styles.daysGrid}>
                    {generateDays().map((day) => (
                      <TouchableOpacity
                        key={day}
                        style={[
                          styles.dayButton,
                          selectedDay === day && dynamicStyles.selectedButton
                        ]}
                        onPress={() => handleDaySelect(day)}
                      >
                        <Text style={[
                          styles.dayText,
                          selectedDay === day && styles.selectedText
                        ]}>
                          {day}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>

      <View style={styles.footerContainer}>
        <TouchableOpacity 
          style={dynamicStyles.nextButton}
          onPress={handleNext}
          disabled={!(selectedYear && selectedMonth && selectedDay)}
        >
          <Text style={styles.nextButtonText}>Next</Text>
        </TouchableOpacity>
      </View>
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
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
  dateContainer: {
    marginBottom: 20,
  },
  sectionContainer: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 15,
  },
  yearsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  yearColumn: {
    width: '25%',
    alignItems: 'center',
    marginBottom: 8,
  },
  yearButton: {
    width: '90%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  yearText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  monthButton: {
    width: '33.33%',
    aspectRatio: 1.5,
    borderRadius: 12,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    marginRight: 0,
  },
  monthText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  dayButton: {
    width: '20%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    marginRight: 0,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  selectedText: {
    color: '#FFFFFF',
  },
  footerContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 20,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
