// URL polyfill is no longer needed in modern React Native (0.74+)

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️ Supabase environment variables are missing! Authentication will fail.');
}

export const supabase = createClient(
  supabaseUrl || 'https://MISSING_SUPABASE_URL.supabase.co',
  supabaseAnonKey || 'MISSING_KEY',
  {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});


export const saveTestResult = async (userId: string, results: any) => {
  const { data, error } = await supabase
    .from('user_progress')
    .insert([
      {
        user_id: userId,
        test_type: results.testType,
        technology: results.selectedTechnologies?.join(', ') || 'N/A',
        difficulty_level: results.difficulty,
        total_questions: results.totalQuestions,
        questions_answered: results.questionsAnswered,
        total_marks: results.totalMarks,
        voice_marks: results.voiceMarks,
        max_possible_marks: results.maxPossibleMarks,
        time_spent: results.timeSpent,
        results_json: results.questionDetails,
      },
    ])
    .select();

  return { data, error };
};

export const fetchUserStats = async (userId: string) => {
  const { data, error } = await supabase
    .from('user_progress')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  return { data, error };
};

export const saveProfile = async (userId: string, profileData: any) => {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({
      id: userId,
      username: profileData.username,
      birthdate: profileData.birthdate,
      qualification: profileData.qualification,
      updated_at: new Date().toISOString(),
    })
    .select();

  return { data, error };
};

export const getProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  return { data, error };
};

export const saveFeedback = async (feedbackData: { email: string; title: string; body: string; user_id?: string }) => {
  const { data, error } = await supabase
    .from('feedback')
    .insert([feedbackData])
    .select();

  return { data, error };
};
