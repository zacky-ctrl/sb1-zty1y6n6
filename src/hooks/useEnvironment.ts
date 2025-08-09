/**
 * React Hook for Environment Configuration
 * Provides easy access to environment variables and configuration
 */

import { useState, useEffect } from 'react';
import { getEnvironmentConfig, validateEnvironmentVariables, type EnvironmentConfig } from '../config/environment';
import { displayEnvironmentError } from '../utils/errorHandler';

export function useEnvironment() {
  const [config, setConfig] = useState<EnvironmentConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasErrors, setHasErrors] = useState(false);

  useEffect(() => {
    try {
      console.log('🔧 Initializing PersonalJarvis environment configuration...');
      
      // Validate environment variables
      const validation = validateEnvironmentVariables();
      
      if (!validation.isValid) {
        console.error('❌ Environment validation failed');
        setHasErrors(true);
        displayEnvironmentError(validation.errors);
      } else {
        console.log('✅ Environment validation passed');
        setHasErrors(false);
      }
      
      // Load configuration
      const environmentConfig = getEnvironmentConfig();
      setConfig(environmentConfig);
      
      // Log configuration summary (without sensitive data)
      console.log('📋 PersonalJarvis Configuration Summary:', {
        app: environmentConfig.app,
        api: environmentConfig.api,
        features: environmentConfig.features,
        supabase: {
          url: environmentConfig.supabase.url ? '✅ Configured' : '❌ Missing',
          anonKey: environmentConfig.supabase.anonKey ? '✅ Configured' : '❌ Missing',
        },
      });
      
    } catch (error) {
      console.error('❌ Failed to initialize environment configuration:', error);
      setHasErrors(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    config,
    isLoading,
    hasErrors,
    isReady: !isLoading && !hasErrors && config !== null,
  };
}