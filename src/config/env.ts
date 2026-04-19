export type AppEnvironment = 'development' | 'production' | 'test';

export interface EnvConfig {
  app: {
    env: AppEnvironment;
    title: string;
    apiBaseUrl: string;
    enableDebug: boolean;
    enableAnalytics: boolean;
  };
  ai: {
    defaultModel: string;
    defaultGeminiModel: string;
    defaultDeepseekModel: string;
    defaultOpenaiModel: string;
    defaultDoubaoModel: string;
    defaultNvidiaModel: string;
  };
  features: {
    healthCheck: boolean;
    resumeAssistant: boolean;
    aiOptimize: boolean;
    grammarCheck: boolean;
    coverLetter: boolean;
  };
}

function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue;
  return value === 'true';
}

function validateEnvironment(): EnvConfig {
  const env = import.meta.env;

  const appEnv = (env.VITE_APP_ENV || 'development') as AppEnvironment;
  const validEnvs: AppEnvironment[] = ['development', 'production', 'test'];
  
  if (!validEnvs.includes(appEnv)) {
    console.warn(`Invalid VITE_APP_ENV: ${appEnv}, falling back to development`);
  }

  return {
    app: {
      env: validEnvs.includes(appEnv) ? appEnv : 'development',
      title: env.VITE_APP_TITLE || 'Hajimi Resume',
      apiBaseUrl: env.VITE_API_BASE_URL || '',
      enableDebug: parseBoolean(env.VITE_ENABLE_DEBUG, appEnv === 'development'),
      enableAnalytics: parseBoolean(env.VITE_ENABLE_ANALYTICS, appEnv === 'production'),
    },
    ai: {
      defaultModel: env.VITE_AI_DEFAULT_MODEL || 'gemini',
      defaultGeminiModel: env.VITE_AI_DEFAULT_GEMINI_MODEL || 'gemini-flash-latest',
      defaultDeepseekModel: env.VITE_AI_DEFAULT_DEEPSEEK_MODEL || 'deepseek-chat',
      defaultOpenaiModel: env.VITE_AI_DEFAULT_OPENAI_MODEL || 'gpt-4o-mini',
      defaultDoubaoModel: env.VITE_AI_DEFAULT_DOUBAO_MODEL || '',
      defaultNvidiaModel: env.VITE_AI_DEFAULT_NVIDIA_MODEL || 'meta/llama-3.3-70b-instruct',
    },
    features: {
      healthCheck: parseBoolean(env.VITE_ENABLE_FEATURE_HEALTH_CHECK, true),
      resumeAssistant: parseBoolean(env.VITE_ENABLE_FEATURE_RESUME_ASSISTANT, true),
      aiOptimize: parseBoolean(env.VITE_ENABLE_FEATURE_AI_OPTIMIZE, true),
      grammarCheck: parseBoolean(env.VITE_ENABLE_FEATURE_GRAMMAR_CHECK, true),
      coverLetter: parseBoolean(env.VITE_ENABLE_FEATURE_COVER_LETTER, true),
    },
  };
}

export const env = validateEnvironment();

export const isDevelopment = env.app.env === 'development';
export const isProduction = env.app.env === 'production';
export const isTest = env.app.env === 'test';

export function getEnvVar(key: string): string | undefined {
  return import.meta.env[key];
}

export function requireEnvVar(key: string): string {
  const value = import.meta.env[key];
  if (value === undefined || value === '') {
    throw new Error(`Required environment variable ${key} is not defined`);
  }
  return value;
}
