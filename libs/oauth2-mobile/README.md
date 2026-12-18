# OAuth2 mobile integration

This package contains the Expo client-side OAuth2/OIDC integration used by
`apps/mobile`: authorization-code flow with PKCE, provider discovery, token
refresh, native secure storage, authenticated API requests, and the auth
context. It is separate from [`oauth2`](../oauth2/README.md), which provides
the Express resource-server and web-session integration.

## Setup

Add `oauth2-mobile` to the Expo workspace and configure the app-specific
services once during startup. The getters defer URL validation until the
library needs each service; inject the app logger and cache cleanup so auth
events keep using the app's logging and session-isolation behavior.

```tsx
import {
  configureOAuth2Mobile,
  OAuth2AuthProvider,
} from 'oauth2-mobile';

configureOAuth2Mobile({
  getBackendUrl,
  getIdentityProviderUrl,
  logger: { debug: logDebug, info: logInfo, warn: logWarn, error: logError },
  clearPersistedQueryCache,
});

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <OAuth2AuthProvider>{children}</OAuth2AuthProvider>;
}
```

In this repository, [`features/auth/setup.ts`](../../apps/mobile/features/auth/setup.ts)
provides this wiring, and Expo Router routes render the provider around the
application.

## Expo environment

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_IDP_URL` | OAuth2/OIDC issuer; required by the app. |
| `EXPO_PUBLIC_API_URL` | API base URL; required by the app. |
| `EXPO_PUBLIC_OAUTH_CLIENT_ID` | Public OAuth client ID. |
| `EXPO_PUBLIC_OAUTH_AUDIENCE` | Optional API audience; defaults to `<issuer>/resources/api`. |
| `EXPO_PUBLIC_OAUTH_SCOPES` | Optional space- or comma-separated scopes. The package always adds `offline_access`. |
| `EXPO_PUBLIC_OAUTH_SCHEME` | App redirect scheme; defaults to the Expo-configured scheme, then `expo-58sdk-template`. |
| `EXPO_PUBLIC_OAUTH_POST_LOGOUT_REDIRECT_URI` | Optional provider logout redirect override. |

The mobile app uses PKCE with `S256`; no client secret belongs in Expo config.
Native refresh tokens are persisted with `expo-secure-store`. On web, the
library uses the API's `HttpOnly` cookie session endpoints instead of storing
tokens in browser storage.

Native authorization-code exchanges use React Native's `XMLHttpRequest`
networking path instead of Expo SDK 58's default `expo/fetch` transport, and
omit browser-session cookies. Web exchanges retain the global fetch transport
and API cookie session.

Authorization-code exchanges have a 15-second deadline, including response
body reads. A stalled exchange returns to the account screen with an error so
the user can start a fresh sign-in; authorization codes are not automatically
retried. Callback routes also return to the account screen when setup fails or
no sign-in attempt remains (for example, after the app restarts).

Keep app-specific screens, translations, and Expo Router callback routes in
the application. Import auth functionality from `oauth2-mobile` for new code;
the existing `apps/mobile/features/auth` modules are compatibility re-exports.
