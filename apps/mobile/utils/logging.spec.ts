import { afterEach, expect, jest, test } from '@jest/globals';

import { logDebug, logError, logInfo, logWarn } from './logging';

afterEach(() => {
  jest.restoreAllMocks();
});

test('writes all log levels with the mobile prefix and fields', () => {
  const debug = jest.spyOn(console, 'debug').mockImplementation(() => {});
  const info = jest.spyOn(console, 'info').mockImplementation(() => {});
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  const fields = { requestId: 'req-1' };

  logDebug('auth.started', fields);
  logInfo('auth.completed');
  logWarn('auth.retrying', fields);
  logError('auth.failed', fields);

  expect(debug).toHaveBeenCalledWith('[mobile] auth.started', fields);
  expect(info).toHaveBeenCalledWith('[mobile] auth.completed', {});
  expect(warn).toHaveBeenCalledWith('[mobile] auth.retrying', fields);
  expect(error).toHaveBeenCalledWith('[mobile] auth.failed', fields);
});
