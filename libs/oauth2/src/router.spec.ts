import express from 'express';
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { promisify } from 'node:util';

import { loadOAuth2Config } from './config';
import { createOAuth2Router, type OAuth2Logger } from './index';

const listen = promisify(
  (server: ReturnType<typeof createServer>, callback: () => void) =>
    server.listen(0, '127.0.0.1', callback),
);

const logger: OAuth2Logger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
};

function postForm(
  server: ReturnType<typeof createServer>,
  path: string,
  body: URLSearchParams,
) {
  const address = server.address() as AddressInfo;
  const serializedBody = body.toString();
  return new Promise<{
    body: Record<string, unknown>;
    headers: Record<string, string | string[] | undefined>;
    statusCode: number;
  }>((resolve, reject) => {
    const outgoingRequest = request(
      {
        headers: {
          'content-length': Buffer.byteLength(serializedBody),
          'content-type': 'application/x-www-form-urlencoded',
        },
        hostname: '127.0.0.1',
        method: 'POST',
        path,
        port: address.port,
      },
      (incomingResponse) => {
        let responseBody = '';
        incomingResponse.setEncoding('utf8');
        incomingResponse.on('data', (chunk) => (responseBody += chunk));
        incomingResponse.on('end', () => {
          resolve({
            body: responseBody
              ? (JSON.parse(responseBody) as Record<string, unknown>)
              : {},
            headers: incomingResponse.headers,
            statusCode: incomingResponse.statusCode ?? 0,
          });
        });
      },
    );
    outgoingRequest.on('error', reject);
    outgoingRequest.end(serializedBody);
  });
}

test('code exchange accepts form data and keeps tokens in secure cookies', async (t) => {
  const originalFetch = globalThis.fetch;
  let tokenRequest: URLSearchParams | undefined;
  globalThis.fetch = async (_input, init) => {
    tokenRequest = new URLSearchParams(String(init?.body));
    return new Response(
      JSON.stringify({
        access_token: 'access-token',
        expires_in: 3600,
        id_token: 'id-token',
        refresh_token: 'refresh-token',
        scope: 'openid',
        token_type: 'Bearer',
      }),
      { status: 200 },
    );
  };

  const app = express();
  app.use(
    '/auth',
    createOAuth2Router({
      config: loadOAuth2Config({
        AUTH_CLIENT_ID: 'mobile-client',
        AUTH_ISSUER_BASE_URL: 'https://identity.example.test',
      }),
      environment: 'production',
      logger,
    }),
  );
  const server = createServer(app);
  await listen(server);
  t.after(() => {
    globalThis.fetch = originalFetch;
    server.close();
  });

  const response = await postForm(
    server,
    '/auth/token',
    new URLSearchParams({
      code: 'authorization-code',
      code_verifier: 'pkce-verifier',
      redirect_uri: 'relationshipapp://oauth/callback',
    }),
  );

  assert.equal(response.statusCode, 200);
  assert.deepEqual(
    tokenRequest,
    new URLSearchParams({
      client_id: 'mobile-client',
      code: 'authorization-code',
      code_verifier: 'pkce-verifier',
      grant_type: 'authorization_code',
      redirect_uri: 'relationshipapp://oauth/callback',
    }),
  );
  assert.equal(response.body.id_token, 'id-token');
  assert.equal('access_token' in response.body, false);
  assert.equal('refresh_token' in response.body, false);
  assert.deepEqual(response.headers['set-cookie'], [
    'bff_access_token=access-token; HttpOnly; Path=/; SameSite=Lax; Secure',
    'bff_refresh_token=refresh-token; HttpOnly; Path=/; SameSite=Lax; Secure',
  ]);
});

test('code exchange rejects incomplete form data without contacting the provider', async (t) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('The provider should not be called for invalid input.');
  };

  const app = express();
  app.use(
    '/auth',
    createOAuth2Router({
      config: loadOAuth2Config({
        AUTH_ISSUER_BASE_URL: 'https://identity.example.test',
      }),
      environment: 'development',
      logger,
    }),
  );
  const server = createServer(app);
  await listen(server);
  t.after(() => {
    globalThis.fetch = originalFetch;
    server.close();
  });

  const response = await postForm(
    server,
    '/auth/token',
    new URLSearchParams({ code: 'authorization-code' }),
  );

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.status, 'invalid_request');
});
