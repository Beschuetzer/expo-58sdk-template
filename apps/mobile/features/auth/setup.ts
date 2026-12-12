import { configureOAuth2Mobile } from 'oauth2-mobile';

import { logDebug, logError, logInfo, logWarn } from '@/utils/logging';
import { getBackendUrl, getIdentityProviderUrl } from '@/utils/platform';

export function setupOAuth2Mobile() {
  configureOAuth2Mobile({
    getBackendUrl,
    getIdentityProviderUrl,
    logger: {
      debug: logDebug,
      error: logError,
      info: logInfo,
      warn: logWarn,
    },
    clearPersistedQueryCache: async () => {
      // This starter app does not persist query data.
    },
  });
}
