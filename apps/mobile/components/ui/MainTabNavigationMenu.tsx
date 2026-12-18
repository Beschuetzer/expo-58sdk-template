import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import {
  ThemeAwareButton,
  ThemeAwareButtonPaletteProvider,
  ThemeAwareMenu,
  ThemeAwareHeading,
} from 'theme-aware-expo-58';

import { VStack } from '@/components/ui/vstack';
import { AppRoutePaths } from '@/constants/navigation';
import { useI18n } from '@/utils/i18n';

/**
 * Main navigation menu items.  Do NOT include the root tabs themselves.  Keep this list focused on additional navigation options within the app.  Alphabetize them too.
 */
const NAVIGATION_ITEMS = [
  { id: 'settings', label: 'tabs.settings', route: AppRoutePaths.settings },
] as const;

export function MainTabNavigationMenu() {
  const { t } = useI18n();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <ThemeAwareMenu
      header={<ThemeAwareHeading>{t('menu.navigation')}</ThemeAwareHeading>}
      onOpenChange={setIsOpen}
      open={isOpen}
      side="left"
    >
      <ThemeAwareButtonPaletteProvider>
        <ScrollView style={{ flex: 1 }}>
          <VStack space="sm" className="p-4">
            {NAVIGATION_ITEMS.map((item) => (
              <ThemeAwareButton
                key={item.id}
                onPress={() => {
                  setIsOpen(false);
                  router.navigate(item.route);
                }}
                variant="outline"
                width="100%"
              >
                {t(item.label)}
              </ThemeAwareButton>
            ))}
          </VStack>
        </ScrollView>
      </ThemeAwareButtonPaletteProvider>
    </ThemeAwareMenu>
  );
}
