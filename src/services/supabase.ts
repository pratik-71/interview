import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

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
