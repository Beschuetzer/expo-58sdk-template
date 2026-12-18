import { configureOAuth2Mobile } from 'oauth2-mobile/config';

import { clearPersistedQueryCache } from '@/state/queryClient';
import { getBackendUrl } from '@/utils/helpers';
import { logDebug, logError, logInfo, logWarn } from '@/utils/logging';
import { getIdentityProviderUrl } from '@/utils/platform';

configureOAuth2Mobile({
  getBackendUrl,
  getIdentityProviderUrl,
  logger: { debug: logDebug, error: logError, info: logInfo, warn: logWarn },
  clearPersistedQueryCache,
});
