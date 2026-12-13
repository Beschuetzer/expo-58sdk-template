import { FontAwesome } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { COLORS, useThemeAwareColors } from 'theme-aware-expo-58';

import { useI18n } from '../../utils/i18n';

export default function TabLayout() {
  const { t } = useI18n();
  const { colorScheme } = useThemeAwareColors();
  const colors = COLORS[colorScheme];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tabIconSelected,
        tabBarInactiveTintColor: colors.tabIconDefault,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color, size }) => (
            <FontAwesome
              color={typeof color === 'string' ? color : colors.tabIconSelected}
              name="home"
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="(account)"
        options={{
          title: t('tabs.account'),
          tabBarIcon: ({ color, size }) => (
            <FontAwesome
              color={typeof color === 'string' ? color : colors.tabIconSelected}
              name="user"
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
