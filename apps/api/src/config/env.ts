import { parseLogLevel, type LogLevel } from '@expo-58sdk-template/logging';
import { loadOAuth2Config, type OAuth2Config } from 'oauth2';

export interface ApiConfig {
  environment: string;
  logLevel: LogLevel;
  host: string;
  port: number;
  databaseUrl?: string;
  corsOrigin: string;
  oauth2: OAuth2Config;
}

const DEFAULT_HOST = '0.0.0.0';
const DEFAULT_PORT = 4200;
const DEFAULT_CORS_ORIGIN = 'http://localhost:8081';

function parsePort(value: string | undefined) {
  if (value === undefined || value.trim() === '') {
    return DEFAULT_PORT;
  }

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  return port;
}

export function loadConfig(
  environment: NodeJS.ProcessEnv = process.env,
): ApiConfig {
  const runtimeEnvironment = environment.NODE_ENV ?? 'development';

  return {
    environment: runtimeEnvironment,
    logLevel: parseLogLevel(
      environment.LOG_LEVEL,
      runtimeEnvironment === 'production' ? 'info' : 'debug',
    ),
    host: environment.HOST?.trim() || DEFAULT_HOST,
    port: parsePort(environment.PORT),
    databaseUrl: environment.DATABASE_URL?.trim() || undefined,
    corsOrigin: environment.CORS_ORIGIN?.trim() || DEFAULT_CORS_ORIGIN,
    oauth2: loadOAuth2Config(environment),
  };
}
