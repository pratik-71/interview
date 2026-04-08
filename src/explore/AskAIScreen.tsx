import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { askAI } from '../services/openRouter';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isTyping?: boolean;
}

export default function AskAIScreen({ onBack }: { onBack: () => void }) {
  const colors = useColors();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hello! I'm your technical interview assistant for levelUP. Ask me anything about programming, system design, or interview preparation!",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);

  // Function to clean markdown formatting
  const cleanMarkdown = (text: string): string => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold markdown
      .replace(/\*(.*?)\*/g, '$1') // Remove italic markdown
      .replace(/```(.*?)```/gs, '$1') // Remove code blocks
      .replace(/`(.*?)`/g, '$1') // Remove inline code
      .replace(/#{1,6}\s/g, '') // Remove headers
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Remove links, keep text
      .replace(/^\s*[-*+]\s/g, '') // Remove list markers
      .replace(/^\s*\d+\.\s/g, '') // Remove numbered list markers
      .replace(/\n{3,}/g, '\n\n') // Reduce multiple newlines to max 2
      .trim();
  };

  // Typing animation effect
  const simulateTyping = async (messageId: string, fullText: string) => {
    const words = fullText.split(' ');
    let currentText = '';
    
    for (let i = 0; i < words.length; i++) {
      currentText += (i === 0 ? '' : ' ') + words[i];
      
      setMessages(prev => prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, content: currentText, isTyping: i < words.length - 1 }
          : msg
      ));
      
      // Scroll to bottom as text updates
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 50);
      
      // Variable typing speed for natural effect
      await new Promise(resolve => setTimeout(resolve, Math.random() * 50 + 30));
    }
    
    // Mark typing as complete
    setMessages(prev => prev.map(msg => 
      msg.id === messageId 
        ? { ...msg, isTyping: false }
        : msg
    ));
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Prepare history for API (excluding the current user message which is passed separately)
      const apiHistory = messages.map(m => ({
        role: m.role,
        content: m.content,
      }));

      const response = await askAI(userMessage.content, apiHistory);
      const cleanedResponse = cleanMarkdown(response);
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '', // Start with empty content for typing animation
        timestamp: new Date(),
        isTyping: true,
      };

      setMessages(prev => [...prev, assistantMessage]);
      
      // Start typing animation
      await simulateTyping(assistantMessage.id, cleanedResponse);
      
    } catch (error) {
      console.error(error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Sorry, I'm having trouble connecting right now. Please try again later.",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Focus input when screen loads
  useEffect(() => {
    setTimeout(() => {
      inputRef.current?.focus();
    }, 500);
  }, []);

  useEffect(() => {
    // Scroll to bottom when messages change
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.lightGray }]}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Ask AI</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.statusText, { color: colors.gray }]}>Technical Assistant Online</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView 
          ref={scrollViewRef}
          style={styles.messagesList}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((item) => (
            <View 
              key={item.id} 
              style={[
                styles.messageWrapper,
                item.role === 'user' ? styles.userWrapper : styles.assistantWrapper
              ]}
            >
              {item.role === 'assistant' && (
                <View style={[styles.avatar, { backgroundColor: 'rgba(23, 208, 140, 0.1)' }]}>
                  <MaterialCommunityIcons name="robot" size={20} color={colors.primary} />
                </View>
              )}
              <View 
                style={[
                  styles.messageBubble,
                  item.role === 'user' 
                    ? [styles.userBubble, { backgroundColor: colors.primary }] 
                    : [styles.assistantBubble, { backgroundColor: colors.lightGray }]
                ]}
              >
                <Text 
                  style={[
                    styles.messageText, 
                    { color: item.role === 'user' ? '#000000' : colors.text }
                  ]}
                >
                  {item.content}
                  {item.isTyping && (
                    <Text style={[styles.typingCursor, { color: colors.text }]}>|</Text>
                  )}
                </Text>
                <Text 
                  style={[
                    styles.timestamp, 
                    { color: item.role === 'user' ? 'rgba(0,0,0,0.5)' : colors.gray }
                  ]}
                >
                  {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>
          ))}
          {isLoading && (
            <View style={styles.assistantWrapper}>
              <View style={[styles.avatar, { backgroundColor: 'rgba(23, 208, 140, 0.1)' }]}>
                <MaterialCommunityIcons name="robot" size={20} color={colors.primary} />
              </View>
              <View style={[styles.loadingBubble, { backgroundColor: colors.lightGray }]}>
                <ActivityIndicator color={colors.primary} size="small" />
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input Area */}
        <View style={[styles.inputContainer, { borderTopColor: colors.lightGray }]}>
          <TextInput
            ref={inputRef}
            style={[styles.input, { backgroundColor: colors.lightGray, color: colors.text, maxHeight: 100 }]}
            placeholder="Type your tech question..."
            placeholderTextColor={colors.gray}
            value={input}
            onChangeText={setInput}
            multiline
            textAlignVertical="top"
            blurOnSubmit={false}
            returnKeyType="send"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity 
            style={[
              styles.sendButton, 
              { backgroundColor: input.trim() ? colors.primary : colors.lightGray }
            ]} 
            onPress={handleSend}
            disabled={!input.trim() || isLoading}
          >
            <MaterialCommunityIcons 
              name="send" 
              size={20} 
              color={input.trim() ? '#000000' : colors.gray} 
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 5,
    marginRight: 15,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  keyboardView: {
    flex: 1,
  },
  messagesList: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 30,
  },
  messageWrapper: {
    flexDirection: 'row',
    marginBottom: 20,
    maxWidth: '85%',
  },
  userWrapper: {
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
  },
  assistantWrapper: {
    alignSelf: 'flex-start',
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    alignSelf: 'flex-end',
  },
  messageBubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    borderBottomLeftRadius: 4,
  },
  loadingBubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderBottomLeftRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 60,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    padding: 15,
    paddingBottom: Platform.OS === 'ios' ? 15 : 20,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    paddingTop: 10,
    fontSize: 15,
    marginRight: 10,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typingCursor: {
    fontSize: 15,
    fontWeight: '500',
    opacity: 0.7,
  },
});
