import express, { type ErrorRequestHandler, type Express } from 'express';
import { randomUUID } from 'node:crypto';
import {
  createOAuth2Middleware,
  createOAuth2Router,
  type AuthMiddleware,
  type OAuth2Logger,
} from 'oauth2';

import { loadConfig, type ApiConfig } from './config/env';
import {
  configureApiLogging,
  logDebug,
  logError,
  logInfo,
  logWarn,
} from './logging';
import { createHealthRoute, type DatabaseHealth } from './routes/health';
import { meRoute } from './routes/me';
import { createMobileLogsRouter } from './routes/mobileLogs';

export type CreateAppOptions = {
  authMiddleware?: AuthMiddleware;
  databaseHealth?: DatabaseHealth;
};

const oauth2Logger: OAuth2Logger = {
  debug: logDebug,
  info: logInfo,
  warn: logWarn,
};

export function createApp(
  config: ApiConfig = loadConfig(),
  options: CreateAppOptions = {},
): Express {
  configureApiLogging(config.logLevel);
  const app = express();
  const authMiddleware =
    options.authMiddleware ??
    createOAuth2Middleware(config.oauth2, oauth2Logger);

  app.disable('x-powered-by');
  app.use((request, response, next) => {
    const incomingRequestId = request.header('x-request-id');
    const requestId =
      incomingRequestId && /^[A-Za-z0-9._-]{1,128}$/.test(incomingRequestId)
        ? incomingRequestId
        : randomUUID();
    const startedAt = Date.now();

    response.locals.requestId = requestId;
    response.setHeader('X-Request-ID', requestId);
    logDebug('http_request_started', {
      method: request.method,
      requestId,
    });
    response.on('finish', () => {
      logInfo('http_request', {
        durationMs: Date.now() - startedAt,
        method: request.method,
        route: request.route
          ? `${request.baseUrl}${String(request.route.path)}`
          : 'unmatched',
        requestId,
        statusCode: response.statusCode,
      });
    });
    next();
  });
  app.use((request, response, next) => {
    const origin = request.headers.origin;
    if (origin && origin !== config.corsOrigin) {
      logWarn('cors_origin_rejected', {
        method: request.method,
        requestId: response.locals.requestId,
      });
    }
    if (origin && origin === config.corsOrigin) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Access-Control-Allow-Credentials', 'true');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      response.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, PATCH, DELETE, OPTIONS',
      );
      response.setHeader('Vary', 'Origin');
    }
    if (request.method === 'OPTIONS') {
      response.status(origin === config.corsOrigin ? 204 : 403).end();
      return;
    }
    next();
  });
  app.use(express.json());
  app.get('/health', createHealthRoute(config, options.databaseHealth));
  app.use(
    '/auth',
    createOAuth2Router({
      config: config.oauth2,
      environment: config.environment,
      logger: oauth2Logger,
    }),
  );
  app.get('/auth/session', authMiddleware, (_request, response) => {
    response.status(204).end();
  });
  app.use(
    '/api/v1',
    authMiddleware,
    ...(config.environment === 'development' ? [createMobileLogsRouter()] : []),
  );
  app.get('/api/v1/me', authMiddleware, meRoute);

  app.use((request, response) => {
    logDebug('http_route_not_found', {
      method: request.method,
      requestId: response.locals.requestId,
    });
    response.status(404).json({
      message: 'Try GET /health',
      status: 'not_found',
      requestId: response.locals.requestId,
    });
  });

  const errorHandler: ErrorRequestHandler = (
    error,
    request,
    response,
    _next,
  ) => {
    const statusCode =
      typeof error?.statusCode === 'number'
        ? error.statusCode
        : typeof error?.status === 'number'
          ? error.status
          : 500;
    logError('http_request_error', {
      error,
      method: request.method,
      route: request.route
        ? `${request.baseUrl}${String(request.route.path)}`
        : 'unmatched',
      requestId: response.locals.requestId,
      statusCode,
    });
    response.status(statusCode).json({
      message:
        statusCode === 401
          ? 'Authentication is required.'
          : statusCode === 403
            ? 'Forbidden.'
            : statusCode >= 500
              ? 'Internal server error.'
              : 'Request failed.',
      status:
        statusCode === 401
          ? 'unauthorized'
          : statusCode === 403
            ? 'forbidden'
            : statusCode >= 500
              ? 'internal_error'
              : 'bad_request',
      requestId: response.locals.requestId,
    });
  };
  app.use(errorHandler);

  return app;
}
