/**
 * Supabase Client Configuration for PersonalJarvis
 */

import { createClient } from '@supabase/supabase-js';
import { getEnvironmentConfig } from '../config/environment';

// Get environment configuration
const config = getEnvironmentConfig();

// Create Supabase client
export const supabase = createClient(
  config.supabase.url,
  config.supabase.anonKey,
  {
    auth: {
      persistSession: false, // We're not using authentication yet
    },
  }
);

// Database Types
export interface Note {
  id: string;
  title: string;
  content: string;
  created_at: string;
  user_id: string;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  theme: 'light' | 'dark';
  preferred_input: 'text' | 'voice';
  created_at: string;
  updated_at: string;
}

// Generate a simple user ID for demo purposes
// In a real app, this would come from authentication
export const getCurrentUserId = (): string => {
  let userId = localStorage.getItem('personaljarvis_user_id');
  if (!userId) {
    userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('personaljarvis_user_id', userId);
  }
  return userId;
};

/**
 * Database Operations for Notes
 */
export const notesService = {
  /**
   * Save a new note to the database
   */
  async saveNote(title: string, content: string): Promise<Note> {
    const userId = getCurrentUserId();
    
    const { data, error } = await supabase
      .from('notes')
      .insert({
        title,
        content,
        user_id: userId,
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving note:', error);
      throw new Error('Failed to save note to database');
    }

    return data;
  },

  /**
   * Retrieve all notes for the current user
   */
  async getNotes(): Promise<Note[]> {
    const userId = getCurrentUserId();
    
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching notes:', error);
      throw new Error('Failed to fetch notes from database');
    }

    return data || [];
  },

  /**
   * Delete a note by ID
   */
  async deleteNote(noteId: string): Promise<void> {
    const userId = getCurrentUserId();
    
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', noteId)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting note:', error);
      throw new Error('Failed to delete note');
    }
  },

  /**
   * Update a note's content
   */
  async updateNote(noteId: string, title: string, content: string): Promise<Note> {
    const userId = getCurrentUserId();
    
    const { data, error } = await supabase
      .from('notes')
      .update({ title, content })
      .eq('id', noteId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      console.error('Error updating note:', error);
      throw new Error('Failed to update note');
    }

    return data;
  },
};

/**
 * Database Operations for User Preferences
 */
export const preferencesService = {
  /**
   * Get user preferences
   */
  async getPreferences(): Promise<UserPreferences | null> {
    const userId = getCurrentUserId();
    
    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('Error fetching preferences:', error);
      throw new Error('Failed to fetch user preferences');
    }

    return data;
  },

  /**
   * Save or update user preferences
   */
  async savePreferences(theme: 'light' | 'dark', preferredInput: 'text' | 'voice'): Promise<UserPreferences> {
    const userId = getCurrentUserId();
    
    const { data, error } = await supabase
      .from('user_preferences')
      .upsert({
        user_id: userId,
        theme,
        preferred_input: preferredInput,
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving preferences:', error);
      throw new Error('Failed to save user preferences');
    }

    return data;
  },
};

/**
 * Test database connection
 */
export const testDatabaseConnection = async (): Promise<boolean> => {
  try {
    console.log('🔍 Testing database connection...');
    
    // Simple query to test connection
    const { data, error } = await supabase
      .from('notes')
      .select('count')
      .limit(1);

    if (error) {
      console.error('❌ Database connection test failed:', error);
      return false;
    }

    console.log('✅ Database connection successful');
    return true;
  } catch (error) {
    console.error('❌ Database connection test failed:', error);
    return false;
  }
};