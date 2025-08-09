/**
 * React Hook for Notes Management
 * Handles CRUD operations for notes with proper error handling and loading states
 */

import { useState, useEffect } from 'react';
import { notesService, type Note } from '../lib/supabase';

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Load notes from database
   */
  const loadNotes = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('📚 Loading notes from database...');
      const fetchedNotes = await notesService.getNotes();
      
      setNotes(fetchedNotes);
      console.log(`✅ Loaded ${fetchedNotes.length} notes from database`);
    } catch (err) {
      const errorMessage = 'Failed to load notes from database';
      console.error('❌', errorMessage, err);
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Save a new note
   */
  const saveNote = async (title: string, content: string): Promise<boolean> => {
    try {
      setIsSaving(true);
      setError(null);
      
      console.log('💾 Saving note to database...', { title: title.substring(0, 30) + '...' });
      const newNote = await notesService.saveNote(title, content);
      
      // Add the new note to the beginning of the list
      setNotes(prevNotes => [newNote, ...prevNotes]);
      
      console.log('✅ Note saved successfully:', newNote.id);
      return true;
    } catch (err) {
      const errorMessage = 'Failed to save note to database';
      console.error('❌', errorMessage, err);
      setError(errorMessage);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Delete a note
   */
  const deleteNote = async (noteId: string): Promise<boolean> => {
    try {
      setError(null);
      
      console.log('🗑️ Deleting note from database...', noteId);
      await notesService.deleteNote(noteId);
      
      // Remove the note from the list
      setNotes(prevNotes => prevNotes.filter(note => note.id !== noteId));
      
      console.log('✅ Note deleted successfully');
      return true;
    } catch (err) {
      const errorMessage = 'Failed to delete note';
      console.error('❌', errorMessage, err);
      setError(errorMessage);
      return false;
    }
  };

  /**
   * Generate note title from content
   */
  const generateNoteTitle = (content: string): string => {
    const words = content.trim().split(' ').slice(0, 6);
    return words.join(' ') + (content.split(' ').length > 6 ? '...' : '');
  };

  /**
   * Format timestamp for display
   */
  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)} days ago`;
    
    return date.toLocaleDateString();
  };

  // Load notes on component mount
  useEffect(() => {
    loadNotes();
  }, []);

  return {
    notes,
    isLoading,
    isSaving,
    error,
    saveNote,
    deleteNote,
    loadNotes,
    generateNoteTitle,
    formatTimestamp,
  };
}