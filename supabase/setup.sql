-- User Progress Table Schema
-- This table stores the summary of each test attempt.

-- Drop if exists (Uncomment only if you want to reset)
-- DROP TABLE IF EXISTS user_progress;

CREATE TABLE IF NOT EXISTS user_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    test_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Test Configuration
    test_type VARCHAR(255),
    technology VARCHAR(255),
    difficulty_level VARCHAR(50), -- "easy", "medium", "hard", "expert"
    
    -- Statistics
    total_questions INT8 DEFAULT 0,
    questions_answered INT8 DEFAULT 0,
    
    -- Performance
    total_marks FLOAT8 DEFAULT 0,    -- Sum of all question marks
    voice_marks FLOAT8 DEFAULT 0,    -- Sum of audio-based marks
    max_possible_marks FLOAT8 DEFAULT 0,
    percentage_score FLOAT8 DEFAULT 0,
    
    -- Time Management
    time_spent INT8 DEFAULT 0,       -- Total time in seconds
    
    -- Detailed Raw Data
    results_json JSONB DEFAULT '{}'::jsonb, -- Breakdown of individual answers and individual question scores
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries for a specific user
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

-- POLICIES: 
-- 1. Users can view their own progress only
CREATE POLICY "Users can view their own progress" 
ON user_progress FOR SELECT 
USING (auth.uid() = user_id);

-- 2. Users can insert their own progress
CREATE POLICY "Users can insert their own progress" 
ON user_progress FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- 3. Users can delete their own progress if needed
CREATE POLICY "Users can delete their own progress" 
ON user_progress FOR DELETE 
USING (auth.uid() = user_id);

-- Optional: Function to update percentage before insert
CREATE OR REPLACE FUNCTION update_percentage_score()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.max_possible_marks > 0 THEN
        NEW.percentage_score := (NEW.total_marks / NEW.max_possible_marks) * 100;
    ELSE
        NEW.percentage_score := 0;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_percentage
BEFORE INSERT OR UPDATE ON user_progress
FOR EACH ROW EXECUTE FUNCTION update_percentage_score();
