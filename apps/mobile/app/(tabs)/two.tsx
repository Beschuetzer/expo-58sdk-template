import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  SCREEN_BACKGROUND_OPTIONS,
  ThemeAwareScreen,
  ThemeAwareText,
  type ScreenBackgroundOption,
} from 'theme-aware-expo-58';

import Colors from '@/constants/Colors';
import { useI18n, type Locale } from '@/utils/i18n';
import { useThemeMode, type ThemeMode } from '@/utils/theme';

const availableThemeModes: ThemeMode[] = ['system', 'light', 'dark'];
const availableLocales: Locale[] = ['en', 'es', 'de'];
const availableScreenBackgrounds: readonly ScreenBackgroundOption[] =
  SCREEN_BACKGROUND_OPTIONS;

export default function SettingsScreen() {
  const { locale, locales, setLocale, t } = useI18n();
  const {
    colorScheme,
    mode,
    screenBackground,
    setMode,
    setScreenBackground,
  } = useThemeMode();
  const [preferenceError, setPreferenceError] = useState(false);
  const colors = Colors[colorScheme];

  const selectTheme = (nextMode: ThemeMode) => {
    setPreferenceError(false);
    setMode(nextMode);
  };
  const selectLocale = (nextLocale: Locale) => {
    setPreferenceError(false);
    setLocale(nextLocale);
  };
  const selectScreenBackground = (
    nextBackground: ScreenBackgroundOption,
  ) => {
    setPreferenceError(false);
    setScreenBackground(nextBackground);
  };

  return (
    <ThemeAwareScreen fillAvailableSpace style={styles.container}>
      <ThemeAwareText style={styles.title}>
        {t('settings.title')}
      </ThemeAwareText>
      <ThemeAwareText style={styles.description}>
        {t('settings.themeDescription')}
      </ThemeAwareText>
      <ThemeAwareText style={styles.sectionTitle}>
        {t('settings.theme')}
      </ThemeAwareText>
      <View style={styles.options}>
        {availableThemeModes.map((availableMode) => {
          const isSelected = mode === availableMode;
          return (
            <Pressable
              key={availableMode}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => selectTheme(availableMode)}
              style={[
                styles.option,
                {
                  backgroundColor: isSelected ? colors.tint : colors.background,
                  borderColor: colors.tint,
                },
              ]}
            >
              <ThemeAwareText
                style={[
                  styles.optionText,
                  isSelected && styles.selectedOptionText,
                ]}
              >
                {t(`theme.${availableMode}`)}
              </ThemeAwareText>
            </Pressable>
          );
        })}
      </View>

      <ThemeAwareText style={styles.description}>
        {t('settings.screenBackgroundDescription')}
      </ThemeAwareText>
      <ThemeAwareText style={styles.sectionTitle}>
        {t('settings.screenBackground')}
      </ThemeAwareText>
      <View style={styles.options}>
        {availableScreenBackgrounds.map((background) => {
          const isSelected = screenBackground === background;
          return (
            <Pressable
              key={background}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => selectScreenBackground(background)}
              style={[
                styles.option,
                {
                  backgroundColor: isSelected ? colors.tint : colors.background,
                  borderColor: colors.tint,
                },
              ]}
            >
              <ThemeAwareText
                style={[
                  styles.optionText,
                  isSelected && styles.selectedOptionText,
                ]}
              >
                {t(`screenBackground.${background}`)}
              </ThemeAwareText>
            </Pressable>
          );
        })}
      </View>

      <ThemeAwareText style={styles.description}>
        {t('settings.languageDescription')}
      </ThemeAwareText>
      <ThemeAwareText style={styles.sectionTitle}>
        {t('settings.language')}
      </ThemeAwareText>
      <View style={styles.options}>
        {availableLocales.map((availableLocale) => {
          const isSelected = locale === availableLocale;
          return (
            <Pressable
              key={availableLocale}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => selectLocale(availableLocale)}
              style={[
                styles.option,
                {
                  backgroundColor: isSelected ? colors.tint : colors.background,
                  borderColor: colors.tint,
                },
              ]}
            >
              <ThemeAwareText
                style={[
                  styles.optionText,
                  isSelected && styles.selectedOptionText,
                ]}
              >
                {locales[availableLocale]}
              </ThemeAwareText>
            </Pressable>
          );
        })}
      </View>
      {preferenceError ? (
        <ThemeAwareText accessibilityRole="alert" style={styles.error}>
          {t('settings.preferenceSaveFailed')}
        </ThemeAwareText>
      ) : null}
    </ThemeAwareScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 28,
  },
  option: {
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 84,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  optionText: {
    fontSize: 15,
  },
  selectedOptionText: {
    color: '#fff',
    fontWeight: '600',
  },
  error: {
    color: '#c0392b',
    marginTop: 8,
  },
});
