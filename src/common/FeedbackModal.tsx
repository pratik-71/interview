import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { saveFeedback } from '../services/supabase';
import { useAuthStore } from '../stores/authStore';

interface FeedbackModalProps {
  isVisible: boolean;
  onClose: () => void;
}

export default function FeedbackModal({ isVisible, onClose }: FeedbackModalProps) {
  const colors = useColors();
  const { user } = useAuthStore();
  
  const [email, setEmail] = useState(user?.email || '');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email || !title || !body) {
      Alert.alert('Missing Info', 'Please fill out all fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await saveFeedback({
        email,
        title,
        body,
        user_id: user?.id
      });

      if (error) throw error;

      Alert.alert('Success', 'Thank you for your feedback!', [
        { text: 'OK', onPress: () => {
          onClose();
          setTitle('');
          setBody('');
        }}
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Something went wrong while saving feedback.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.inner}>
              {/* Header */}
              <View style={[styles.header, { borderBottomColor: colors.lightGray }]}>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <MaterialCommunityIcons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Help Center & Feedback</Text>
                <View style={{ width: 40 }} />
              </View>

              <View style={styles.content}>
                <Text style={[styles.label, { color: colors.gray }]}>EMAIL ADDRESS</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.lightGray, color: colors.text }]}
                  placeholder="your@email.com"
                  placeholderTextColor={colors.gray}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />

                <Text style={[styles.label, { color: colors.gray }]}>SUBJECT</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.lightGray, color: colors.text }]}
                  placeholder="How can we help?"
                  placeholderTextColor={colors.gray}
                  value={title}
                  onChangeText={setTitle}
                />

                <Text style={[styles.label, { color: colors.gray }]}>MESSAGE</Text>
                <TextInput
                  style={[
                    styles.textArea,
                    { backgroundColor: colors.lightGray, color: colors.text, textAlignVertical: 'top' }
                  ]}
                  placeholder="Describe your issue or feedback in detail..."
                  placeholderTextColor={colors.gray}
                  value={body}
                  onChangeText={setBody}
                  multiline
                  numberOfLines={6}
                />
              </View>

              {/* Floating Submit Button */}
              <View style={styles.footer}>
                <TouchableOpacity
                  style={[styles.submitBtn, { backgroundColor: colors.primary }]}
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.submitBtnText}>Submit Message</Text>
                      <MaterialCommunityIcons name="send" size={20} color="#FFFFFF" />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  inner: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 35,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  content: {
    padding: 24,
    gap: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 8,
  },
  input: {
    height: 56,
    borderRadius: 16,
    paddingHorizontal: 20,
    fontSize: 16,
    fontWeight: '500',
  },
  textArea: {
    minHeight: 180,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontSize: 16,
    lineHeight: 24,
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
  },
  submitBtn: {
    height: 64,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
});
