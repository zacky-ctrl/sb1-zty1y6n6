import React, { useState, useEffect, useRef } from 'react';
import { Mic, Sun, Moon, Check, Search, Filter, Download, Upload, Trash2, Edit3, Lightbulb, Brain, Zap } from 'lucide-react';
import { useEnvironment } from './hooks/useEnvironment';
import { useLocalStorageNotes } from './hooks/useLocalStorageNotes';
import { useOpenAI } from './hooks/useOpenAI';
import { formatFileSize } from './lib/localStorage';

// Generate emoji for notes
const generateEmoji = (): string => {
  const emojis = ['💡', '📝', '🧠', '✨', '🎯', '💭', '📋', '🔥', '⭐', '🚀'];
  return emojis[Math.floor(Math.random() * emojis.length)];
};

function App() {
  // Environment configuration
  const { config, isLoading: envLoading, hasErrors: envHasErrors, isReady: envReady } = useEnvironment();
  
  // Notes management
  const {
    notes,
    allNotes,
    isLoading: notesLoading,
    isSaving,
    error: notesError,
    editingNote,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    saveNote,
    updateNote,
    deleteNote,
    setEditingNote,
    exportNotes,
    importNotes,
    cleanupOldNotes,
    getStorageStats,
    generateNoteTitle,
    formatTimestamp,
  } = useLocalStorageNotes();
  
  // OpenAI API key management
  const { getStatusMessage, getStatusColor } = useOpenAI();
  
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? JSON.parse(saved) : false;
  });
  const [inputText, setInputText] = useState('');
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showDataManagement, setShowDataManagement] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [apiKeyMessage, setApiKeyMessage] = useState('');
  const [isTestingAI, setIsTestingAI] = useState(false);
  const [improvingNoteId, setImprovingNoteId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState<'ideas' | 'tasks' | 'thoughts'>('thoughts');
  const [showHints, setShowHints] = useState(() => {
    const hasSeenHints = localStorage.getItem('personaljarvis_hints_seen');
    return !hasSeenHints;
  });
  const [apiKeyStatus, setApiKeyStatus] = useState({ message: 'Checking...', color: 'text-gray-500' });
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  // Get active API key (localStorage first, then environment)
  const getActiveApiKey = () => {
    const personalKey = localStorage.getItem('personaljarvis_openai_api_key');
    if (personalKey && personalKey.trim()) {
      return { key: personalKey.trim(), isPersonal: true };
    }
    
    const envKey = config?.openai?.apiKey || '';
    return { key: envKey, isPersonal: false };
  };

  // Get API key status message
  const getApiKeyStatus = () => {
    const { key, isPersonal } = getActiveApiKey();
    if (!key) return { message: 'No API key configured', color: 'text-red-500' };
    return {
      message: isPersonal ? 'Personal API key configured' : 'Default API key configured',
      color: isPersonal ? 'text-green-500' : 'text-blue-500'
    };
  };

  // Update API key status
  const updateApiKeyStatus = () => {
    const status = getApiKeyStatus();
    setApiKeyStatus(status);
  };
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Save theme preference to localStorage
  useEffect(() => {
    localStorage.setItem('theme', JSON.stringify(isDarkMode));
  }, [isDarkMode]);


  // Load saved API key when settings panel opens
  useEffect(() => {
    if (showSettings) {
      const savedKey = localStorage.getItem('personaljarvis_openai_api_key');
      if (savedKey) {
        setApiKey(savedKey);
      }
    }
  }, [showSettings]);

  // Initialize and update API key status
  useEffect(() => {
    updateApiKeyStatus();
  }, []);

  // Initialize Speech Recognition
  useEffect(() => {
    // Handle keyboard events
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isVoiceActive) {
        // Stop recording and save note when Escape is pressed
        if (recognitionRef.current) {
          recognitionRef.current.stop();
          setIsVoiceActive(false);
          
          if (voiceTranscript.trim()) {
            saveNote(voiceTranscript);
          }
          setVoiceTranscript('');
        }
      }
    };

    // Add keyboard event listener
    window.addEventListener('keydown', handleKeyDown);

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setVoiceTranscript(transcript);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        
        // Handle different types of errors
        switch (event.error) {
          case 'network':
            console.log('Network error - trying to restart recognition...');
            // Try to restart recognition after a brief delay
            setTimeout(() => {
              if (isVoiceActive && recognitionRef.current) {
                try {
                  recognitionRef.current.start();
                } catch (e) {
                  console.error('Failed to restart recognition:', e);
                  setIsVoiceActive(false);
                  setVoiceTranscript('');
                }
              }
            }, 1000);
            break;
          case 'not-allowed':
            alert('Microphone access denied. Please allow microphone access and try again.');
            setIsVoiceActive(false);
            setVoiceTranscript('');
            break;
          case 'no-speech':
            console.log('No speech detected - continuing to listen...');
            // Don't stop recognition for no-speech errors, just continue
            break;
          default:
            setIsVoiceActive(false);
            setVoiceTranscript('');
            break;
        }
      };

      recognitionRef.current.onend = () => {
        if (isVoiceActive && recognitionRef.current) {
          // If voice is still supposed to be active, restart recognition
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.error('Failed to restart recognition on end:', e);
            setIsVoiceActive(false);
            setVoiceTranscript('');
          }
        }
      };
    }

    return () => {
      // Clean up keyboard event listener
      window.removeEventListener('keydown', handleKeyDown);
      
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [isVoiceActive, voiceTranscript]);

  const handleSaveNote = async (text: string) => {
    if (!text.trim()) return;

    setShowError(false);
    
    try {
      const success = await saveNote(text, 'thoughts');
      
      if (success) {
        setShowConfirmation(true);
        setTimeout(() => setShowConfirmation(false), 2000);
      } else {
        throw new Error('Failed to save note');
      }
    } catch (error) {
      console.error('Failed to save note:', error);
      setErrorMessage(notesError || 'Failed to save note, please try again');
      setShowError(true);
      setTimeout(() => setShowError(false), 4000);
    }
  };

  const handleSubmit = () => {
    if (inputText.trim() && !isSaving) {
      handleSaveNote(inputText);
      setInputText('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in your browser');
      return;
    }

    if (isVoiceActive) {
      // Stop recording and save note
      recognitionRef.current.stop();
      setIsVoiceActive(false);
      
      if (voiceTranscript.trim()) {
        handleSaveNote(voiceTranscript);
      }
      setVoiceTranscript('');
    } else {
      // Start recording
      try {
        setIsVoiceActive(true);
        setVoiceTranscript('');
        recognitionRef.current.start();
      } catch (e) {
        console.error('Failed to start recognition:', e);
        setIsVoiceActive(false);
        alert('Failed to start voice recognition. Please try again.');
      }
    }
  };

  const handleNoteClick = (note: any) => {
    setEditingNote(note);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditCategory(note.category);
  };
  const handleSaveEdit = async () => {
    if (!editingNote || !editTitle.trim() || !editContent.trim()) return;
    
    const success = await updateNote(editingNote.id, {
      title: editTitle,
      content: editContent,
      category: editCategory,
    });
    
    if (success) {
      setEditingNote(null);
      setEditTitle('');
      setEditContent('');
      setEditCategory('thoughts');
    }
  };

  const handleCancelEdit = () => {
    setEditingNote(null);
    setEditTitle('');
    setEditContent('');
    setEditCategory('thoughts');
  };

  const dismissHints = () => {
    setShowHints(false);
    localStorage.setItem('personaljarvis_hints_seen', 'true');
  };

  const getProgressStats = () => {
    const today = new Date().toDateString();
    const thisWeek = new Date();
    thisWeek.setDate(thisWeek.getDate() - 7);
    
    const todayNotes = allNotes.filter(note => 
      new Date(note.created_at).toDateString() === today
    ).length;
    
    const weekNotes = allNotes.filter(note => 
      new Date(note.created_at) >= thisWeek
    ).length;
    
    const ideasCount = allNotes.filter(note => note.category === 'ideas').length;
    
    return { todayNotes, weekNotes, ideasCount };
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      importNotes(file);
      event.target.value = ''; // Reset input
    }
  };

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };

  const handleSaveApiKey = () => {
    if (apiKey.trim()) {
      localStorage.setItem('personaljarvis_openai_api_key', apiKey.trim());
      setApiKeyMessage('API key saved!');
      updateApiKeyStatus(); // Update status immediately
      setTimeout(() => setApiKeyMessage(''), 3000);
    }
  };

  const handleClearApiKey = () => {
    localStorage.removeItem('personaljarvis_openai_api_key');
    setApiKey('');
    setApiKeyMessage('API key cleared!');
    updateApiKeyStatus(); // Update status immediately
    setTimeout(() => setApiKeyMessage(''), 3000);
  };

  const handleTestAI = async () => {
    const { key: savedKey } = getActiveApiKey();
    
    if (!savedKey) {
      alert('No API key found. Please save an API key first.');
      return;
    }

    setIsTestingAI(true);
    
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${savedKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'user',
              content: 'Say hello and introduce yourself as PersonalJarvis AI assistant in one short sentence.'
            }
          ],
          max_tokens: 50,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API call failed with status ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.choices?.[0]?.message?.content || 'No response received';
      
      alert(`✅ AI Connection Successful!\n\n${aiResponse}`);
      
    } catch (error) {
      console.error('AI test failed:', error);
      alert(`❌ API connection failed\n\nError: ${error.message}`);
    } finally {
      setIsTestingAI(false);
    }
  };

  const handleImproveNote = async (note: any) => {
    const { key: savedKey } = getActiveApiKey();
    
    if (!savedKey) {
      alert('No API key found. Please save an API key in settings first.');
      return;
    }

    setImprovingNoteId(note.id);
    
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${savedKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'user',
              content: `Make this note clearer and more organized:\n\n${note.content}`
            }
          ],
          max_tokens: 200,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API call failed with status ${response.status}`);
      }

      const data = await response.json();
      const improvedContent = data.choices?.[0]?.message?.content || note.content;
      
      // Update the note in localStorage
      const success = await updateNote(note.id, { content: improvedContent });
      
      if (!success) {
        throw new Error('Failed to update note in localStorage');
      }

      console.log('✅ Note improved successfully');
      
    } catch (error) {
      console.error('Note improvement failed:', error);
      alert(`❌ Failed to improve note\n\nError: ${error.message}`);
    } finally {
      setImprovingNoteId(null);
    }
  };

  const themeClasses = isDarkMode
    ? 'bg-black text-white'
    : 'bg-[#fafafa] text-[#1a1a1a]';

  const cardClasses = isDarkMode
    ? 'bg-[#374151] border-[#8b5cf6] hover:border-[#fbbf24] hover:shadow-lg hover:shadow-purple-500/20'
    : 'bg-[#f3f4f6] border-gray-200 hover:border-[#8b5cf6] hover:shadow-lg hover:shadow-purple-500/20';

  const buttonClasses = isDarkMode
    ? 'bg-[#fbbf24] hover:bg-[#f59e0b] text-black transform hover:scale-105 active:scale-95'
    : 'bg-[#8b5cf6] hover:bg-[#7c3aed] text-white transform hover:scale-105 active:scale-95';

  const submitButtonClasses = isSaving
    ? 'bg-gray-400 cursor-not-allowed'
    : 'bg-purple-600 hover:bg-purple-700 transform hover:scale-105 active:scale-95';

  const voiceButtonClasses = isDarkMode
    ? `w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-lg transform ${
        isVoiceActive ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' : 'bg-[#fbbf24] hover:bg-[#f59e0b] text-black'
      }`
    : `w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-lg transform ${
        isVoiceActive ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' : 'bg-[#8b5cf6] hover:bg-[#7c3aed] text-white'
      }`;

  // Show loading screen while environment is being configured
  if (envLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-all duration-500 px-4 ${themeClasses}`}>
        <div className="text-center">
          <div className="w-12 h-12 md:w-16 md:h-16 mx-auto mb-4 bg-gradient-to-r from-[#8b5cf6] to-[#fbbf24] rounded-full animate-spin"></div>
          <h2 className="text-lg md:text-xl font-semibold mb-2">Initializing PersonalJarvis</h2>
          <p className="text-sm md:text-base opacity-70">Setting up your AI assistant...</p>
        </div>
      </div>
    );
  }


  // Show warning if environment has errors but allow continued use
  if (envHasErrors && config) {
    console.warn('⚠️ PersonalJarvis is running with environment configuration issues. Some features may not work properly.');
  }

  return (
    <div className={`min-h-screen transition-all duration-500 ${themeClasses}`}>
      {/* Mobile Header */}
      <div className={`md:hidden fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isDarkMode 
          ? 'bg-gray-900/95 backdrop-blur-sm border-b border-gray-700' 
          : 'bg-white/95 backdrop-blur-sm border-b border-gray-200'
      }`}>
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-lg font-bold bg-gradient-to-r from-[#8b5cf6] to-[#fbbf24] bg-clip-text text-transparent">
            PersonalJarvis
          </h1>
          <div className="flex items-center gap-2">
            {/* Theme Toggle - Mobile */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-lg transition-all duration-300 ${
                isDarkMode 
                  ? 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900'
              }`}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className={`p-2 rounded-lg transition-all duration-300 ${
                isDarkMode 
                  ? 'text-gray-300 hover:text-white hover:bg-gray-800' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              ☰
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Sidebar */}
      <div className={`hidden md:block fixed left-0 top-0 h-full w-16 z-40 transition-all duration-300 ${
        isDarkMode 
          ? 'bg-gray-900 border-r border-gray-700' 
          : 'bg-gray-50 border-r border-gray-200'
      }`}>
        <div className="flex flex-col items-center py-6 gap-4">
          {/* Settings Button */}
          <button 
            onClick={() => setShowSettings(!showSettings)} 
            className={`p-3 rounded-xl transition-all duration-300 transform hover:scale-110 active:scale-95 shadow-lg ${
              showSettings 
                ? (isDarkMode ? 'bg-purple-600 text-white' : 'bg-purple-500 text-white')
                : (isDarkMode 
                    ? 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white' 
                    : 'bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  )
            }`}
            title="Settings"
          >
            ⚙️
          </button>

          {/* Test AI Button */}
          <button
            onClick={handleTestAI}
            disabled={isTestingAI}
            className={`p-3 rounded-xl transition-all duration-300 transform hover:scale-110 active:scale-95 shadow-lg ${
              isTestingAI 
                ? 'bg-gray-400 text-white cursor-not-allowed' 
                : (isDarkMode
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                  )
            }`}
            title="Test AI Connection"
          >
            {isTestingAI ? '⏳' : '🤖'}
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className={`p-3 rounded-xl transition-all duration-300 transform hover:scale-110 active:scale-95 shadow-lg ${buttonClasses}`}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {showMobileMenu && (
        <div className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-50">
          <div className={`absolute right-0 top-0 h-full w-64 transition-all duration-300 ${
            isDarkMode ? 'bg-gray-900' : 'bg-white'
          } shadow-xl`}>
            <div className="p-6 pt-20">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-semibold">Menu</h2>
                <button
                  onClick={() => setShowMobileMenu(false)}
                  className={`p-2 rounded-lg ${
                    isDarkMode 
                      ? 'text-gray-300 hover:text-white hover:bg-gray-800' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4">
                <button
                  onClick={() => {
                    setShowSettings(true);
                    setShowMobileMenu(false);
                  }}
                  className={`w-full p-3 rounded-lg text-left transition-colors ${
                    isDarkMode 
                      ? 'bg-gray-800 hover:bg-gray-700 text-white' 
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                  }`}
                >
                  ⚙️ Settings
                </button>
                
                <button
                  onClick={() => {
                    handleTestAI();
                    setShowMobileMenu(false);
                  }}
                  disabled={isTestingAI}
                  className={`w-full p-3 rounded-lg text-left transition-colors ${
                    isTestingAI 
                      ? 'bg-gray-400 text-white cursor-not-allowed' 
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  🤖 {isTestingAI ? 'Testing AI...' : 'Test AI'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="md:ml-16 pt-16 md:pt-0">
        {/* Success Confirmation */}
        {showConfirmation && (
          <div className="fixed top-20 md:top-6 left-1/2 transform -translate-x-1/2 z-50 bg-green-500 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg shadow-lg flex items-center gap-2 animate-bounce text-sm md:text-base">
            <Check size={16} className="md:w-5 md:h-5" />
            <span>Note saved successfully!</span>
          </div>
        )}

        {/* Error Message */}
        {showError && (
          <div className="fixed top-20 md:top-6 left-1/2 transform -translate-x-1/2 z-50 bg-red-500 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg shadow-lg flex items-center gap-2 text-sm md:text-base">
            <span className="text-lg">⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Jarvis Voice Mode Overlay */}
        {isVoiceActive && (
          <div className={`fixed inset-0 z-40 ${isDarkMode ? 'bg-black' : 'bg-white'} bg-opacity-90 flex items-center justify-center transition-all duration-500 px-4`}>
            <div className="text-center max-w-md mx-auto">
              {/* Glowing Pulsing Circle */}
              <div className="relative mb-6 md:mb-8">
                <div className="w-24 h-24 md:w-32 md:h-32 mx-auto bg-gradient-to-r from-[#8b5cf6] to-[#fbbf24] rounded-full animate-jarvis-pulse shadow-2xl"></div>
                <div className="absolute inset-0 w-24 h-24 md:w-32 md:h-32 mx-auto bg-gradient-to-r from-[#8b5cf6] to-[#fbbf24] rounded-full opacity-30 animate-jarvis-glow"></div>
              </div>
              
              {/* Status Text */}
              <p className={`${isDarkMode ? 'text-white' : 'text-black'} text-lg md:text-xl font-light tracking-widest opacity-80 mb-4`}>
                LISTENING...
              </p>
              
              {/* Real-time Transcript */}
              {voiceTranscript && (
                <div className={`max-w-sm md:max-w-md mx-auto p-3 md:p-4 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'} opacity-90 mb-4`}>
                  <p className={`${isDarkMode ? 'text-white' : 'text-black'} text-sm md:text-base leading-relaxed`}>
                    "{voiceTranscript}"
                  </p>
                </div>
              )}
              
              {/* Tap to stop instruction */}
              <p className={`${isDarkMode ? 'text-white' : 'text-black'} text-xs md:text-sm opacity-60`}>
                Press Escape or tap the microphone to save your note
              </p>
            </div>
          </div>
        )}

        {/* Settings Panel */}
        {showSettings && (
          <div className={`fixed top-20 md:top-6 right-4 md:right-6 w-80 max-w-[calc(100vw-2rem)] border rounded-lg shadow-lg z-50 max-h-[calc(100vh-6rem)] md:max-h-96 overflow-y-auto ${
            isDarkMode 
              ? 'bg-gray-800 border-gray-600 text-white' 
              : 'bg-white border-gray-300 text-gray-800'
          }`}>
            <div className="p-4 md:p-6">
              <h2 className="text-lg md:text-xl font-semibold mb-4">Settings</h2>
              
              <div className="space-y-4">
                {/* API Key Input */}
                <div>
                  <label htmlFor="api-key" className={`block text-sm font-medium mb-2 ${
                    isDarkMode ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    OpenAI API Key
                  </label>
                  <input
                    id="api-key"
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your OpenAI API key"
                    className={`w-full px-3 py-2 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 ${
                      isDarkMode 
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                    }`}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveApiKey}
                    className="flex-1 px-3 md:px-4 py-2 text-sm md:text-base bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Save Key
                  </button>
                  <button
                    onClick={handleClearApiKey}
                    className="flex-1 px-3 md:px-4 py-2 text-sm md:text-base bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Clear Key
                  </button>
                </div>

                {/* Status Message */}
                <div className="text-sm">
                  {apiKeyMessage && (
                    <p className="text-blue-600 mb-2">{apiKeyMessage}</p>
                  )}
                  <p className={apiKeyStatus.color}>
                    {apiKeyStatus.message}
                  </p>
                </div>

                {/* Data Management Section */}
                <div className="border-t pt-4">
                  <button
                    onClick={() => setShowDataManagement(!showDataManagement)}
                    className={`w-full text-left text-sm font-medium mb-2 transition-colors ${
                      isDarkMode 
                        ? 'text-gray-300 hover:text-white' 
                        : 'text-gray-700 hover:text-gray-900'
                    }`}
                  >
                    📊 Data Management {showDataManagement ? '▼' : '▶'}
                  </button>
                  
                  {showDataManagement && (
                    <div className="space-y-3 text-sm">
                      {/* Storage Stats */}
                      <div className={`p-3 rounded-lg ${
                        isDarkMode ? 'bg-gray-700' : 'bg-gray-50'
                      }`}>
                        <div className="space-y-1">
                          <p><strong>Total Notes:</strong> {getStorageStats().totalNotes}</p>
                          <p><strong>Storage Used:</strong> {formatFileSize(getStorageStats().storageUsed)}</p>
                          <p><strong>Storage Limit:</strong> {formatFileSize(getStorageStats().storageLimit)}</p>
                        </div>
                      </div>
                      
                      {/* Export/Import */}
                      <div className="flex gap-2">
                        <button
                          onClick={exportNotes}
                          className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-1"
                        >
                          <Download size={14} />
                          Export
                        </button>
                        <label className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-1 cursor-pointer">
                          <Upload size={14} />
                          Import
                          <input
                            type="file"
                            accept=".txt,.json"
                            onChange={handleFileImport}
                            className="hidden"
                          />
                        </label>
                      </div>
                      
                      {/* Cleanup */}
                      <button
                        onClick={() => cleanupOldNotes(30)}
                        className="w-full px-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center justify-center gap-1"
                      >
                        <Trash2 size={14} />
                        Clean Old Notes (30+ days)
                      </button>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setShowSettings(false)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="container mx-auto px-4 py-6 md:py-12 max-w-2xl">
          {/* Top Section - Welcome & Input */}
          <div className="text-center mb-8 md:mb-12">
            <h1 className="text-3xl md:text-5xl font-bold mb-3 md:mb-4 bg-gradient-to-r from-[#8b5cf6] to-[#fbbf24] bg-clip-text text-transparent">
              PersonalJarvis
            </h1>
            <p className="text-lg md:text-xl mb-6 md:mb-8 opacity-80">Your AI-Powered Note Assistant</p>
            
            {/* API Key Status */}
            <div className="mb-4 md:mb-6">
              <p className={`text-sm ${apiKeyStatus.color}`}>
                {apiKeyStatus.message}
              </p>
            </div>
            
            {/* Text Input */}
            <div className="flex flex-col md:flex-row gap-3 max-w-2xl mx-auto">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="What's on your mind today?"
                disabled={isSaving}
                className={`flex-1 px-4 md:px-6 py-3 md:py-4 text-base md:text-lg border-2 rounded-lg shadow-sm focus:outline-none focus:ring-2 transition-all duration-300 ${
                  isDarkMode 
                    ? 'bg-gray-800 border-gray-600 text-white focus:border-purple-500 focus:ring-purple-200' 
                    : 'bg-white border-gray-300 text-black focus:border-purple-500 focus:ring-purple-200'
                } ${isSaving ? 'opacity-50 cursor-not-allowed' : ''} ${
                  isDarkMode ? 'caret-white' : 'caret-black'
                }`}
              />
              <button
                onClick={handleSubmit}
                disabled={!inputText.trim() || isSaving}
                className={`px-4 md:px-6 py-3 md:py-4 font-semibold rounded-lg transition-all duration-300 ${submitButtonClasses} disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-[80px] md:min-w-[100px] text-sm md:text-base`}
              >
                {isSaving ? 'Saving...' : 'Send'}
              </button>
            </div>
          </div>

          {/* Middle Section - Notes History */}
          <div className="mb-20 md:mb-12">
            <h2 className="text-xl md:text-2xl font-semibold mb-4 md:mb-6">Recent Notes</h2>
            <div className="flex flex-col md:flex-row gap-3 mb-4 md:mb-6">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes..."
                  className={`w-full pl-10 pr-4 py-2 md:py-3 text-base border-2 rounded-lg focus:outline-none focus:ring-2 transition-all duration-300 ${
                    isDarkMode 
                      ? 'bg-gray-800 border-gray-600 text-white focus:border-purple-500 focus:ring-purple-200' 
                      : 'bg-white border-gray-300 text-black focus:border-purple-500 focus:ring-purple-200'
                  }`}
                />
              </div>
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as any)}
                  className={`pl-10 pr-8 py-2 md:py-3 text-base border-2 rounded-lg focus:outline-none focus:ring-2 transition-all duration-300 ${
                    isDarkMode 
                      ? 'bg-gray-800 border-gray-600 text-white focus:border-purple-500 focus:ring-purple-200' 
                      : 'bg-white border-gray-300 text-black focus:border-purple-500 focus:ring-purple-200'
                  }`}
                >
                  <option value="all">All Notes</option>
                  <option value="ideas">💡 Ideas</option>
                  <option value="tasks">✅ Tasks</option>
                  <option value="thoughts">💭 Thoughts</option>
                </select>
              </div>
            </div>
            
            {notesLoading ? (
              <div className="text-center py-8">
                <div className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-4 bg-gradient-to-r from-[#8b5cf6] to-[#fbbf24] rounded-full animate-spin"></div>
                <p className="text-sm md:text-base opacity-70">Loading your notes...</p>
              </div>
            ) : notes.length === 0 ? (
              <div className="text-center py-8 md:py-12">
                <div className="animate-fade-in-gentle">
                  <p className="text-lg md:text-2xl font-light mb-6 md:mb-8 bg-gradient-to-r from-[#8b5cf6] to-[#fbbf24] bg-clip-text text-transparent">
                    What brilliant idea struck you today?
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 md:space-y-4">
                {notes.map((note) => (
                  <div
                    key={note.id}
                    onClick={() => handleNoteClick(note)}
                    className={`p-4 md:p-6 rounded-xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-[1.02] ${cardClasses}`}
                  >
                    <div className="flex items-start gap-3 md:gap-4">
                      <span className="text-xl md:text-2xl">
                        {note.category === 'ideas' ? '💡' : note.category === 'tasks' ? '✅' : '💭'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base md:text-lg mb-2">{note.title}</h3>
                        <p className="opacity-70 text-sm leading-relaxed mb-3 line-clamp-2">
                          {note.content}
                        </p>
                        <div className="flex items-center gap-2 text-xs opacity-50">
                          <span>{formatTimestamp(note.created_at)}</span>
                          <span>•</span>
                          <span className="capitalize">{note.category}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNoteClick(note);
                        }}
                        className="px-3 py-1 text-xs bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors flex items-center gap-1"
                      >
                        <Edit3 size={12} />
                        Edit
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleImproveNote(note);
                        }}
                        disabled={improvingNoteId === note.id}
                        className={`px-3 py-1 text-xs rounded-lg transition-colors ${
                          improvingNoteId === note.id
                            ? 'bg-gray-400 text-white cursor-not-allowed'
                            : 'bg-purple-600 hover:bg-purple-700 text-white'
                        }`}
                      >
                        {improvingNoteId === note.id ? 'Improving...' : 'Improve Note'}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNote(note.id);
                        }}
                        className="px-3 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-1"
                      >
                        <Trash2 size={12} />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
      </div>

        {/* Bottom Section - Voice Input (Fixed Position) */}
        {!isVoiceActive && (
          <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 md:ml-8">
            <div className="text-center">
              <button
                onClick={handleVoiceInput}
                disabled={isSaving}
                className={`${voiceButtonClasses} ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Mic size={24} className="md:w-8 md:h-8" />
              </button>
              <p className="text-xs md:text-sm mt-2 md:mt-3 opacity-60">
                {isSaving ? 'Saving...' : 'Tap to speak'}
              </p>
            </div>
          </div>
        )}

      {/* Edit Note Modal */}
      {editingNote && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto ${
            isDarkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-800'
          }`}>
            <div className="p-4 md:p-6">
              <h2 className="text-lg md:text-xl font-semibold mb-4">Edit Note</h2>
              
              <div className="space-y-4">
                {/* Title Input */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    isDarkMode ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Title
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className={`w-full px-3 py-2 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 ${
                      isDarkMode 
                        ? 'bg-gray-700 border-gray-600 text-white' 
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  />
                </div>
                
                {/* Category Select */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    isDarkMode ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as any)}
                    className={`w-full px-3 py-2 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 ${
                      isDarkMode 
                        ? 'bg-gray-700 border-gray-600 text-white' 
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  >
                    <option value="thoughts">💭 Thoughts</option>
                    <option value="ideas">💡 Ideas</option>
                    <option value="tasks">✅ Tasks</option>
                  </select>
                </div>
                
                {/* Content Textarea */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    isDarkMode ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Content
                  </label>
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={6}
                    className={`w-full px-3 py-2 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 resize-vertical ${
                      isDarkMode 
                        ? 'bg-gray-700 border-gray-600 text-white' 
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  />
                </div>
              </div>
              
              <div className="flex flex-col md:flex-row gap-3 mt-6">
                <button
                  onClick={handleSaveEdit}
                  disabled={!editTitle.trim() || !editContent.trim()}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Save Changes
                </button>
                <button
                  onClick={handleCancelEdit}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                    isDarkMode 
                      ? 'bg-gray-600 text-white hover:bg-gray-700' 
                      : 'bg-gray-600 text-white hover:bg-gray-700'
                  }`}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

// Extend Window interface for Speech Recognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default App;