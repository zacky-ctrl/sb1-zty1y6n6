/**
 * React Hook for OpenAI API Key Management
 * Handles hybrid API key management with localStorage and environment fallback
 */

import { useState, useEffect } from 'react';
import { getEnvironmentConfig } from '../config/environment';

const OPENAI_API_KEY_STORAGE_KEY = 'personaljarvis_openai_api_key';

export interface OpenAIConfig {
  apiKey: string;
  isPersonalKey: boolean;
  hasValidKey: boolean;
}

export function useOpenAI() {
  const [config, setConfig] = useState<OpenAIConfig>({
    apiKey: '',
    isPersonalKey: false,
    hasValidKey: false,
  });

  /**
   * Get the active OpenAI API key
   * Priority: localStorage > environment variable
   */
  const getActiveApiKey = (): OpenAIConfig => {
    // Check for personal API key in localStorage
    const personalKey = localStorage.getItem(OPENAI_API_KEY_STORAGE_KEY);
    
    if (personalKey && personalKey.trim()) {
      return {
        apiKey: personalKey.trim(),
        isPersonalKey: true,
        hasValidKey: true,
      };
    }

    // Fall back to environment variable
    const envConfig = getEnvironmentConfig();
    const envKey = envConfig.openai.apiKey;

    return {
      apiKey: envKey,
      isPersonalKey: false,
      hasValidKey: Boolean(envKey && envKey.trim()),
    };
  };

  /**
   * Save personal API key to localStorage
   */
  const savePersonalApiKey = (apiKey: string): void => {
    const trimmedKey = apiKey.trim();
    
    if (trimmedKey) {
      localStorage.setItem(OPENAI_API_KEY_STORAGE_KEY, trimmedKey);
      console.log('✅ Personal OpenAI API key saved to localStorage');
    } else {
      localStorage.removeItem(OPENAI_API_KEY_STORAGE_KEY);
      console.log('🗑️ Personal OpenAI API key removed from localStorage');
    }

    // Update config
    setConfig(getActiveApiKey());
  };

  /**
   * Remove personal API key from localStorage
   */
  const removePersonalApiKey = (): void => {
    localStorage.removeItem(OPENAI_API_KEY_STORAGE_KEY);
    console.log('🗑️ Personal OpenAI API key removed from localStorage');
    setConfig(getActiveApiKey());
  };

  /**
   * Get API key status message
   */
  const getStatusMessage = (): string => {
    if (!config.hasValidKey) {
      return 'No API key configured';
    }
    
    return config.isPersonalKey ? 'Using personal API key' : 'Using default API key';
  };

  /**
   * Get API key status color
   */
  const getStatusColor = (): string => {
    if (!config.hasValidKey) {
      return 'text-red-500';
    }
    
    return config.isPersonalKey ? 'text-green-500' : 'text-blue-500';
  };

  /**
   * Make OpenAI API call with proper key management
   */
  const makeOpenAICall = async (endpoint: string, data: any): Promise<Response> => {
    const activeConfig = getActiveApiKey();
    
    if (!activeConfig.hasValidKey) {
      throw new Error('No OpenAI API key configured. Please add your API key in settings.');
    }

    const response = await fetch(`https://api.openai.com/v1/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${activeConfig.apiKey}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      throw new Error(error.error?.message || 'OpenAI API call failed');
    }

    return response;
  };

  // Initialize config on mount
  useEffect(() => {
    setConfig(getActiveApiKey());
  }, []);

  return {
    config,
    savePersonalApiKey,
    removePersonalApiKey,
    getStatusMessage,
    getStatusColor,
    makeOpenAICall,
    refreshConfig: () => setConfig(getActiveApiKey()),
  };
}