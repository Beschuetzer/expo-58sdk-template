import { FontAwesome } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import {
  COLORS,
  ThemeAwareButton,
  ThemeAwareScreen,
  ThemeAwareSettingsSection,
  ThemeAwareText,
  useThemeAwareColors,
} from 'theme-aware-expo-58';

import { useI18n } from '../../../utils/i18n';

export default function AccountScreen() {
  const { t } = useI18n();
  const { colorScheme } = useThemeAwareColors();

  return (
    <ThemeAwareScreen fillAvailableSpace>
      <View style={styles.content}>
        <ThemeAwareSettingsSection
          description={t('account.profileDescription')}
          title={t('account.profile')}
        >
          <View style={styles.profile}>
            <FontAwesome
              color={COLORS[colorScheme].tint}
              name="user-circle"
              size={42}
            />
            <ThemeAwareText>{t('account.profileDescription')}</ThemeAwareText>
          </View>
          <ThemeAwareButton
            accessibilityLabel={t('account.openSettings')}
            action="primary"
            onPress={() => router.push('./settings')}
          >
            {t('account.openSettings')}
          </ThemeAwareButton>
        </ThemeAwareSettingsSection>
      </View>
    </ThemeAwareScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
  },
  profile: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
});
