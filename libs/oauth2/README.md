# OAuth2 API integration

This package contains the API-side OAuth2/OIDC integration: environment
configuration, bearer-token validation, scope checks, and the cookie-backed
web session endpoints. The API remains a resource server; the external
identity provider handles sign-in and token issuance.

## API setup

Add `oauth2` as a workspace dependency and load its configuration with the rest
of the API environment:

```ts
import {
  createOAuth2Middleware,
  createOAuth2Router,
  loadOAuth2Config,
} from 'oauth2';

const oauth2Config = loadOAuth2Config(process.env);
const logger = { debug: logDebug, info: logInfo, warn: logWarn };

app.use(
  '/auth',
  createOAuth2Router({
    config: oauth2Config,
    environment: process.env.NODE_ENV ?? 'development',
    logger,
  }),
);
app.use('/api', createOAuth2Middleware(oauth2Config, logger), apiRouter);
```

`createOAuth2Router` provides `POST /token`, `POST /refresh`, and
`POST /logout` for the mobile app's web platform. Tokens are held in `HttpOnly`
cookies; production cookies also use `Secure`. The API can expose a protected
`GET /auth/session` route using the same middleware to check the cookie-backed
session.

## Configuration

| Variable | Purpose |
| --- | --- |
| `AUTH_ISSUER_BASE_URL` | OAuth2/OIDC issuer base URL; required for protected API routes and web token exchange. |
| `AUTH_AUDIENCE` | Expected audience for access tokens; required for protected routes. |
| `AUTH_CLIENT_ID` | Public OAuth client ID used by the web code-exchange proxy. Defaults to `mobile-development-client`. |
| `AUTH_REQUIRED_SCOPES` | Optional space- or comma-separated scopes required by every authenticated API request. |

Protected requests fail closed if the issuer or audience is not configured.
Feature-specific scopes can be required with `requireOAuthScopes` at route
registration. Never add client secrets or password/token fallbacks to the API.

## Mobile companion

The Expo client integration is in [`libs/oauth2-mobile`](../oauth2-mobile/README.md).
It uses authorization-code flow with PKCE and supports native secure storage
and the API's cookie-backed web session.
