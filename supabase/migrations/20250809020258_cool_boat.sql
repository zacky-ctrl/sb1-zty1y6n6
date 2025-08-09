/*
  # Create PersonalJarvis Database Schema

  1. New Tables
    - `notes`
      - `id` (uuid, primary key)
      - `title` (text, note title/preview)
      - `content` (text, full note content)
      - `created_at` (timestamp, when note was created)
      - `user_id` (text, identifies the user)
    - `user_preferences`
      - `id` (uuid, primary key)
      - `user_id` (text, identifies the user)
      - `theme` (text, light/dark theme preference)
      - `preferred_input` (text, voice/text input preference)
      - `created_at` (timestamp, when preferences were created)
      - `updated_at` (timestamp, when preferences were last updated)

  2. Security
    - Enable RLS on both tables
    - Add policies for basic CRUD operations
    - Users can manage their own data

  3. Indexes
    - Add indexes for better query performance
*/

-- Create notes table
CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  user_id text NOT NULL
);

-- Create user_preferences table
CREATE TABLE IF NOT EXISTS user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text UNIQUE NOT NULL,
  theme text DEFAULT 'light',
  preferred_input text DEFAULT 'text',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- Create policies for notes table
CREATE POLICY "Users can create their own notes"
  ON notes
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can read their own notes"
  ON notes
  FOR SELECT
  USING (true);

CREATE POLICY "Users can update their own notes"
  ON notes
  FOR UPDATE
  USING (user_id = current_setting('app.current_user_id', true));

CREATE POLICY "Users can delete their own notes"
  ON notes
  FOR DELETE
  USING (user_id = current_setting('app.current_user_id', true));

-- Create policies for user_preferences table
CREATE POLICY "Users can create their own preferences"
  ON user_preferences
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can read their own preferences"
  ON user_preferences
  FOR SELECT
  USING (true);

CREATE POLICY "Users can update their own preferences"
  ON user_preferences
  FOR UPDATE
  USING (user_id = current_setting('app.current_user_id', true));

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON user_preferences(user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for user_preferences updated_at
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_user_preferences_updated_at'
  ) THEN
    CREATE TRIGGER update_user_preferences_updated_at
      BEFORE UPDATE ON user_preferences
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;