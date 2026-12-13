import { Stack } from 'expo-router';
import {
  ThemeAwareHeading,
  ThemeAwareScreen,
  ThemeAwareText,
} from 'theme-aware-expo-58';

import { MainTabNavigationMenu } from '@/components/ui/MainTabNavigationMenu';
import { VStack } from '@/components/ui/vstack';
import { useI18n } from '@/utils/i18n';

export default function HomeScreen() {
  const { t } = useI18n();

  return (
    <ThemeAwareScreen>
      <Stack.Screen
        options={{
          headerLeft: () => <MainTabNavigationMenu />,
        }}
      />
      <VStack className="flex-1 justify-center" space="md">
        <ThemeAwareHeading>{t('tabs.home')}</ThemeAwareHeading>
        <ThemeAwareText>{t('home.startMessage')}</ThemeAwareText>
      </VStack>
    </ThemeAwareScreen>
  );
}
