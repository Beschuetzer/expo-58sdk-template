import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Stack, useRouter, type Href } from 'expo-router';
import { TouchableOpacity } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useI18n } from '@/utils/i18n';
import { getNavigationHeaderOptions } from '@/utils/theme';

export const unstable_settings = {
  anchor: 'AccountScreen',
};

const settingsRoute = '/(tabs)/(account)/SettingsScreen' as Href;

export default function AccountLayout() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const { t } = useI18n();

  return (
    <Stack
      screenOptions={{
        ...getNavigationHeaderOptions(colorScheme),
        headerShown: true,
        headerTitleAlign: 'center',
      }}
    >
      <Stack.Screen
        name="AccountScreen"
        options={{
          title: t('tabs.account'),
          headerRight: () => (
            <TouchableOpacity
              activeOpacity={0.6}
              accessibilityLabel={t('settings.title')}
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => router.navigate(settingsRoute)}
              style={{
                marginRight: 12,
                padding: 8,
              }}
            >
              <FontAwesome
                name="cog"
                size={20}
                color={Colors[colorScheme].tint}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <Stack.Screen
        name="SettingsScreen"
        options={{
          title: t('settings.title'),
        }}
      />
    </Stack>
  );
}
