import { Stack } from 'expo-router';
import { COLORS, useThemeAwareColors } from 'theme-aware-expo-58';

import { useI18n } from '../../../utils/i18n';

export default function AccountLayout() {
  const { t } = useI18n();
  const { colorScheme } = useThemeAwareColors();
  const colors = COLORS[colorScheme];

  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { color: colors.text },
      }}
    >
      <Stack.Screen name="index" options={{ title: t('account.title') }} />
      <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
    </Stack>
  );
}
