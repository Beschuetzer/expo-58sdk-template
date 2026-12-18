import 'express-oauth2-jwt-bearer';

export { loadOAuth2Config, type OAuth2Config } from './config';
export {
  createOAuth2Middleware,
  requireOAuthScopes,
  type AuthMiddleware,
  type OAuth2Logger,
} from './middleware';
export { createOAuth2Router, type OAuth2RouterOptions } from './router';
