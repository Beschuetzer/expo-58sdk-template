# Set up a local identity server

This guide describes the planned integration of the separately maintained OIDC identity-server repository with this template's local Aspire stack. The current AppHost does not start a local identity server and defaults to the hosted issuer. The identity-server already supports OIDC Authorization Code with S256 PKCE, email/password accounts, and startup-time client registration through `CLIENTS_JSON`; the missing work is to wire up the local service, register its development client, and make local email verification usable.

The chosen integration is a **Git submodule** at `apps\identity-server`. Keep the identity-server's history in its own repository; this template records the exact commit it pins. Do not copy or vendor the identity-server source into this repository. Update the pinned commit deliberately so clones remain reproducible. Update the readme to reflect this and how to manage the submodule.

## Required authentication parity

Local development must use the same user-authentication protocol as production: the app starts OIDC Authorization Code with S256 PKCE against the identity server, and the user enters their email and password on the identity server's sign-in page. The app then exchanges the returned authorization code with its PKCE verifier. Do not bypass OIDC with the identity server's direct `/auth/login` API.

Register the Expo app as a **public native client** in the local identity server, with `authorization_code` and `refresh_token` grants, `response_types: ["code"]`, the exact app redirect URI, and `token_endpoint_auth_method: "none"`. It must have no client secret. The identity server loads these registrations from `CLIENTS_JSON` at startup; it does not dynamically register clients.

Keep this development registration in the identity server's `.env.example` under `CLIENTS_JSON`; its client ID and redirect URI must match the Expo app configuration. Local startup should load `.env` first and use `.env.example` for missing values, so developer-specific `.env` settings take precedence.

`client_credentials` is a separate confidential server-to-server grant, not the mobile sign-in flow. The existing app and web/BFF authorization-code exchange use authorization-code and refresh-token grants, so local sign-in does not need a client-credentials client or secret. Add one only if a separate server-to-server integration is introduced.

External identity providers such as Google are not required for local email/password sign-in. Do not add their credentials or callback setup as a prerequisite for this local flow.

## 1. Gather the required settings

Recorded from the current identity-server and template checkouts:

- **Git source and access:** The identity-server origin is `https://github.com/Beschuetzer/identity-server.git`. Its current branch is `refactor/for-local-dev`, tracking `origin/refactor/for-local-dev`. This checkout has that remote-tracking branch; access for other developers and CI has not been verified. The current checks workflow checks out only the template and does not fetch submodules.
- **Local run and database:** From the identity-server root, run `npm install` and `npm run dev` with Node.js `>=22.20.0`, npm, and Podman Desktop or a running Podman machine. With the checked-in `.env.example`, the dev script starts a `mongo:latest` container named `identity-server` on port `27017`, initializes replica set `rs0`, pushes the Prisma Mongo schema, then starts the server. The database URL is `mongodb://127.0.0.1:27017/identity_server`. New containers use the persistent Podman volume `identity-server-mongodb-data`. An existing container without replica-set support is left untouched and requires a deliberate backup/removal decision before startup can continue.
- **Ports and endpoints:** The identity server defaults to port `3000`; liveness is `GET /health/live`, readiness is `GET /health/ready` (which checks storage), discovery is `/.well-known/openid-configuration`, and the current JWKS endpoint is `/jwks`. The existing Aspire stack already binds Grafana to host port `3000`, so the integrated stack must assign a different host port to one of them.
- **Issuer and audience:** There is no fixed shared local issuer. The sample sets `DEV_AUTO_ISSUER=true`; `npm run dev` binds to `0.0.0.0` and uses `http://<selected-LAN-IPv4>:3000` when a LAN address is available, otherwise it falls back to another non-loopback IPv4 or `127.0.0.1`. Set `DEV_AUTO_ISSUER=false` to use the configured `ISSUER`. For each run, use the same actual issuer in API `AUTH_ISSUER_BASE_URL` and Expo `EXPO_PUBLIC_IDP_URL`. The identity server issues the API audience `<issuer>/resources/api`, which matches the AppHost and mobile defaults when no audience override is set. AppHost currently defaults to the hosted issuer, so local runs must override it.
- **Client and OAuth settings:** The identity-server `.env.example` registers public client `client_expo_development` with `authorization_code` and `refresh_token`, `response_types: ["code"]`, scope `openid profile email offline_access`, and audience `<issuer>/resources/api`. The app scheme in [apps/mobile/app.json](./apps/mobile/app.json) is `com.example.expo58sdktemplate`; the sample registration uses `com.example.expo58sdktemplate://oauth/callback`. The current mobile source exposes the scheme but does not generate an authorization redirect URI, so confirm that callback when the PKCE authorization request is implemented. AppHost currently defaults to a different client ID and the scheme `expo`; for local runs set `AUTH_CLIENT_ID=client_expo_development` and `EXPO_PUBLIC_OAUTH_SCHEME=com.example.expo58sdktemplate`. The BFF token route forwards the caller-provided `redirect_uri`; no fixed web/BFF callback is configured, so register one only if that flow is in scope.
- **HTTPS and target devices:** The sample uses HTTP and has no local certificate or HTTPS tunnel configured. The intended simulator/device is not specified, so whether its network policy requires HTTPS and a locally trusted certificate remains to be confirmed. Physical devices must use an address reachable on the LAN, not their own `localhost`.

The sample enables development-only local email capture. Messages are held in memory (up to 100), the inbox is restricted to loopback requests at `/__dev/email-capture`, and messages are cleared when the server restarts. No external email provider or production credentials are needed for local email/password testing.

The issuer must be consistent everywhere: the `iss` claim in access tokens, the issuer in OIDC discovery, and the issuer configured on the API must match exactly.

## 2. Prepare the identity-server repository

1. [x] `npm run dev` is documented as the local startup path; new MongoDB containers use the persistent `identity-server-mongodb-data` Podman volume. Existing containers that lack replica-set support are not removed automatically.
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

Set `USE_LOCAL_IDENTITY_SERVER=true` to opt in. The default remains the hosted
issuer, preserving existing local and production configuration. When enabled,
[AppHost/Program.cs](./AppHost/Program.cs):

1. Runs `npm run dev` from the checked-out `apps\identity-server` submodule on
   port `3100` (separate from Grafana's port `3000`) and binds to `0.0.0.0`.
   Unless overridden, the issuer uses the same detected LAN IPv4 address as
   the Expo API URL: `http://<LAN-IPv4>:3100`.
2. Adds an `identity_server` database to Aspire's existing MongoDB replica set.
   The existing persistent Mongo volume keeps identity data across restarts.
   Aspire passes the database URL to the server, so its standalone development
   script does not start a second MongoDB container.
3. Checks `GET /health/ready` and makes the API and mobile resources wait for
   identity-server readiness.
4. Supplies development-only settings through the Aspire process environment.
   No production credentials or signing keys are used; outbound email delivery
   is disabled. `AUTH_ISSUER_BASE_URL` and `AUTH_AUDIENCE` can override the
   detected issuer and its default `<issuer>/resources/api` audience.
5. Generates a public native client registration in `CLIENTS_JSON` from
   `AUTH_CLIENT_ID` and `EXPO_PUBLIC_OAUTH_SCHEME`. Defaults are
   `client_expo_development` and `com.example.expo58sdktemplate`, with the
   provisional redirect URI
   `com.example.expo58sdktemplate://oauth/callback`. The client has
   `authorization_code` and `refresh_token` grants, `response_types: ["code"]`,
   and no client secret. If `npm run init` changes the app scheme, set
   `EXPO_PUBLIC_OAUTH_SCHEME` to that scheme before starting Aspire; set
   `AUTH_CLIENT_ID` as well if using a different client ID.

Initialize the submodule if needed, install the identity server's dependencies
once, then start the stack from PowerShell:

```powershell
npm run init
npm install
npm install --prefix apps\identity-server
$env:USE_LOCAL_IDENTITY_SERVER = 'true'
npm run dev
```

The identity server is excluded from the template's npm workspaces so its
standalone lockfile and dependency layout remain intact. Root `npm install`
installs the API/mobile workspaces; the separate install above is needed only
when running the local identity server, which requires Node.js `>=22.20.0`.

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

1. Set `$env:USE_LOCAL_IDENTITY_SERVER = 'true'`, start the stack with
   `npm run dev`, and confirm Aspire reports the identity server ready.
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
