import { StyleSheet, View } from 'react-native';
import { ThemeAwareScreen, ThemeAwareText } from 'theme-aware-expo-58';

import { useI18n } from './utils/i18n';

export default function HomeScreen() {
  const { t } = useI18n();

  return (
    <ThemeAwareScreen fillAvailableSpace>
      <View style={styles.container}>
        <ThemeAwareText style={styles.message}>
          {t('home.startMessage')}
        </ThemeAwareText>
      </View>
    </ThemeAwareScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  message: {
    textAlign: 'center',
  },
});
