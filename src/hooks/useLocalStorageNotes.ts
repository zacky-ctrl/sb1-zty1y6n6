/**
 * React Hook for localStorage Notes Management
 * Handles CRUD operations for notes with localStorage persistence
 */

import { useState, useEffect } from 'react';
import {
  getStoredNotes,
  addNote,
  updateNote,
  deleteNote,
  searchNotes,
  getNotesByCategory,
  getStorageStats,
  exportNotes,
  importNotes,
  cleanupOldNotes,
  generateNoteTitle,
  formatTimestamp,
  type StoredNote,
  type StorageStats,
} from '../lib/localStorage';

export function useLocalStorageNotes() {
  const [notes, setNotes] = useState<StoredNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'ideas' | 'tasks' | 'thoughts'>('all');
  const [editingNote, setEditingNote] = useState<StoredNote | null>(null);

  /**
   * Load notes from localStorage
   */
  const loadNotes = () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('📚 Loading notes from localStorage...');
      const storedNotes = getStoredNotes();
      
      setNotes(storedNotes);
      console.log(`✅ Loaded ${storedNotes.length} notes from localStorage`);
    } catch (err) {
      const errorMessage = 'Failed to load notes from localStorage';
      console.error('❌', errorMessage, err);
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Save a new note
   */
  const saveNote = async (content: string, category: 'ideas' | 'tasks' | 'thoughts' = 'thoughts'): Promise<boolean> => {
    try {
      setIsSaving(true);
      setError(null);
      
      const title = generateNoteTitle(content);
      console.log('💾 Saving note to localStorage...', { title: title.substring(0, 30) + '...' });
      
      const newNote = addNote(title, content, category);
      
      if (newNote) {
        setNotes(prevNotes => [newNote, ...prevNotes]);
        console.log('✅ Note saved successfully:', newNote.id);
        return true;
      } else {
        throw new Error('Failed to save note');
      }
    } catch (err) {
      const errorMessage = 'Failed to save note to localStorage';
      console.error('❌', errorMessage, err);
      setError(errorMessage);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Update an existing note
   */
  const updateExistingNote = async (noteId: string, updates: Partial<Pick<StoredNote, 'title' | 'content' | 'category'>>): Promise<boolean> => {
    try {
      setError(null);
      
      console.log('📝 Updating note in localStorage...', noteId);
      const success = updateNote(noteId, updates);
      
      if (success) {
        setNotes(prevNotes => 
          prevNotes.map(note => 
            note.id === noteId 
              ? { ...note, ...updates, updated_at: new Date().toISOString() }
              : note
          )
        );
        console.log('✅ Note updated successfully');
        return true;
      } else {
        throw new Error('Failed to update note');
      }
    } catch (err) {
      const errorMessage = 'Failed to update note';
      console.error('❌', errorMessage, err);
      setError(errorMessage);
      return false;
    }
  };

  /**
   * Delete a note with confirmation
   */
  const deleteNoteWithConfirmation = async (noteId: string): Promise<boolean> => {
    const note = notes.find(n => n.id === noteId);
    if (!note) return false;

    const confirmed = window.confirm(`Are you sure you want to delete "${note.title}"?`);
    if (!confirmed) return false;

    try {
      setError(null);
      
      console.log('🗑️ Deleting note from localStorage...', noteId);
      const success = deleteNote(noteId);
      
      if (success) {
        setNotes(prevNotes => prevNotes.filter(note => note.id !== noteId));
        console.log('✅ Note deleted successfully');
        return true;
      } else {
        throw new Error('Failed to delete note');
      }
    } catch (err) {
      const errorMessage = 'Failed to delete note';
      console.error('❌', errorMessage, err);
      setError(errorMessage);
      return false;
    }
  };

  /**
   * Get filtered notes based on search and category
   */
  const getFilteredNotes = (): StoredNote[] => {
    let filteredNotes = notes;

    // Apply category filter
    if (selectedCategory !== 'all') {
      filteredNotes = getNotesByCategory(selectedCategory);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      filteredNotes = searchNotes(searchQuery);
    }

    return filteredNotes;
  };

  /**
   * Export notes to file
   */
  const handleExportNotes = () => {
    try {
      const exportData = exportNotes();
      const blob = new Blob([exportData], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `personaljarvis-notes-${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      URL.revokeObjectURL(url);
      console.log('✅ Notes exported successfully');
    } catch (error) {
      console.error('❌ Failed to export notes:', error);
      setError('Failed to export notes');
    }
  };

  /**
   * Import notes from file
   */
  const handleImportNotes = (file: File) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const result = importNotes(content);
        
        if (result.success) {
          loadNotes(); // Reload notes to show imported ones
          alert(`Successfully imported ${result.imported} notes!`);
        } else {
          alert(`Import failed:\n${result.errors.join('\n')}`);
        }
      } catch (error) {
        console.error('❌ Failed to import notes:', error);
        setError('Failed to import notes');
      }
    };
    
    reader.readAsText(file);
  };

  /**
   * Clean up old notes
   */
  const handleCleanupOldNotes = (days: number = 30) => {
    const confirmed = window.confirm(`Delete notes older than ${days} days?`);
    if (!confirmed) return;

    try {
      const result = cleanupOldNotes(days);
      loadNotes(); // Reload to show updated list
      alert(`Cleanup complete: Removed ${result.removed} old notes, kept ${result.kept} recent notes.`);
    } catch (error) {
      console.error('❌ Failed to cleanup notes:', error);
      setError('Failed to cleanup old notes');
    }
  };

  /**
   * Get storage statistics
   */
  const getStats = (): StorageStats => {
    return getStorageStats();
  };

  // Load notes on component mount
  useEffect(() => {
    loadNotes();
  }, []);

  return {
    // Data
    notes: getFilteredNotes(),
    allNotes: notes,
    isLoading,
    isSaving,
    error,
    editingNote,
    
    // Search and filtering
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    
    // CRUD operations
    saveNote,
    updateNote: updateExistingNote,
    deleteNote: deleteNoteWithConfirmation,
    setEditingNote,
    
    // Data management
    exportNotes: handleExportNotes,
    importNotes: handleImportNotes,
    cleanupOldNotes: handleCleanupOldNotes,
    getStorageStats: getStats,
    
    // Utilities
    loadNotes,
    generateNoteTitle,
    formatTimestamp,
  };
}