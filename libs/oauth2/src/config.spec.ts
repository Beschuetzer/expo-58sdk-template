import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadOAuth2Config } from './config';

test('OAuth2 configuration applies defaults and normalizes provider values', () => {
  assert.deepEqual(loadOAuth2Config({}), {
    clientId: 'mobile-development-client',
    issuerBaseUrl: undefined,
    audience: undefined,
    requiredScopes: [],
  });

  assert.deepEqual(
    loadOAuth2Config({
      AUTH_AUDIENCE: ' https://identity.example.test/resources/api ',
      AUTH_CLIENT_ID: ' mobile-client ',
      AUTH_ISSUER_BASE_URL: ' https://identity.example.test/// ',
      AUTH_REQUIRED_SCOPES: ' relationships:read, payment-requests:write ',
    }),
    {
      clientId: 'mobile-client',
      issuerBaseUrl: 'https://identity.example.test',
      audience: 'https://identity.example.test/resources/api',
      requiredScopes: ['relationships:read', 'payment-requests:write'],
    },
  );
});
