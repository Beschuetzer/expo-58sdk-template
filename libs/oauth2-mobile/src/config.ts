export type OAuth2MobileLogger = {
  debug(event: string, fields?: Record<string, unknown>): void;
  info(event: string, fields?: Record<string, unknown>): void;
  warn(event: string, fields?: Record<string, unknown>): void;
  error(event: string, fields?: Record<string, unknown>): void;
};

export type OAuth2MobileRuntime = {
  getBackendUrl: () => string;
  getIdentityProviderUrl: () => string;
  logger: OAuth2MobileLogger;
  clearPersistedQueryCache: () => Promise<void>;
};

let runtime: OAuth2MobileRuntime | undefined;

export function configureOAuth2Mobile(options: OAuth2MobileRuntime) {
  if (
    typeof options.getBackendUrl !== 'function' ||
    typeof options.getIdentityProviderUrl !== 'function' ||
    typeof options.clearPersistedQueryCache !== 'function' ||
    !options.logger
  ) {
    throw new Error('Invalid oauth2-mobile runtime configuration.');
  }
  runtime = options;
}

export function getOAuth2MobileRuntime() {
  if (!runtime) {
    throw new Error(
      'oauth2-mobile is not configured. Call configureOAuth2Mobile before using its auth utilities.',
    );
  }
  return runtime;
}
