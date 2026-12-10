export interface OAuth2Config {
  clientId: string;
  issuerBaseUrl?: string;
  audience?: string;
  requiredScopes: string[];
}

const DEFAULT_OAUTH_CLIENT_ID = 'mobile-development-client';

export function loadOAuth2Config(
  environment: Record<string, string | undefined>,
): OAuth2Config {
  const requiredScopes = (environment.AUTH_REQUIRED_SCOPES ?? '')
    .split(/[ ,]+/)
    .map((scope) => scope.trim())
    .filter(Boolean);

  return {
    clientId: environment.AUTH_CLIENT_ID?.trim() || DEFAULT_OAUTH_CLIENT_ID,
    issuerBaseUrl:
      environment.AUTH_ISSUER_BASE_URL?.trim().replace(/\/+$/, '') || undefined,
    audience: environment.AUTH_AUDIENCE?.trim() || undefined,
    requiredScopes,
  };
}
