import express, { type Request, type Response, type Router } from 'express';

import type { OAuth2Config } from './config';
import type { OAuth2Logger } from './middleware';

export type OAuth2RouterOptions = {
  config: OAuth2Config;
  environment: string;
  logger: OAuth2Logger;
};

const ACCESS_COOKIE_NAME = 'bff_access_token';
const REFRESH_COOKIE_NAME = 'bff_refresh_token';

function getRequestId(response: Response) {
  const requestId = response.locals.requestId as unknown;
  return typeof requestId === 'string' ? requestId : undefined;
}

function readCookie(request: Request, name: string) {
  return request.headers.cookie
    ?.split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function cookieFlags(environment: string) {
  return `HttpOnly; Path=/; SameSite=Lax${environment === 'production' ? '; Secure' : ''}`;
}

function getRequestBody(request: Request): Record<string, unknown> {
  const body: unknown = request.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {};
  return body as Record<string, unknown>;
}

async function exchangeBffCode(
  request: Request,
  response: Response,
  options: OAuth2RouterOptions,
) {
  const { config, logger } = options;
  const issuer = config.issuerBaseUrl;
  if (!issuer) {
    logger.warn('oauth_token_exchange_unavailable', {
      requestId: getRequestId(response),
    });
    response.status(503).json({
      message: 'OAuth2 authentication is not configured.',
      status: 'auth_not_configured',
    });
    return;
  }

  const {
    code,
    code_verifier: codeVerifier,
    redirect_uri: redirectUri,
  } = getRequestBody(request);
  if (
    typeof code !== 'string' ||
    typeof codeVerifier !== 'string' ||
    typeof redirectUri !== 'string'
  ) {
    response.status(400).json({
      message: 'code, code_verifier, and redirect_uri are required.',
      status: 'invalid_request',
    });
    return;
  }

  const tokenResponse = await fetch(`${issuer}/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.clientId,
      code,
      code_verifier: codeVerifier,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    }),
  });
  const token = (await tokenResponse.json()) as Record<string, unknown>;
  if (!tokenResponse.ok || typeof token.access_token !== 'string') {
    logger.warn('oauth_token_exchange_failed', {
      requestId: getRequestId(response),
      statusCode: tokenResponse.status,
    });
    response.status(tokenResponse.status).json(token);
    return;
  }

  logger.info('oauth_token_exchange_succeeded', {
    requestId: getRequestId(response),
  });
  response.setHeader('Set-Cookie', [
    `${ACCESS_COOKIE_NAME}=${encodeURIComponent(token.access_token)}; ${cookieFlags(options.environment)}`,
    ...(typeof token.refresh_token === 'string'
      ? [
          `${REFRESH_COOKIE_NAME}=${encodeURIComponent(token.refresh_token)}; ${cookieFlags(options.environment)}`,
        ]
      : []),
  ]);
  response.json({
    expires_in: token.expires_in,
    id_token: token.id_token,
    scope: token.scope,
    token_type: token.token_type,
  });
}

async function refreshBffSession(
  request: Request,
  response: Response,
  options: OAuth2RouterOptions,
) {
  const { config, logger } = options;
  const issuer = config.issuerBaseUrl;
  const refreshToken = readCookie(request, REFRESH_COOKIE_NAME);
  if (!issuer || !refreshToken) {
    logger.debug('oauth_refresh_rejected_missing_session', {
      requestId: getRequestId(response),
    });
    response.status(401).json({
      message: 'A refresh session is required.',
      status: 'invalid_grant',
    });
    return;
  }

  const tokenResponse = await fetch(`${issuer}/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.clientId,
      grant_type: 'refresh_token',
      refresh_token: decodeURIComponent(refreshToken),
    }),
  });
  const token = (await tokenResponse.json()) as Record<string, unknown>;
  if (
    !tokenResponse.ok ||
    typeof token.access_token !== 'string' ||
    typeof token.refresh_token !== 'string'
  ) {
    logger.warn('oauth_refresh_failed', {
      requestId: getRequestId(response),
      statusCode: tokenResponse.status,
    });
    response.status(tokenResponse.status).json(token);
    return;
  }

  logger.info('oauth_refresh_succeeded', {
    requestId: getRequestId(response),
  });
  response.setHeader('Set-Cookie', [
    `${ACCESS_COOKIE_NAME}=${encodeURIComponent(token.access_token)}; ${cookieFlags(options.environment)}`,
    `${REFRESH_COOKIE_NAME}=${encodeURIComponent(token.refresh_token)}; ${cookieFlags(options.environment)}`,
  ]);
  response.json({
    expires_in: token.expires_in,
    id_token: token.id_token,
    scope: token.scope,
    token_type: token.token_type,
  });
}

function clearBffSession(
  _request: Request,
  response: Response,
  options: OAuth2RouterOptions,
) {
  options.logger.debug('oauth_session_cleared', {
    requestId: getRequestId(response),
  });
  response.setHeader('Set-Cookie', [
    `${ACCESS_COOKIE_NAME}=; Max-Age=0; ${cookieFlags(options.environment)}`,
    `${REFRESH_COOKIE_NAME}=; Max-Age=0; ${cookieFlags(options.environment)}`,
  ]);
  response.status(204).end();
}

export function createOAuth2Router(options: OAuth2RouterOptions): Router {
  const router = express.Router();
  router.use(express.urlencoded({ extended: false }));
  router.post('/token', (request, response, next) => {
    exchangeBffCode(request, response, options).catch(next);
  });
  router.post('/refresh', (request, response, next) => {
    refreshBffSession(request, response, options).catch(next);
  });
  router.post('/logout', (request, response) => {
    clearBffSession(request, response, options);
  });
  return router;
}
