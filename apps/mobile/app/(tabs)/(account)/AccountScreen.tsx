import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Image } from 'expo-image';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  getAccountProviderFromClaims,
  getDisplayNameFromClaims,
  getProfilePictureFromClaims,
  useOAuth2Auth,
  type AccountProvider,
} from 'oauth2-mobile';
import {
  ThemeAwareButton,
  ThemeAwareCardSurface,
  ThemeAwareHeading,
  ThemeAwareScreen,
  ThemeAwareText,
  useThemeAwareColors,
} from 'theme-aware-expo-58';

import Colors from '@/constants/Colors';
import { logError } from '@/utils/logging';
import { useI18n, type TranslationKey } from '@/utils/i18n';

const providerTranslationKeys: Record<AccountProvider, TranslationKey> = {
  apple: 'provider.apple',
  discord: 'provider.discord',
  facebook: 'provider.facebook',
  github: 'provider.github',
  gitlab: 'provider.gitlab',
  google: 'provider.google',
  linkedin: 'provider.linkedin',
  microsoft: 'provider.microsoft',
  x: 'provider.x',
};

function AccountIcon(props: Omit<ComponentProps<typeof FontAwesome>, 'name'>) {
  return <FontAwesome {...props} name="user-circle" />;
}

function getClaimText(
  claims: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = claims[key];
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (Array.isArray(value)) {
    const values = value.filter(
      (item): item is string =>
        typeof item === 'string' && item.trim().length > 0,
    );
    return values.length > 0 ? values.join(', ') : undefined;
  }
  return undefined;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <ThemeAwareText style={styles.detailLabel}>{label}</ThemeAwareText>
      <ThemeAwareText style={styles.detailValue}>{value}</ThemeAwareText>
    </View>
  );
}

export default function AccountScreen() {
  const { t } = useI18n();
  const { colorScheme } = useThemeAwareColors();
  const {
    callAuthenticatedEndpoint,
    hasSetupError,
    isAuthenticated,
    isReady,
    retryAuthenticationSetup,
    resetAuthentication,
    state: authState,
    user,
  } = useOAuth2Auth();
  const [actionError, setActionError] = useState<TranslationKey | null>(null);

  const displayName = user
    ? getDisplayNameFromClaims(user.claims) ?? user.subject
    : undefined;
  const picture = user ? getProfilePictureFromClaims(user.claims) : undefined;
  const accountProvider = user
    ? getAccountProviderFromClaims(user.claims)
    : undefined;
  const claims = user?.claims ?? {};
  const email = getClaimText(claims, 'email');
  const username =
    getClaimText(claims, 'preferred_username') ??
    getClaimText(claims, 'nickname');
  const subject = user?.subject ?? getClaimText(claims, 'sub');
  const issuer = getClaimText(claims, 'iss');
  const audience = getClaimText(claims, 'aud');
  const isBusy = authState === 'authenticating' || authState === 'loading';

  const statusMessageKey =
    actionError ??
    (authState === 'authenticating'
      ? 'account.preparing'
      : authState === 'loading'
        ? 'common.loading'
        : authState === 'cancelled'
          ? 'account.authCancelled'
          : authState === 'error' && !hasSetupError
            ? 'account.authFailed'
            : null);

  const onPressSignIn = async () => {
    setActionError(null);
    try {
      await callAuthenticatedEndpoint();
    } catch (error: unknown) {
      logError('account_sign_in_failed', {
        errorName: error instanceof Error ? error.name : 'UnknownError',
      });
      setActionError('account.authFailed');
    }
  };

  const onPressSignOut = async () => {
    setActionError(null);
    try {
      await resetAuthentication();
    } catch (error: unknown) {
      logError('account_sign_out_failed', {
        errorName: error instanceof Error ? error.name : 'UnknownError',
      });
      setActionError('account.signOutFailed');
    }
  };

  return (
    <ThemeAwareScreen style={styles.container}>
      <View style={styles.accountHeader}>
        {picture ? (
          <Image
            accessibilityLabel={displayName ?? t('account.title')}
            contentFit="cover"
            source={picture}
            style={styles.avatar}
          />
        ) : (
          <AccountIcon color={Colors[colorScheme].tint} size={42} />
        )}
        <View style={styles.heading}>
          <ThemeAwareHeading size="2xl">{t('account.title')}</ThemeAwareHeading>
          {displayName ? (
            <ThemeAwareText style={styles.displayName}>
              {displayName}
            </ThemeAwareText>
          ) : null}
        </View>
      </View>

      <ThemeAwareCardSurface borderRadius="$lg" p="$5">
        <View style={styles.cardContent}>
          <View style={styles.statusContent}>
            <ThemeAwareText style={styles.statusTitle}>
              {t(
                isAuthenticated
                  ? 'account.signedInStatus'
                  : 'account.signedOutStatus',
              )}
            </ThemeAwareText>
            <ThemeAwareText>
              {t(
                isAuthenticated
                  ? 'account.signedInMessage'
                  : 'account.signedOutMessage',
              )}
            </ThemeAwareText>
          </View>
          {isAuthenticated ? (
            <ThemeAwareButton
              disabled={isBusy}
              onPress={onPressSignOut}
              testID="account-sign-out"
            >
              {t('account.signOut')}
            </ThemeAwareButton>
          ) : (
            <ThemeAwareButton
              disabled={!isReady || isBusy}
              onPress={onPressSignIn}
              testID="account-sign-in"
            >
              {t('account.signIn')}
            </ThemeAwareButton>
          )}
          {statusMessageKey ? (
            <ThemeAwareText accessibilityRole="alert">
              {t(statusMessageKey)}
            </ThemeAwareText>
          ) : null}
        </View>
      </ThemeAwareCardSurface>

      {!isReady && authState === 'idle' && !hasSetupError ? (
        <ThemeAwareText>{t('account.preparing')}</ThemeAwareText>
      ) : null}
      {!isReady && hasSetupError ? (
        <View style={styles.cardContent}>
          <ThemeAwareText accessibilityRole="alert">
            {t('account.setupFailed')}
          </ThemeAwareText>
          <ThemeAwareButton
            disabled={isBusy}
            onPress={retryAuthenticationSetup}
          >
            {t('account.retry')}
          </ThemeAwareButton>
        </View>
      ) : null}

      {isAuthenticated && user ? (
        <View style={styles.section}>
          <ThemeAwareHeading size="lg">
            {t('account.profileTitle')}
          </ThemeAwareHeading>
          <ThemeAwareCardSurface borderRadius="$lg" p="$5">
            <View style={styles.details}>
              <DetailRow
                label={t('account.displayName')}
                value={displayName ?? t('account.unavailable')}
              />
              <DetailRow
                label={t('account.email')}
                value={email ?? t('account.unavailable')}
              />
              <DetailRow
                label={t('account.username')}
                value={username ?? t('account.unavailable')}
              />
              <DetailRow
                label={t('account.provider')}
                value={
                  accountProvider
                    ? t(providerTranslationKeys[accountProvider])
                    : t('account.customProvider')
                }
              />
            </View>
          </ThemeAwareCardSurface>
        </View>
      ) : null}

      {isAuthenticated && user ? (
        <View style={styles.section}>
          <ThemeAwareHeading size="lg">
            {t('account.identityTitle')}
          </ThemeAwareHeading>
          <ThemeAwareCardSurface borderRadius="$lg" p="$5">
            <View style={styles.details}>
              <DetailRow
                label={t('account.accountId')}
                value={subject ?? t('account.unavailable')}
              />
              <DetailRow
                label={t('account.issuer')}
                value={issuer ?? t('account.unavailable')}
              />
              <DetailRow
                label={t('account.audience')}
                value={audience ?? t('account.unavailable')}
              />
            </View>
          </ThemeAwareCardSurface>
        </View>
      ) : null}
    </ThemeAwareScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 24,
    padding: 24,
  },
  accountHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
  },
  avatar: {
    borderRadius: 28,
    height: 56,
    width: 56,
  },
  heading: {
    flex: 1,
  },
  displayName: {
    fontSize: 16,
    marginTop: 4,
  },
  cardContent: {
    gap: 16,
  },
  statusContent: {
    gap: 8,
  },
  statusTitle: {
    fontWeight: '700',
  },
  section: {
    gap: 12,
  },
  details: {
    gap: 12,
  },
  detailRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  detailLabel: {
    flex: 1,
    opacity: 0.7,
  },
  detailValue: {
    flex: 2,
    textAlign: 'right',
  },
});
