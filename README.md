## Expo 58 Aspire Starter Monorepo

A neutral Expo SDK 58 starter shell orchestrated by a C# Aspire 17 AppHost, with a minimal Node.js backend and a local OIDC identity server for development. Deployed builds can use the hosted identity provider.

The base workspace requires Node.js `>=22.13.0 <23` and npm `>=10`. The full local Aspire stack also runs the identity server, which requires Node.js `>=22.20.0`; use `>=22.20.0 <23` for local development.

## AI / LLM onboarding

This repository is intentionally structured for AI-assisted development and extension. The most important repo rules are:

- The mobile app must remain internationalized. All visible user text goes through the translation map in `apps/mobile/utils/i18n.tsx`.
- The mobile app supports system, light, and dark themes. New UI should be theme-aware and should not assume a single fixed color scheme.
- Shared contracts live in `libs/shared-types/src` and should be reused across apps instead of duplicated.
- The API and mobile app each have separate responsibilities and should stay decoupled from the hosted identity provider.

For detailed repo instructions, see [AGENTS.md](AGENTS.md).

## Projects

- `mobile`: Expo Router app in `apps/mobile`, using Expo SDK 58, NativeWind v4, and Gluestack UI v5.
- `api`: Express-based OAuth2 resource server in `apps/api`.
- `shared-types`: source-only TypeScript contracts in `libs/shared-types`, consumed by both apps.
- `logging`: cross-platform structured logger in `libs/logging`, consumed by both apps.
- `theme-aware-expo-58`: reusable, theme-aware mobile components in `libs/theme-aware-expo-58`, consumed by the mobile app.

The API currently exposes public `GET /health` and protected `GET /api/v1/me`
on port `4200`.

Identity-provider settings are configured centrally in `AppHost/Program.cs`
and supplied to both API and Expo. The `useLocalIdentityServer` Aspire
parameter defaults to `true`; set it to `false` to use the hosted beta identity
provider at `https://identity-beta.adammajor.com`. `USE_LOCAL_IDENTITY_SERVER`
explicitly overrides that selection, and a configured `AUTH_ISSUER_BASE_URL`
selects hosted mode when the environment override is unset. The provider
publishes discovery and JWKS metadata and handles upstream authentication
without exposing provider secrets to the mobile app.

Run `npm run dev` to start the local Aspire stack. AppHost uses the local
identity server by default unless a hosted issuer or
`USE_LOCAL_IDENTITY_SERVER=false` is configured. The login tab opens the
provider's PKCE sign-in flow on first use, stores the resulting access token in
native SecureStore, and the API validates the Bearer token with
`GET /api/v1/me`.

Native access tokens are refreshed with rotating refresh tokens stored in
SecureStore. Web builds keep both tokens behind HttpOnly cookies managed by the
API BFF, so browser JavaScript does not access token values. Refresh failure
clears the session and requires a new PKCE sign-in.

## Shared Types

Cross-application request and response contracts belong in
`libs/shared-types/src`. Export them from `libs/shared-types/src/index.ts` and
import them with `@expo-58sdk-template/shared-types` from either the API or
mobile app. Keep this library limited to platform-independent TypeScript types:
it must not import React Native, Expo, Node runtime modules, or application
implementation code.

Development typechecks resolve library source directly. Production API builds
compile the shared libraries before the API so their declaration files are
available. Add a new contract under a focused folder such as `src/lib/api`,
export it from the library entry point, then run `npm run typecheck`.

## Logging

Mobile and API logs use the reusable structured logger in `libs/logging`.
`LOG_LEVEL` controls the API, while Expo uses `EXPO_PUBLIC_LOG_LEVEL` because
only `EXPO_PUBLIC_*` variables are available in the mobile bundle. Supported
levels are `debug`, `info`, `warn`, `error`, and `silent`; the selected level
is the minimum severity emitted (for example, `warn` emits warnings and
errors). The API defaults to `debug` in development and `info` in production.
Mobile defaults to `debug` in development and `warn` in production. The
AppHost supplies both local log levels from `AppHost/Program.cs`. Production
API and EAS builds use their deployment configuration. Mobile public
environment values are included in the client bundle, so never put credentials
or other secrets in them. The logger emits structured JSON and redacts common
credential and personal-data fields. Application logs should still avoid
including request bodies, tokens, claims, or raw user identifiers.

For local development, Aspire starts Grafana with the OpenTelemetry LGTM
backend at `http://localhost:3000` (login: `admin` / `admin`). The API exports
structured logs over OTLP/HTTP only in development, and exposes an
authenticated mobile-log endpoint only in that environment. The local
identity-server exports logs to the configured OTLP endpoint; AppHost sets that
endpoint only when running the local identity-server. The mobile app queues
logs in memory and relays batches through the API, which forwards API and
mobile logs to the local OTLP receiver. This keeps the unauthenticated
collector bound to the local development environment instead of exposing it to
the LAN. Configure `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` to override the local
receiver URL. The mobile relay is enabled in development, and queued logs are
sent after authentication is available.

## Mobile Architecture

Mobile code is organized by responsibility:

- `app`: Expo Router screens and navigation composition.
- `features`: product capabilities with their API functions, query hooks, and feature tests.
- `components`: reusable UI, domain-independent hooks, and shared services.
- `libs/theme-aware-expo-58`: reusable Gluestack UI v5 components and theme
  helpers. The app's root layout connects the library providers to the saved
  theme mode and locale.
- `state`: Redux slices for client state and the shared TanStack Query client configuration.
- `utils`: cross-cutting concerns such as internationalization, theme resolution, storage, and platform helpers.

For a server-backed feature, keep the request function in
`apps/mobile/features/<feature>/api.ts`, the cache hook in
`apps/mobile/features/<feature>/hooks`, and consume the hook from a screen or
feature component. This keeps screens focused on rendering and user actions.

### Redux and TanStack Query boundaries

Redux is for client state that the application owns, such as form values,
preferences, authentication state, and UI flags. TanStack Query is for remote
server state, including request status, stale data, retries, invalidation, and
cache lifetimes. Do not copy query results into Redux; doing so creates two
sources of truth and removes much of TanStack Query's value.

The singleton QueryClient in `apps/mobile/state/queryClient.ts` persists its
cache through AsyncStorage and is mounted by `PersistQueryClientProvider` in
the root layout. Redux Persist uses the same storage mechanism for client
state, but the two persisted stores remain separate and independently
versioned.

The home screen provides a neutral landing page, and the Settings screen
demonstrates persisted app preferences. Add product-specific screens and logic
under `apps/mobile/features/<feature>` and compose navigation with Expo Router.
NativeWind scans both the app and `libs/theme-aware-expo-58/src`; import shared
UI components from `theme-aware-expo-58`.

Redux DevTools are enabled in development through
`redux-devtools-expo-dev-plugin@2.0.0`, which supports Expo SDK 58. After starting the mobile app, press `Shift+M` in the
Expo CLI and choose `Open devtools plugin - redux-devtools-expo-dev-plugin`.
The enhancer is disabled in production builds.

### Lists

`@shopify/flash-list` is already installed for data-driven screens. Use it
for data-driven lists, provide a stable `keyExtractor`, and set an
`estimatedItemSize`. Prefer the shared theme-aware primitives for list rows so
light and dark mode behavior stays consistent across screens.

## Local Development

The separately maintained identity server is included at
`apps\identity-server` as a Git submodule. A recursive clone initializes it
immediately:

```powershell
git clone --recurse-submodules <template-repo-url>
```

With a plain clone, `npm run init` initializes the pinned submodule before
starting the project setup prompts. If you only want to initialize the
submodule without running the project initializer, use:

```powershell
git submodule update --init --recursive
```

The template pins an exact identity-server commit; `.gitmodules` uses `main` as
the update hint. To advance the pin, first commit and push the identity-server
changes, then update and commit the submodule pointer:

```powershell
git submodule update --remote -- apps\identity-server
git add apps\identity-server
git commit -m "Update identity-server submodule"
```

The identity server remains a separate npm project and is intentionally not
included in the template's npm workspaces. Run the initializer to configure
the app, initialize the submodule, and install dependencies for both the root
workspaces and identity server, then generate the identity server's Prisma
clients:

```bash
npm run init
```

Starting the local stack also requires the .NET 10 SDK and a Docker-compatible
container runtime.

The initializer assigns the Expo name, slug, deep-link scheme, iOS bundle ID,
Android package, and production API/OIDC URLs. It also names the Aspire
MongoDB resource, persistent volume, and API database after the Expo slug. If
the slug changes on a rerun, existing data is not migrated to the renamed
volume and database, and the old volume is not deleted. If no valid EAS project
ID is configured, it runs EAS CLI to create or link a project and writes the
UUID to the app config; sign in to Expo or choose an account when prompted. It creates no local
API environment file. It also synchronizes the API audience and OAuth callback
scheme in both EAS profiles. Local API, OAuth, and Expo settings are defined in
`AppHost/Program.cs`; production credentials and other secrets must still be
supplied through deployment configuration.
You can rerun `npm run init` to revise these settings; an existing valid EAS
project ID is retained.

Start the API, Expo, and MongoDB together:

```bash
npm run dev
```

This runs the C# Aspire 17 AppHost in `AppHost/`. Aspire starts a MongoDB
single-member replica set with a persistent data volume, then starts the local
identity server, API, and mobile app. The local identity server is selected by
the `useLocalIdentityServer` parameter, which defaults to `true`. Set it to
`false` to use the hosted beta provider. For PowerShell, the
`USE_LOCAL_IDENTITY_SERVER` environment variable remains an explicit override:

```powershell
$env:USE_LOCAL_IDENTITY_SERVER = 'false'
npm run dev
```

In local identity mode, Aspire runs the identity server on port `3100`, uses a
separate `identity_server` database in the persistent MongoDB resource, and
configures the API and Expo to use the same LAN-reachable issuer. It reads the
OAuth redirect scheme from `apps/mobile/app.json`, so the scheme selected by
`npm run init` is registered automatically. The Aspire dashboard provides each
resource's logs and an interactive terminal for the Expo process. See
[setup-local-identity.md](setup-local-identity.md) for configuration overrides
and current submodule limitations.

The AppHost runs `apps/mobile`'s `apphost:dev` script, which builds and installs
the Android development app on a connected device or emulator and starts Metro.
Configure the Android SDK and connect a device with USB debugging enabled
before starting the AppHost. For an already-installed development client, run
`npm run start:dev-client --workspace=apps/mobile` to start Metro manually.
Use `npm run start --workspace=apps/mobile` for Expo Go, or `npm run web` to
open the app in a browser.

The mobile app's `Test Backend Connection` button calls the API health endpoint.
`AppHost/Program.cs` supplies API and OAuth settings to both resources.
AppHost detects a usable LAN IPv4 address and injects the API URL directly into
Expo, so no generated `.env` file or separate mobile setup script is needed.
To override the detected address (for example, when using a custom network),
set `EXPO_PUBLIC_API_URL` in the AppHost configuration.

Run `npm run init` to populate the EAS `preview` and `production` profiles with
the production API and identity-provider URLs, OAuth audience, and callback
scheme. Custom EAS profiles and other production builds must provide
`EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_IDP_URL`; the mobile config fails early
if either is missing rather than relying on a hard-coded service URL.

The mobile app includes a typed i18n provider with English, Spanish, and German
translations. The device locale selects the initial language, and the language
selector in the Settings tab persists the user's choice with AsyncStorage. Add
new messages for all supported languages in `apps/mobile/utils/i18n.tsx` and
reference them with `useI18n().t('section.key')` instead of hard-coding
user-facing text. Android's native date and time picker uses the Android system
or per-app language for its calendar contents.

Theme support is provided by `apps/mobile/utils/theme.tsx`. The Settings tab
allows users to choose System, Light, or Dark mode, and the choice is persisted
with AsyncStorage. The selected mode is shared by React Navigation, Gluestack,
the tab bar, and legacy themed components. Use `useColorScheme()` or
`useThemeMode()` for theme-aware behavior, and avoid fixed light-only colors in
new screens.

The Settings tab also provides five screen background choices: None, a
theme-aware solid color, or a subtle Default, Futuristic, or Classic wallpaper.
The selected background and color persist with AsyncStorage and apply to screens
that use `ThemeAwareScreen`.

Tile gradients can be customized by angle, color stops, stop positions, and
opacity. These preferences are stored locally through Redux Persist.

### Mobile releases

Pull requests run check-only ESLint plus `expo config` and `expo-doctor`.
Production mobile builds are started manually from the GitHub Actions `Mobile
release` workflow. Configure the real EAS project ID in `apps/mobile/app.json`
and add an `EXPO_TOKEN` repository secret before starting a build; the workflow
offers Android, iOS, and combined production builds. To start both platform
builds from the repository root, run `npm run build:production`; it uses the
`production` profile in `apps/mobile/eas.json`. Run
`npm run build-and-submit:production:android` to build and auto-submit Android
with that profile. Submissions go to the internal track as drafts and are not
published automatically.

### Push notifications

The API integrates with the Expo Push Service. Configure FCM and APNs
credentials for your app's identifiers in EAS before enabling push delivery.
Keep service-account keys, APNs keys, and device tokens out of source control
and never place private credentials in `EXPO_PUBLIC_*` variables. See
[Expo's push-notification setup guide](https://docs.expo.dev/push-notifications/push-notifications-setup/)
and [FCM V1 setup guide](https://docs.expo.dev/push-notifications/fcm-credentials/)
for platform-specific instructions.

## Workspace Commands

```bash
npm run typecheck
npm run test:all
npm run api:build
npm run validate:mobile
```

## Mobile Testing

The mobile Jest setup remains under `apps/mobile`:

```bash
npm test
npm run test:coverage
```

`npm run test:coverage` runs Jest once, prints the coverage statement, and
writes reports to `apps/mobile/coverage`. The HTML report is available at
`apps/mobile/coverage/lcov-report/index.html`; the machine-readable summary is
at `apps/mobile/coverage/coverage-summary.json`. The command fails when global
statements, branches, functions, or lines coverage falls below 90%.

### API testing

The API suite exercises real HTTP request/response flows. Test doubles are
limited to explicit external boundaries, such as an unavailable database or
an injected authentication adapter, so tests remain deterministic without
mocking internal route or OAuth logic.

## Development Configuration

The local API port, bind address, OAuth settings, CORS origin, and log levels
are configured in `AppHost/Program.cs`. Use `npm run dev` to start or restart
the complete local environment through Aspire.
