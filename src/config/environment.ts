/**
 * Environment Configuration for PersonalJarvis
 * Handles environment variables validation and provides fallback configurations
 */

export interface EnvironmentConfig {
  supabase: {
    url: string;
    anonKey: string;
  };
  app: {
    name: string;
    version: string;
    environment: 'development' | 'production' | 'staging';
  };
  api: {
    timeout: number;
    maxNotesLimit: number;
  };
  features: {
    voiceRecognition: boolean;
    darkMode: boolean;
    analytics: boolean;
  };
  openai: {
    apiKey: string;
  };
}

/**
 * Default fallback configuration
 */
const DEFAULT_CONFIG: EnvironmentConfig = {
  supabase: {
    url: '',
    anonKey: '',
  },
  app: {
    name: 'PersonalJarvis',
    version: '1.0.0',
    environment: 'development',
  },
  api: {
    timeout: 10000,
    maxNotesLimit: 1000,
  },
  features: {
    voiceRecognition: true,
    darkMode: true,
    analytics: false,
  },
  openai: {
    apiKey: '',
  },
};

/**
 * Validates required environment variables
 */
export function validateEnvironmentVariables(): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check required Supabase variables
  if (!import.meta.env.VITE_SUPABASE_URL) {
    errors.push('VITE_SUPABASE_URL is required but not set');
  } else if (import.meta.env.VITE_SUPABASE_URL === 'https://your-project.supabase.co') {
    warnings.push('VITE_SUPABASE_URL appears to be using placeholder value');
  }

  if (!import.meta.env.VITE_SUPABASE_ANON_KEY) {
    errors.push('VITE_SUPABASE_ANON_KEY is required but not set');
  } else if (import.meta.env.VITE_SUPABASE_ANON_KEY === 'your-anon-key-here') {
    warnings.push('VITE_SUPABASE_ANON_KEY appears to be using placeholder value');
  }

  // Check environment validity
  const environment = import.meta.env.VITE_ENVIRONMENT;
  if (environment && !['development', 'production', 'staging'].includes(environment)) {
    warnings.push(`Invalid VITE_ENVIRONMENT value: ${environment}. Using 'development' as fallback.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Gets the current environment configuration
 */
export function getEnvironmentConfig(): EnvironmentConfig {
  const validation = validateEnvironmentVariables();
  
  // Log validation results
  if (validation.errors.length > 0) {
    console.error('❌ Environment Configuration Errors:');
    validation.errors.forEach(error => console.error(`  • ${error}`));
  }
  
  if (validation.warnings.length > 0) {
    console.warn('⚠️ Environment Configuration Warnings:');
    validation.warnings.forEach(warning => console.warn(`  • ${warning}`));
  }

  if (validation.isValid) {
    console.log('✅ Environment variables validated successfully');
  }

  // Parse boolean values safely
  const parseBoolean = (value: string | undefined, defaultValue: boolean): boolean => {
    if (value === undefined) return defaultValue;
    return value.toLowerCase() === 'true';
  };

  // Parse number values safely
  const parseNumber = (value: string | undefined, defaultValue: number): number => {
    if (value === undefined) return defaultValue;
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
  };

  const config: EnvironmentConfig = {
    supabase: {
      url: import.meta.env.VITE_SUPABASE_URL || DEFAULT_CONFIG.supabase.url,
      anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_CONFIG.supabase.anonKey,
    },
    app: {
      name: import.meta.env.VITE_APP_NAME || DEFAULT_CONFIG.app.name,
      version: import.meta.env.VITE_APP_VERSION || DEFAULT_CONFIG.app.version,
      environment: (import.meta.env.VITE_ENVIRONMENT as any) || DEFAULT_CONFIG.app.environment,
    },
    api: {
      timeout: parseNumber(import.meta.env.VITE_API_TIMEOUT, DEFAULT_CONFIG.api.timeout),
      maxNotesLimit: parseNumber(import.meta.env.VITE_MAX_NOTES_LIMIT, DEFAULT_CONFIG.api.maxNotesLimit),
    },
    features: {
      voiceRecognition: parseBoolean(import.meta.env.VITE_ENABLE_VOICE_RECOGNITION, DEFAULT_CONFIG.features.voiceRecognition),
      darkMode: parseBoolean(import.meta.env.VITE_ENABLE_DARK_MODE, DEFAULT_CONFIG.features.darkMode),
      analytics: parseBoolean(import.meta.env.VITE_ENABLE_ANALYTICS, DEFAULT_CONFIG.features.analytics),
    },
    openai: {
      apiKey: import.meta.env.VITE_OPENAI_API_KEY || DEFAULT_CONFIG.openai.apiKey,
    },
  };

  return config;
}

/**
 * Development-specific configuration
 */
export const developmentConfig = {
  logging: {
    level: 'debug',
    enableConsoleOutput: true,
  },
  api: {
    enableMockData: true,
    slowNetworkSimulation: false,
  },
};

/**
 * Production-specific configuration
 */
export const productionConfig = {
  logging: {
    level: 'error',
    enableConsoleOutput: false,
  },
  api: {
    enableMockData: false,
    slowNetworkSimulation: false,
  },
};

/**
 * Gets environment-specific configuration
 */
export function getEnvironmentSpecificConfig() {
  const config = getEnvironmentConfig();
  
  switch (config.app.environment) {
    case 'production':
      return productionConfig;
    case 'staging':
      return { ...developmentConfig, logging: { ...developmentConfig.logging, level: 'warn' } };
    default:
      return developmentConfig;
  }
}