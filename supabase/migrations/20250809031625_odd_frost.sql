/*
  # PersonalJarvis Complete Database Schema

  1. New Tables
    - `notes`
      - `id` (uuid, primary key)
      - `title` (text, not null)
      - `content` (text, not null)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())
      - `user_id` (text, not null)
      - `ai_enhanced` (boolean, default false)
      - `category` (text, default 'general')
      - `tags` (text array, default empty)
    
    - `user_preferences`
      - `id` (uuid, primary key)
      - `user_id` (text, unique, not null)
      - `theme` (text, default 'light')
      - `preferred_input` (text, default 'text')
      - `api_key_source` (text, default 'environment')
      - `auto_enhance` (boolean, default false)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())
    
    - `ai_enhancement_history`
      - `id` (uuid, primary key)
      - `note_id` (uuid, foreign key to notes)
      - `original_content` (text, not null)
      - `enhanced_content` (text, not null)
      - `enhancement_type` (text, default 'improve')
      - `created_at` (timestamptz, default now())
      - `user_id` (text, not null)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add policies for real-time subscriptions

  3. Performance
    - Add indexes for search performance
    - Add indexes for user-based queries
    - Add indexes for timestamp-based sorting

  4. Sample Data
    - Insert example notes for testing
    - Insert default user preferences
    - Insert sample enhancement history
*/

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create notes table
CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  user_id text NOT NULL,
  ai_enhanced boolean DEFAULT false,
  category text DEFAULT 'general',
  tags text[] DEFAULT '{}'
);

-- Create user_preferences table
CREATE TABLE IF NOT EXISTS user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text UNIQUE NOT NULL,
  theme text DEFAULT 'light',
  preferred_input text DEFAULT 'text',
  api_key_source text DEFAULT 'environment',
  auto_enhance boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ai_enhancement_history table
CREATE TABLE IF NOT EXISTS ai_enhancement_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id uuid REFERENCES notes(id) ON DELETE CASCADE,
  original_content text NOT NULL,
  enhanced_content text NOT NULL,
  enhancement_type text DEFAULT 'improve',
  created_at timestamptz DEFAULT now(),
  user_id text NOT NULL
);

-- Add updated_at triggers
DROP TRIGGER IF EXISTS update_notes_updated_at ON notes;
CREATE TRIGGER update_notes_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_preferences_updated_at ON user_preferences;
CREATE TRIGGER update_user_preferences_updated_at
  BEFORE UPDATE ON user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_enhancement_history ENABLE ROW LEVEL SECURITY;

-- Notes policies
CREATE POLICY "Users can read their own notes"
  ON notes
  FOR SELECT
  TO public
  USING (user_id = current_setting('app.current_user_id'::text, true));

CREATE POLICY "Users can create their own notes"
  ON notes
  FOR INSERT
  TO public
  WITH CHECK (user_id = current_setting('app.current_user_id'::text, true));

CREATE POLICY "Users can update their own notes"
  ON notes
  FOR UPDATE
  TO public
  USING (user_id = current_setting('app.current_user_id'::text, true))
  WITH CHECK (user_id = current_setting('app.current_user_id'::text, true));

CREATE POLICY "Users can delete their own notes"
  ON notes
  FOR DELETE
  TO public
  USING (user_id = current_setting('app.current_user_id'::text, true));

-- User preferences policies
CREATE POLICY "Users can read their own preferences"
  ON user_preferences
  FOR SELECT
  TO public
  USING (user_id = current_setting('app.current_user_id'::text, true));

CREATE POLICY "Users can create their own preferences"
  ON user_preferences
  FOR INSERT
  TO public
  WITH CHECK (user_id = current_setting('app.current_user_id'::text, true));

CREATE POLICY "Users can update their own preferences"
  ON user_preferences
  FOR UPDATE
  TO public
  USING (user_id = current_setting('app.current_user_id'::text, true))
  WITH CHECK (user_id = current_setting('app.current_user_id'::text, true));

-- AI enhancement history policies
CREATE POLICY "Users can read their own enhancement history"
  ON ai_enhancement_history
  FOR SELECT
  TO public
  USING (user_id = current_setting('app.current_user_id'::text, true));

CREATE POLICY "Users can create their own enhancement history"
  ON ai_enhancement_history
  FOR INSERT
  TO public
  WITH CHECK (user_id = current_setting('app.current_user_id'::text, true));

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_updated_at ON notes(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_category ON notes(category);
CREATE INDEX IF NOT EXISTS idx_notes_ai_enhanced ON notes(ai_enhanced);

-- Full-text search indexes for notes
CREATE INDEX IF NOT EXISTS idx_notes_title_search ON notes USING gin(to_tsvector('english', title));
CREATE INDEX IF NOT EXISTS idx_notes_content_search ON notes USING gin(to_tsvector('english', content));

-- User preferences indexes
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON user_preferences(user_id);

-- AI enhancement history indexes
CREATE INDEX IF NOT EXISTS idx_ai_enhancement_history_note_id ON ai_enhancement_history(note_id);
CREATE INDEX IF NOT EXISTS idx_ai_enhancement_history_user_id ON ai_enhancement_history(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_enhancement_history_created_at ON ai_enhancement_history(created_at DESC);

-- Insert sample data for testing
INSERT INTO notes (title, content, user_id, category, tags) VALUES
  ('Welcome to PersonalJarvis', 'This is your first note! PersonalJarvis is an AI-powered note-taking assistant that helps you capture and organize your thoughts.', 'demo_user_123', 'welcome', '{"introduction", "getting-started"}'),
  ('Meeting Notes - Project Alpha', 'Discussed project timeline, budget allocation, and team responsibilities. Next meeting scheduled for Friday.', 'demo_user_123', 'work', '{"meeting", "project", "alpha"}'),
  ('Grocery List', 'Milk, Bread, Eggs, Apples, Chicken, Rice, Vegetables, Coffee', 'demo_user_123', 'personal', '{"shopping", "groceries"}'),
  ('Book Ideas', 'Ideas for my next novel: 1) Time travel mystery, 2) AI consciousness story, 3) Space exploration adventure', 'demo_user_123', 'creative', '{"writing", "books", "ideas"}'),
  ('Workout Plan', 'Monday: Chest and Triceps, Tuesday: Back and Biceps, Wednesday: Legs, Thursday: Shoulders, Friday: Cardio', 'demo_user_123', 'health', '{"fitness", "workout", "health"}')
ON CONFLICT DO NOTHING;

-- Insert sample user preferences
INSERT INTO user_preferences (user_id, theme, preferred_input, api_key_source, auto_enhance) VALUES
  ('demo_user_123', 'dark', 'voice', 'personal', true),
  ('demo_user_456', 'light', 'text', 'environment', false)
ON CONFLICT (user_id) DO NOTHING;

-- Insert sample AI enhancement history
INSERT INTO ai_enhancement_history (note_id, original_content, enhanced_content, enhancement_type, user_id)
SELECT 
  n.id,
  'Original: Quick meeting notes about project',
  'Enhanced: Comprehensive meeting summary with clear action items and timeline for Project Alpha development phase.',
  'improve',
  'demo_user_123'
FROM notes n 
WHERE n.title = 'Meeting Notes - Project Alpha' AND n.user_id = 'demo_user_123'
LIMIT 1
ON CONFLICT DO NOTHING;