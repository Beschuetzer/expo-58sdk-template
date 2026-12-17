import {
  createServer,
  request as httpRequest,
  type ClientRequest,
} from 'node:http';
import { DeviceEventEmitter, NativeModules } from 'react-native';

import { mockNativeTokenRequest } from './testRuntime';
import { exchangeAuthorizationCode } from '../src/client';
import { ApiRequestTimeoutError, AUTH_REQUEST_TIMEOUT_MS } from '../src/errors';

const { requestNativeToken } = jest.requireActual<
  typeof import('../src/nativeTokenRequest')
>('../src/nativeTokenRequest');
const NativeXMLHttpRequest = jest.requireActual<{
  default: typeof XMLHttpRequest;
}>('react-native/Libraries/Network/XMLHttpRequest').default;
const originalXMLHttpRequest = global.XMLHttpRequest;
const networkEvents = DeviceEventEmitter;

interface NativeRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  data: { string: string };
  withCredentials: boolean;
}

describe('native token HTTP transport', () => {
  let server: ReturnType<typeof createServer>;
  let endpoint: string;
  let received: URLSearchParams[];
  let respond: boolean;
  let failNetwork: boolean;
  const activeRequests = new Map<number, ClientRequest>();

  beforeEach(async () => {
    jest.clearAllMocks();
    global.XMLHttpRequest = NativeXMLHttpRequest;
    Object.defineProperty(require('react-native'), 'Platform', {
      configurable: true,
      value: { OS: 'android' },
    });
    mockNativeTokenRequest.mockImplementation(requestNativeToken);
    received = [];
    respond = true;
    failNetwork = false;
    server = createServer((request, response) => {
      let body = '';
      request.setEncoding('utf8');
      request.on('data', (chunk: string) => {
        body += chunk;
      });
      request.on('end', () => {
        const form = new URLSearchParams(body);
        received.push(form);
        if (failNetwork) {
          response.destroy();
          return;
        }
        if (!respond) return;
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(
          JSON.stringify({
            access_token: `${form.get('code')}-access-token`,
            expires_in: 600,
            token_type: 'Bearer',
          }),
        );
      });
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Expected a loopback HTTP listener.');
    }
    endpoint = `http://127.0.0.1:${address.port}/token`;

    // Keep RN's actual XHR/event implementation; bridge only its native I/O to Node.
    let requestId = 0;
    jest
      .spyOn(NativeModules.Networking, 'sendRequest')
      .mockImplementation(
        (input: NativeRequest, callback: (id: number) => void) => {
          const id = ++requestId;
          callback(id);
          const request = httpRequest(
            input.url,
            {
              method: input.method,
              headers: input.headers,
            },
            (response) => {
              networkEvents.emit('didReceiveNetworkResponse', [
                id,
                response.statusCode,
                response.headers,
                input.url,
              ]);
              response.setEncoding('utf8');
              response.on('data', (chunk: string) => {
                networkEvents.emit('didReceiveNetworkData', [id, chunk]);
              });
              response.on('end', () => {
                networkEvents.emit('didCompleteNetworkResponse', [id, null]);
              });
            },
          );
          activeRequests.set(id, request);
          request.on('error', (error) => {
            networkEvents.emit('didCompleteNetworkResponse', [
              id,
              error.message,
            ]);
          });
          request.end(input.data.string);
        },
      );
    jest
      .spyOn(NativeModules.Networking, 'abortRequest')
      .mockImplementation((id: number) => activeRequests.get(id)?.destroy());
  });

  afterEach(async () => {
    await Promise.all(
      [...activeRequests.values()].map(
        (request) =>
          new Promise<void>((resolve) => {
            if (request.closed) return resolve();
            request.once('close', resolve);
            request.destroy();
          }),
      ),
    );
    activeRequests.clear();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    global.XMLHttpRequest = originalXMLHttpRequest;
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  function exchange(code: string) {
    return exchangeAuthorizationCode({
      code,
      codeVerifier: `${code}-verifier`,
      discovery: { tokenEndpoint: endpoint },
      redirectUri: 'oauth-test-scheme://oauth/callback',
    });
  }

  it('sends two PKCE exchanges through real RN XHR while global fetch stalls', async () => {
    const defaultFetch = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => new Promise(() => {}));

    await expect(exchange('first')).resolves.toMatchObject({
      accessToken: 'first-access-token',
    });
    await expect(exchange('second')).resolves.toMatchObject({
      accessToken: 'second-access-token',
    });

    expect(
      received.map((form) => ({
        code: form.get('code'),
        verifier: form.get('code_verifier'),
        grantType: form.get('grant_type'),
      })),
    ).toEqual([
      {
        code: 'first',
        verifier: 'first-verifier',
        grantType: 'authorization_code',
      },
      {
        code: 'second',
        verifier: 'second-verifier',
        grantType: 'authorization_code',
      },
    ]);
    expect(NativeModules.Networking.sendRequest).toHaveBeenCalledTimes(2);
    for (const [input] of jest.mocked(NativeModules.Networking.sendRequest).mock
      .calls) {
      expect(input).toMatchObject({ withCredentials: false, method: 'POST' });
    }
    expect(defaultFetch).not.toHaveBeenCalled();
  });

  it('aborts the actual native request when the exchange deadline expires', async () => {
    respond = false;
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    const requestReceived = new Promise<void>((resolve) => {
      server.once('request', () => resolve());
    });
    const result = exchange('stalled');
    const rejection = expect(result).rejects.toBeInstanceOf(
      ApiRequestTimeoutError,
    );
    await requestReceived;
    await jest.advanceTimersByTimeAsync(AUTH_REQUEST_TIMEOUT_MS);
    await rejection;
    expect(NativeModules.Networking.abortRequest).toHaveBeenCalledTimes(1);
  });

  it('surfaces native networking failures without retrying the authorization code', async () => {
    failNetwork = true;
    const defaultFetch = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => new Promise(() => {}));

    await expect(exchange('failed')).rejects.toThrow(
      'Native token request failed.',
    );
    expect(received).toHaveLength(1);
    expect(NativeModules.Networking.sendRequest).toHaveBeenCalledTimes(1);
    expect(defaultFetch).not.toHaveBeenCalled();
  });
});
