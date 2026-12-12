import { StyleSheet } from 'react-native';
import { ThemeAwareScreen, ThemeAwareText } from 'theme-aware-expo-58';

import { useI18n } from '@/utils/i18n';

export default function TabOneScreen() {
  const { t } = useI18n();

  return (
    <ThemeAwareScreen fillAvailableSpace style={styles.container}>
      <ThemeAwareText style={styles.title}>{t('home.title')}</ThemeAwareText>
      <ThemeAwareText style={styles.description}>
        {t('home.description')}
      </ThemeAwareText>
      <ThemeAwareText style={styles.description}>
        {t('home.accountSettings')}
      </ThemeAwareText>
    </ThemeAwareScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
    maxWidth: 420,
    textAlign: 'center',
  },
});
