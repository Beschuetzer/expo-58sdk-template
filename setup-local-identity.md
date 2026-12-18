# Set up a local identity server

This guide documents the integration of the separately maintained OIDC identity-server repository with this template's local Aspire stack. AppHost exposes the `useLocalIdentityServer` parameter, defaulting to `true`; set it to `false` to use the hosted beta identity provider at `https://identity-beta.adammajor.com`. `USE_LOCAL_IDENTITY_SERVER` explicitly overrides the parameter, while a configured `AUTH_ISSUER_BASE_URL` selects hosted mode when that environment override is unset. The identity server supports OIDC Authorization Code with S256 PKCE, email/password accounts, and startup-time client registration through `CLIENTS_JSON`. Local email verification remains pending until the corresponding identity-server changes are published and pinned.

The chosen integration is a **Git submodule** at `apps\identity-server`. Keep the identity-server's history in its own repository; this template records the exact commit it pins. Do not copy or vendor the identity-server source into this repository. Update the pinned commit deliberately so clones remain reproducible. Update the readme to reflect this and how to manage the submodule.

## Required authentication parity

Local development must use the same user-authentication protocol as production: the app starts OIDC Authorization Code with S256 PKCE against the identity server, and the user enters their email and password on the identity server's sign-in page. The app then exchanges the returned authorization code with its PKCE verifier. Do not bypass OIDC with the identity server's direct `/auth/login` API.

Register the Expo app as a **public native client** in the local identity server, with `authorization_code` and `refresh_token` grants, `response_types: ["code"]`, the exact app redirect URI, and `token_endpoint_auth_method: "none"`. It must have no client secret. The identity server loads these registrations from `CLIENTS_JSON` at startup; it does not dynamically register clients.

AppHost injects the required local issuer, database URL, and client registration directly. The identity-server `.env` file is not required for this template's AppHost workflow.

`client_credentials` is a separate confidential server-to-server grant, not the mobile sign-in flow. The existing app and web/BFF authorization-code exchange use authorization-code and refresh-token grants, so local sign-in does not need a client-credentials client or secret. Add one only if a separate server-to-server integration is introduced.

External identity providers such as Google are not required for local email/password sign-in. Do not add their credentials or callback setup as a prerequisite for this local flow.

## 1. Gather the required settings

Recorded from the current identity-server and template checkouts:

- **Git source and access:** The identity-server origin is `https://github.com/Beschuetzer/identity-server.git`. The template pins commit `e9c4f5f13afc9e3e94146480ca489f1f5cfc7976` with `main` as the submodule update hint. The current checks workflow checks out only the template and does not fetch submodules.
- **Local run and database:** Start the template from the repository root with its Aspire AppHost. AppHost provisions the MongoDB replica set and injects the identity-server database URL. Its identity-server worker synchronizes the Prisma Mongo schema before starting the server; it does not provision a separate Podman MongoDB container.
- **Ports and endpoints:** The identity server defaults to port `3000`; liveness is `GET /health/live`, readiness is `GET /health/ready` (which checks storage), discovery is `/.well-known/openid-configuration`, and the current JWKS endpoint is `/jwks`. Aspire uses port `3100` for the identity server to avoid Grafana's port `3000`.
- **Issuer and audience:** There is no fixed shared local issuer. Aspire binds the identity server on `0.0.0.0:3100` and supplies the same issuer to API `AUTH_ISSUER_BASE_URL` and Expo `EXPO_PUBLIC_IDP_URL`; the audience defaults to `<issuer>/resources/api`. Local identity starts by default when `AUTH_ISSUER_BASE_URL` and `USE_LOCAL_IDENTITY_SERVER` are unset. Configure a hosted issuer or set `USE_LOCAL_IDENTITY_SERVER=false` to use the hosted provider; set the flag to `true` to force local identity when overriding the issuer.
- **Client and OAuth settings:** The pinned identity-server `.env.example` has an empty `CLIENTS_JSON`; AppHost generates the local public client registration at startup with `authorization_code` and `refresh_token` grants, `response_types: ["code"]`, scope `openid profile email offline_access`, and audience `<issuer>/resources/api`. Its redirect URI uses the scheme from [apps/mobile/app.json](./apps/mobile/app.json), which the initializer updates. The current mobile source exposes the scheme but does not generate an authorization redirect URI, so confirm that callback when the PKCE authorization request is implemented. `AUTH_CLIENT_ID` can override the default `client_expo_development`. The BFF token route forwards the caller-provided `redirect_uri`; no fixed web/BFF callback is configured, so register one only if that flow is in scope.
- **HTTPS and target devices:** The sample uses HTTP and has no local certificate or HTTPS tunnel configured. The intended simulator/device is not specified, so whether its network policy requires HTTPS and a locally trusted certificate remains to be confirmed. Physical devices must use an address reachable on the LAN, not their own `localhost`.

The separate identity-server development branch includes development-only local email capture: messages are held in memory (up to 100), the inbox is restricted to loopback requests at `/__dev/email-capture`, and messages are cleared on restart. That change is not in the currently pinned `main` commit; email verification via the local inbox remains pending until it is published and pinned. No external email provider or production credentials are required for local email/password testing once that revision is included.

The issuer must be consistent everywhere: the `iss` claim in access tokens, the issuer in OIDC discovery, and the issuer configured on the API must match exactly.

## 2. Prepare the identity-server repository

1. [x] AppHost is the local startup path and owns the MongoDB lifecycle; the identity-server worker only synchronizes the schema and starts the server.
2. [x] `.env.example` contains local issuer/database/client/scope settings. `.env` takes precedence; an empty development signing-key setting uses the server's temporary development key and no production key is committed. The API audience remains derived from the issuer as described above.
3. [x] `.env.example` registers the public native Expo client with authorization-code and refresh-token grants, `response_types: ["code"]`, no secret, and the sample app scheme. The mobile app's exact generated callback still needs end-to-end confirmation when its PKCE request is implemented; passing configuration from Aspire is covered in step 5.
4. [x] Development email capture is compatible with the existing sender, restricted to loopback, limited to 100 in-memory messages, and disabled outside `NODE_ENV=development`. The local guide documents account verification without external email credentials or bypassing OIDC.
5. [x] The identity server exposes liveness, storage readiness, OIDC discovery, and the advertised JWKS endpoint; the readiness and discovery behavior is covered by the identity-server tests.
6. [x] The local guide documents Mongo startup, local test-user bootstrap, email verification, and the inbox's volatile storage. No real credentials, signing keys, or production data are included.

## 3. Add the identity-server as the chosen submodule

From the template repository root in PowerShell, add the submodule on `main`:

```powershell
git submodule add --branch main https://github.com/Beschuetzer/identity-server.git apps\identity-server
git status --short
git add .gitmodules apps\identity-server
git commit -m "chore: add local identity server submodule"
```

The parent repo stores a submodule pointer, not a copy of every identity-server file. The branch in `.gitmodules` is an update hint; normal clones still check out the commit pinned by the template.

The submodule is initialized at commit `e9c4f5f13afc9e3e94146480ca489f1f5cfc7976`, with `main` as its branch hint. The existing identity-server development-branch commits are not part of this pin; publish the intended identity-server revision before advancing the template pointer.

If the identity-server repo is private, make sure each developer has read access before initializing the submodule. Do not put credentials in the submodule URL.

## 4. Initialize the submodule when cloning

For a fresh clone:

```powershell
git clone --recurse-submodules <template-repo-url>
Set-Location <template-directory>
```

The recursive clone initializes the submodule once; no separate initialization is needed. A plain `git clone` is also supported: `npm run init` automatically initializes the pinned submodule before prompting for project settings. To initialize it manually without running the project initializer, use:

```powershell
git submodule update --init --recursive
```

To confirm the pinned submodule is present:

```powershell
git submodule status --recursive
```

## 5. Add the identity server to the Aspire stack (implemented)

The `useLocalIdentityServer` Aspire parameter defaults to `true`. Setting it
to `false` selects the hosted beta provider, using the issuer, OAuth client,
scopes, and redirect scheme configured for that provider. An explicit
`USE_LOCAL_IDENTITY_SERVER` environment setting takes precedence; otherwise, a
configured `AUTH_ISSUER_BASE_URL` selects hosted mode. Set
`USE_LOCAL_IDENTITY_SERVER=true` to force local identity when overriding the
issuer. When enabled,
[AppHost/Program.cs](./AppHost/Program.cs):

1. Invokes the identity-server `dev` script from the checked-out
   `apps\identity-server` submodule on port `3100` (separate from Grafana's
   port `3000`) and binds to `0.0.0.0`.
   Unless overridden, the issuer uses the same detected LAN IPv4 address as
   the Expo API URL: `http://<LAN-IPv4>:3100`.
2. Adds an `identity_server` database to Aspire's existing MongoDB replica set.
   The existing persistent Mongo volume keeps identity data across restarts.
   Aspire passes the database URL to the server, and the identity-server
   startup script synchronizes the schema without starting another MongoDB
   container.
3. Checks `GET /health/ready` and makes the API and mobile resources wait for
   identity-server readiness.
4. Supplies development-only settings through the Aspire process environment.
   No production credentials or signing keys are used; outbound email delivery
   is disabled. `AUTH_ISSUER_BASE_URL` and `AUTH_AUDIENCE` can override the
   detected issuer and its default `<issuer>/resources/api` audience.
5. Generates a public native client registration in `CLIENTS_JSON` from
   `AUTH_CLIENT_ID` and the scheme in `apps/mobile/app.json`. The client ID
   defaults to `client_expo_development`; its redirect URI is
   `<app-scheme>://oauth/callback`. The client has
   `authorization_code` and `refresh_token` grants, `response_types: ["code"]`,
   and no client secret. For the hosted beta provider, AppHost supplies the
   configured public client and redirect scheme. An explicit
   `EXPO_PUBLIC_OAUTH_SCHEME` is applied to Expo's native scheme as well; set
   `AUTH_CLIENT_ID` to override the client ID.
6. When the `seedData` parameter is enabled (the default), runs the identity
   server's development seed after it is ready. It upserts the verified local
   account `admin@gmail.com` in MongoDB's `User` collection with display name
   `admin`; it does not populate `ExternalIdentity`. A local-development
   password is supplied by default and can be overridden with
   `SEED_DEVELOPMENT_PASSWORD` in the local AppHost environment or AppHost user
   secrets.

   Set `SEED_DEVELOPMENT_USER_ID` to provide a stable ID; otherwise a UUID is
   generated on first insert. Setting `seedData=false` skips both API and
   identity-server seed jobs. These defaults are for local development only.

Run the initializer, which initializes the submodule, installs both the root
workspace and identity-server dependencies, and ensures the identity server's
Prisma clients are generated. Then start AppHost:

```powershell
npm run init
dotnet run --project AppHost
```

The identity server is excluded from the template's npm workspaces so its
standalone lockfile and dependency layout remain intact. The initializer runs a
separate install in `apps\identity-server`; the full local stack requires Node.js
`>=22.20.0 <23`, the .NET 10 SDK, and a Docker-compatible container runtime.

The API reads issuer and audience from
[apps/api/src/config/env.ts](./apps/api/src/config/env.ts); mobile discovery and
token exchange read `EXPO_PUBLIC_IDP_URL` and OAuth settings in
[apps/mobile/features/auth/client.ts](./apps/mobile/features/auth/client.ts).
The API's BFF token exchange uses `AUTH_CLIENT_ID` for authorization-code and
refresh-token grants; it does not use client credentials. `EXPO_PUBLIC_*`
values are bundled into the mobile app and must never contain secrets.

The mobile auth code does not yet construct the authorization redirect URI, so
the registered `scheme://oauth/callback` path still needs end-to-end
confirmation when the PKCE authorization request is implemented. For a
physical device, use an issuer hostname/address and TLS setup the device can
resolve and trust; the default local server itself serves HTTP.

The pinned submodule is still at main commit
`e9c4f5f13afc9e3e94146480ca489f1f5cfc7976`. It does not contain the separate
identity-server development-branch changes for `.env.example` fallback and
local email capture. Aspire disables external email delivery and passes the
local-capture setting for the integration revision, but account-verification
testing remains pending until those identity-server changes are published and
the submodule pin is deliberately advanced in step 8.

## 6. Keep production and CI configuration separate

Keep the local issuer and local test clients limited to development. Production and EAS builds should continue to receive their production API and identity-provider settings through deployment configuration; do not replace production URLs with a LAN address.

The current [checks workflow](./.github/workflows/checks.yml) runs tests, typechecks, and builds but does not start Aspire or use the identity-server source. It does not need submodule checkout unless a CI job begins depending on that source. For a job that does need it, configure the checkout step:

```yaml
- uses: actions/checkout@v4
  with:
    submodules: recursive
```

For a private identity-server repo, give that workflow narrowly scoped read access using an appropriate GitHub secret or deploy key; never put a token in the URL or workflow file.

## 7. Verify the local flow

1. Start the stack from the repository root with `npm run dev` and confirm
   Aspire reports the identity server ready. The `useLocalIdentityServer`
   parameter defaults to local; set it to `false` to use the hosted beta
   provider. If you have configured a hosted issuer and want to force local
   identity, set `$env:USE_LOCAL_IDENTITY_SERVER = 'true'`.
2. From the development computer, request the discovery document and confirm
   its `issuer` equals the issuer supplied to the API and Expo, and that its
   `jwks_uri` is reachable:

   ```powershell
   $discovery = Invoke-RestMethod 'http://localhost:3100/.well-known/openid-configuration'
   $discovery.issuer
   $discovery.jwks_uri
   ```

3. Complete mobile sign-in on the intended simulator/device using the identity server's email/password page. Confirm the app uses the registered public client and Authorization Code with S256 PKCE, exchanges the code with its verifier, and can refresh the token. Do not use a client-credentials token or direct `/auth/login` for this check.
4. Confirm the signed-in app can call the protected `GET /api/v1/me` API route. Check that the API rejects a token with an incorrect issuer or audience.
5. After step 8 publishes and pins the identity-server local email-capture
   changes, create a local email/password account and complete its email
   verification using that loopback-only capture path.
6. Restart the stack and confirm identity data behaves as intended. Also verify the existing hosted-provider production configuration remains unchanged.
7. Run the repository checks that cover any code changes, including the identity-server tests if its local setup or configuration changed.

If discovery works on the development computer but not on a phone, check the issuer hostname, LAN firewall, port binding, and certificate trust first. If login succeeds but the API rejects the token, compare the token's `iss` and `aud` claims with `AUTH_ISSUER_BASE_URL` and `AUTH_AUDIENCE`.

## 8. Bring identity-server changes into the template

Commit and push identity-server changes in the identity-server repo first. Then update the template's pinned commit, test it, and commit the new pointer:

```powershell
git -C apps\identity-server switch <integration-branch>
git -C apps\identity-server pull --ff-only
git add apps\identity-server
git commit -m "Update identity server revision"
```

If editing the identity server from this checkout, create or switch to a branch inside the submodule, commit and push those changes to the identity-server remote, then commit the updated `apps\identity-server` pointer in the template. Do not rely on an uncommitted submodule working tree: other template clones will only receive the committed identity-server revision.
