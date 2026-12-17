import { useRouter } from 'expo-router';
import { useOAuth2Auth } from 'oauth2-mobile';
import { useEffect } from 'react';

import { AppRoutePaths } from '@/constants/navigation';
import { OAuthRedirectScreen } from '@/features/auth/OAuthRedirectScreen';

export default function OAuthCallbackScreen() {
  const router = useRouter();
  const { hasSetupError, isAuthenticated, isReady, state } = useOAuth2Auth();

  useEffect(() => {
    if (isAuthenticated && state === 'success') {
      router.replace(AppRoutePaths.home);
    } else if (
      state === 'error' ||
      state === 'cancelled' ||
      hasSetupError ||
      (isReady && state === 'idle')
    ) {
      router.replace(AppRoutePaths.account);
    }
  }, [hasSetupError, isAuthenticated, isReady, router, state]);

  return (
    <OAuthRedirectScreen
      icon="shield"
      title="auth.redirectingHome"
      message="auth.redirectingHomeMessage"
    />
  );
}
