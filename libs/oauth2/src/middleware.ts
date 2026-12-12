import type { RequestHandler } from 'express';
import { auth, requiredScopes } from 'express-oauth2-jwt-bearer';

import type { OAuth2Config } from './config';

export type AuthMiddleware = RequestHandler;

export interface OAuth2Logger {
  debug(event: string, fields?: Record<string, unknown>): void;
  info(event: string, fields?: Record<string, unknown>): void;
  warn(event: string, fields?: Record<string, unknown>): void;
}

function getRequestId(response: Parameters<RequestHandler>[1]) {
  const requestId = response.locals.requestId as unknown;
  return typeof requestId === 'string' ? requestId : undefined;
}

export function requireOAuthScopes(scopes: string[]): AuthMiddleware {
  if (scopes.length === 0) {
    return (_request, _response, next) => next();
  }
  return requiredScopes(scopes);
}

export function createOAuth2Middleware(
  config: OAuth2Config,
  logger: OAuth2Logger,
): AuthMiddleware {
  const { audience, issuerBaseUrl } = config;

  if (!issuerBaseUrl || !audience) {
    return (_request, response) => {
      logger.warn('auth_not_configured', {
        requestId: getRequestId(response),
      });
      response.status(503).json({
        message:
          'OAuth2 authentication is not configured. Set AUTH_ISSUER_BASE_URL and AUTH_AUDIENCE.',
        status: 'auth_not_configured',
      });
    };
  }

  const verifier = auth({ issuerBaseURL: issuerBaseUrl, audience });
  const scopeMiddleware = config.requiredScopes.length
    ? requiredScopes(config.requiredScopes)
    : undefined;

  return (request, response, next) => {
    const cookieToken = request.headers.cookie
      ?.split(';')
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith('bff_access_token='))
      ?.slice('bff_access_token='.length);
    const hasQueryToken = typeof request.query.access_token === 'string';
    const hasBodyToken =
      typeof request.body?.access_token === 'string' &&
      request.is('application/x-www-form-urlencoded');

    logger.debug('auth_request_received', {
      hasAuthorization: Boolean(request.headers.authorization),
      hasBodyToken,
      hasQueryToken,
      hasSessionCookie: Boolean(cookieToken),
      requestId: getRequestId(response),
    });

    if (!request.headers.authorization && cookieToken) {
      request.headers.authorization = `Bearer ${decodeURIComponent(cookieToken)}`;
    }

    if (!request.headers.authorization && !hasQueryToken && !hasBodyToken) {
      logger.debug('auth_request_missing_credentials', {
        requestId: getRequestId(response),
      });
      response.status(401).json({
        message: 'Authentication is required.',
        status: 'unauthorized',
      });
      return;
    }

    verifier(request, response, (error) => {
      if (error) {
        logger.warn('auth_token_rejected', {
          errorName:
            error instanceof Error ? error.name : 'AuthenticationError',
          requestId: getRequestId(response),
        });
        next(error);
        return;
      }

      if (scopeMiddleware) {
        scopeMiddleware(request, response, next);
        return;
      }

      next();
    });
  };
}
