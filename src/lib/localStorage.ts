/**
 * Comprehensive localStorage Management for PersonalJarvis
 * Handles notes, categories, and data management with compression and cleanup
 */

export interface StoredNote {
  id: string;
  title: string;
  content: string;
  category: 'ideas' | 'tasks' | 'thoughts';
  created_at: string;
  updated_at: string;
}

export interface StorageStats {
  totalNotes: number;
  storageUsed: number;
  storageLimit: number;
  oldestNote: string | null;
  newestNote: string | null;
}

const NOTES_STORAGE_KEY = 'personaljarvis_notes';
const CATEGORIES = ['ideas', 'tasks', 'thoughts'] as const;

/**
 * Generate unique ID for notes
 */
export function generateNoteId(): string {
  return `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get all notes from localStorage
 */
export function getStoredNotes(): StoredNote[] {
  try {
    const notesData = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!notesData) return [];
    
    const notes = JSON.parse(notesData);
    return Array.isArray(notes) ? notes : [];
  } catch (error) {
    console.error('Failed to load notes from localStorage:', error);
    return [];
  }
}

/**
 * Save all notes to localStorage
 */
export function saveNotesToStorage(notes: StoredNote[]): boolean {
  try {
    const notesData = JSON.stringify(notes);
    localStorage.setItem(NOTES_STORAGE_KEY, notesData);
    return true;
  } catch (error) {
    console.error('Failed to save notes to localStorage:', error);
    
    // Try compression if storage is full
    if (error.name === 'QuotaExceededError') {
      return compressAndSave(notes);
    }
    
    return false;
  }
}

/**
 * Add a new note
 */
export function addNote(title: string, content: string, category: 'ideas' | 'tasks' | 'thoughts' = 'thoughts'): StoredNote | null {
  try {
    const notes = getStoredNotes();
    const newNote: StoredNote = {
      id: generateNoteId(),
      title,
      content,
      category,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    notes.unshift(newNote); // Add to beginning for newest first
    
    if (saveNotesToStorage(notes)) {
      return newNote;
    }
    
    return null;
  } catch (error) {
    console.error('Failed to add note:', error);
    return null;
  }
}

/**
 * Update an existing note
 */
export function updateNote(noteId: string, updates: Partial<Pick<StoredNote, 'title' | 'content' | 'category'>>): boolean {
  try {
    const notes = getStoredNotes();
    const noteIndex = notes.findIndex(note => note.id === noteId);
    
    if (noteIndex === -1) return false;
    
    notes[noteIndex] = {
      ...notes[noteIndex],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    
    return saveNotesToStorage(notes);
  } catch (error) {
    console.error('Failed to update note:', error);
    return false;
  }
}

/**
 * Delete a note
 */
export function deleteNote(noteId: string): boolean {
  try {
    const notes = getStoredNotes();
    const filteredNotes = notes.filter(note => note.id !== noteId);
    
    if (filteredNotes.length === notes.length) return false; // Note not found
    
    return saveNotesToStorage(filteredNotes);
  } catch (error) {
    console.error('Failed to delete note:', error);
    return false;
  }
}

/**
 * Search notes by keywords
 */
export function searchNotes(query: string): StoredNote[] {
  if (!query.trim()) return getStoredNotes();
  
  const notes = getStoredNotes();
  const searchTerm = query.toLowerCase();
  
  return notes.filter(note => 
    note.title.toLowerCase().includes(searchTerm) ||
    note.content.toLowerCase().includes(searchTerm)
  );
}

/**
 * Get notes by category
 */
export function getNotesByCategory(category: 'ideas' | 'tasks' | 'thoughts'): StoredNote[] {
  const notes = getStoredNotes();
  return notes.filter(note => note.category === category);
}

/**
 * Get storage statistics
 */
export function getStorageStats(): StorageStats {
  const notes = getStoredNotes();
  const notesData = localStorage.getItem(NOTES_STORAGE_KEY) || '';
  
  // Estimate storage used (rough calculation)
  const storageUsed = new Blob([notesData]).size;
  const storageLimit = 5 * 1024 * 1024; // 5MB typical localStorage limit
  
  const sortedByDate = [...notes].sort((a, b) => 
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
  
  return {
    totalNotes: notes.length,
    storageUsed,
    storageLimit,
    oldestNote: sortedByDate[0]?.created_at || null,
    newestNote: sortedByDate[sortedByDate.length - 1]?.created_at || null,
  };
}

/**
 * Export notes as text file
 */
export function exportNotes(): string {
  const notes = getStoredNotes();
  
  let exportText = `PersonalJarvis Notes Export\n`;
  exportText += `Generated: ${new Date().toLocaleString()}\n`;
  exportText += `Total Notes: ${notes.length}\n\n`;
  exportText += `${'='.repeat(50)}\n\n`;
  
  notes.forEach((note, index) => {
    exportText += `Note ${index + 1}: ${note.title}\n`;
    exportText += `Category: ${note.category}\n`;
    exportText += `Created: ${new Date(note.created_at).toLocaleString()}\n`;
    exportText += `Updated: ${new Date(note.updated_at).toLocaleString()}\n`;
    exportText += `Content:\n${note.content}\n\n`;
    exportText += `${'-'.repeat(30)}\n\n`;
  });
  
  return exportText;
}

/**
 * Import notes from text (basic JSON format)
 */
export function importNotes(importData: string): { success: boolean; imported: number; errors: string[] } {
  const errors: string[] = [];
  let imported = 0;
  
  try {
    const importedNotes = JSON.parse(importData);
    
    if (!Array.isArray(importedNotes)) {
      errors.push('Invalid format: Expected array of notes');
      return { success: false, imported: 0, errors };
    }
    
    const existingNotes = getStoredNotes();
    const validNotes: StoredNote[] = [];
    
    importedNotes.forEach((note, index) => {
      try {
        // Validate note structure
        if (!note.title || !note.content) {
          errors.push(`Note ${index + 1}: Missing title or content`);
          return;
        }
        
        const validNote: StoredNote = {
          id: note.id || generateNoteId(),
          title: String(note.title),
          content: String(note.content),
          category: CATEGORIES.includes(note.category) ? note.category : 'thoughts',
          created_at: note.created_at || new Date().toISOString(),
          updated_at: note.updated_at || new Date().toISOString(),
        };
        
        validNotes.push(validNote);
        imported++;
      } catch (error) {
        errors.push(`Note ${index + 1}: ${error.message}`);
      }
    });
    
    // Merge with existing notes (avoid duplicates by ID)
    const existingIds = new Set(existingNotes.map(note => note.id));
    const newNotes = validNotes.filter(note => !existingIds.has(note.id));
    
    const allNotes = [...newNotes, ...existingNotes];
    const success = saveNotesToStorage(allNotes);
    
    return { success, imported: newNotes.length, errors };
    
  } catch (error) {
    errors.push(`Parse error: ${error.message}`);
    return { success: false, imported: 0, errors };
  }
}

/**
 * Compress and save notes (remove old notes if storage full)
 */
function compressAndSave(notes: StoredNote[]): boolean {
  try {
    // Sort by date and keep only recent notes
    const sortedNotes = [...notes].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    
    // Try saving with fewer notes
    const maxNotes = Math.floor(notes.length * 0.8); // Keep 80%
    const compressedNotes = sortedNotes.slice(0, maxNotes);
    
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(compressedNotes));
    
    console.warn(`Storage compressed: Kept ${compressedNotes.length} of ${notes.length} notes`);
    return true;
  } catch (error) {
    console.error('Failed to compress and save notes:', error);
    return false;
  }
}

/**
 * Clean up old notes (keep only recent ones)
 */
export function cleanupOldNotes(keepDays: number = 30): { removed: number; kept: number } {
  const notes = getStoredNotes();
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - keepDays);
  
  const recentNotes = notes.filter(note => 
    new Date(note.created_at) > cutoffDate
  );
  
  const removed = notes.length - recentNotes.length;
  
  if (removed > 0) {
    saveNotesToStorage(recentNotes);
  }
  
  return { removed, kept: recentNotes.length };
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Generate note title from content
 */
export function generateNoteTitle(content: string): string {
  const words = content.trim().split(' ').slice(0, 6);
  return words.join(' ') + (content.split(' ').length > 6 ? '...' : '');
}

/**
 * Format timestamp for display
 */
export function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
  if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
  if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)} days ago`;
  
  return date.toLocaleDateString();
}