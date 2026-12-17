export function requestNativeToken(
  url: string,
  init: RequestInit,
): Promise<Pick<Response, 'ok' | 'status' | 'json'>> {
  return new Promise((resolve, reject) => {
    if (typeof init.body !== 'string') {
      reject(
        new TypeError('Native token requests require a form-encoded string.'),
      );
      return;
    }

    // Expo SDK 58 replaces global fetch; use RN's independent XHR networking path.
    const request = new XMLHttpRequest();
    const signal = init.signal;
    const cleanup = () => {
      signal?.removeEventListener('abort', abort);
      request.onload = null;
      request.onerror = null;
      request.onabort = null;
    };
    const fail = (error: unknown) => {
      cleanup();
      reject(error);
    };
    const abort = () => {
      request.abort();
      fail(new Error('Native token request aborted.'));
    };

    if (signal?.aborted) {
      fail(new Error('Native token request aborted.'));
      return;
    }

    request.onload = () => {
      const { status, responseText } = request;
      cleanup();
      resolve({
        ok: status >= 200 && status < 300,
        status,
        json: async () => JSON.parse(responseText),
      });
    };
    request.onerror = () => fail(new TypeError('Native token request failed.'));
    request.onabort = () => fail(new Error('Native token request aborted.'));
    signal?.addEventListener('abort', abort);

    try {
      request.open('POST', url);
      request.withCredentials = false;
      request.responseType = 'text';
      new Headers(init.headers).forEach((value, name) => {
        request.setRequestHeader(name, value);
      });
      request.send(init.body);
    } catch (error) {
      fail(error);
    }
  });
}
