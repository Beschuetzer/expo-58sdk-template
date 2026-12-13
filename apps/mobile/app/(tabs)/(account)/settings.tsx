import { Pressable, StyleSheet, View } from 'react-native';
import {
  COLORS,
  SCREEN_BACKGROUND_COLOR_OPTIONS,
  SCREEN_BACKGROUND_COLORS,
  SCREEN_BACKGROUND_OPTIONS,
  ThemeAwareButton,
  ThemeAwareColorPicker,
  ThemeAwareDropdown,
  ThemeAwareScreen,
  ThemeAwareSettingsRow,
  ThemeAwareSettingsSection,
  ThemeAwareText,
} from 'theme-aware-expo-58';
import type {
  ScreenBackgroundColorPreset,
  ScreenBackgroundOption,
  ThemeAwareDropdownOption,
} from 'theme-aware-expo-58';

import {
  isAppFontName,
  isAppLocale,
  isScreenBackgroundOption,
  useAppSettings,
} from '../../../utils/appSettings';
import type {
  AppFontName,
  AppLocale,
  ThemeMode,
} from '../../../utils/appSettings';
import { useFont } from '../../../utils/font';
import { useI18n } from '../../../utils/i18n';
import type { I18nKey } from '../../../utils/i18n';
import { useThemeMode } from '../../../utils/theme';

const THEME_LABELS: Record<ThemeMode, I18nKey> = {
  system: 'settings.theme.system',
  light: 'settings.theme.light',
  dark: 'settings.theme.dark',
};

const LOCALE_LABELS: Record<AppLocale, I18nKey> = {
  en: 'settings.language.en',
  es: 'settings.language.es',
  de: 'settings.language.de',
};

const FONT_LABELS: Record<AppFontName, I18nKey> = {
  system: 'settings.font.system',
  serif: 'settings.font.serif',
  monospace: 'settings.font.monospace',
};

const SCREEN_BACKGROUND_LABELS: Record<ScreenBackgroundOption, I18nKey> = {
  none: 'settings.background.none',
  color: 'settings.background.color',
  default: 'settings.background.default',
  futuristic: 'settings.background.futuristic',
  classic: 'settings.background.classic',
};

const BACKGROUND_COLOR_LABELS: Record<ScreenBackgroundColorPreset, I18nKey> = {
  cream: 'settings.color.cream',
  rose: 'settings.color.rose',
  sage: 'settings.color.sage',
  blue: 'settings.color.blue',
  lavender: 'settings.color.lavender',
  slate: 'settings.color.slate',
};

export default function SettingsScreen() {
  const settings = useAppSettings();
  const { locale, locales, setLocale, t } = useI18n();
  const { font, fonts, setFont } = useFont();
  const { colorScheme, mode, modes, setMode } = useThemeMode();
  const colors = COLORS[colorScheme];

  const localeOptions: ThemeAwareDropdownOption[] = locales.map((locale) => ({
    label: t(LOCALE_LABELS[locale]),
    value: locale,
  }));
  const fontOptions: ThemeAwareDropdownOption[] = fonts.map((fontName) => ({
    label: t(FONT_LABELS[fontName]),
    value: fontName,
  }));
  const screenBackgroundOptions: ThemeAwareDropdownOption[] =
    SCREEN_BACKGROUND_OPTIONS.map((screenBackground) => ({
      label: t(SCREEN_BACKGROUND_LABELS[screenBackground]),
      value: screenBackground,
    }));

  return (
    <ThemeAwareScreen fillAvailableSpace>
      <View style={styles.content}>
        {settings.hasPersistenceError ? (
          <ThemeAwareText accessibilityRole="alert">
            {t('settings.saveError')}
          </ThemeAwareText>
        ) : null}
        <ThemeAwareSettingsSection
          description={t('settings.appearanceDescription')}
          title={t('settings.appearance')}
        >
          <ThemeAwareSettingsRow label={t('settings.theme')}>
            <View style={styles.themeOptions}>
              {modes.map((themeMode) => (
                <ThemeAwareButton
                  accessibilityLabel={t(THEME_LABELS[themeMode])}
                  accessibilityState={{
                    selected: mode === themeMode,
                  }}
                  disabled={mode === themeMode}
                  key={themeMode}
                  onPress={() => setMode(themeMode)}
                  style={styles.themeButton}
                  variant={mode === themeMode ? 'solid' : 'outline'}
                >
                  {t(THEME_LABELS[themeMode])}
                </ThemeAwareButton>
              ))}
            </View>
          </ThemeAwareSettingsRow>
          <ThemeAwareSettingsRow
            description={t('settings.languageDescription')}
            label={t('settings.language')}
          >
            <ThemeAwareDropdown
              onValueChange={(value) => {
                if (!isAppLocale(value)) {
                  throw new Error('Unsupported app language selected.');
                }
                setLocale(value);
              }}
              options={localeOptions}
              placeholder={t('settings.language')}
              selectedValue={locale}
            />
          </ThemeAwareSettingsRow>
          <ThemeAwareSettingsRow
            description={t('settings.fontDescription')}
            label={t('settings.font')}
          >
            <ThemeAwareDropdown
              onValueChange={(value) => {
                if (!isAppFontName(value)) {
                  throw new Error('Unsupported app font selected.');
                }
                setFont(value);
              }}
              options={fontOptions}
              placeholder={t('settings.font')}
              selectedValue={font}
            />
          </ThemeAwareSettingsRow>
        </ThemeAwareSettingsSection>

        <ThemeAwareSettingsSection
          description={t('settings.screenBackgroundDescription')}
          title={t('settings.screenBackground')}
        >
          <ThemeAwareSettingsRow label={t('settings.screenBackground')}>
            <ThemeAwareDropdown
              onValueChange={(value) => {
                if (!isScreenBackgroundOption(value)) {
                  throw new Error('Unsupported screen background selected.');
                }
                settings.setScreenBackground(value);
              }}
              options={screenBackgroundOptions}
              placeholder={t('settings.screenBackground')}
              selectedValue={settings.screenBackground}
            />
          </ThemeAwareSettingsRow>
          {settings.screenBackground === 'color' ? (
            <ThemeAwareSettingsRow label={t('settings.backgroundColor')}>
              <>
                <View style={styles.colorOptions}>
                  {SCREEN_BACKGROUND_COLOR_OPTIONS.map((color) => (
                    <Pressable
                      accessibilityLabel={t(BACKGROUND_COLOR_LABELS[color])}
                      accessibilityRole="radio"
                      accessibilityState={{
                        checked: settings.screenBackgroundColor === color,
                      }}
                      key={color}
                      onPress={() => settings.setScreenBackgroundColor(color)}
                      style={styles.colorOption}
                    >
                      <View
                        style={[
                          styles.colorSwatch,
                          {
                            backgroundColor:
                              SCREEN_BACKGROUND_COLORS[color][colorScheme],
                            borderColor:
                              settings.screenBackgroundColor === color
                                ? colors.tint
                                : colors.border,
                          },
                        ]}
                      />
                      <ThemeAwareText style={styles.colorLabel}>
                        {t(BACKGROUND_COLOR_LABELS[color])}
                      </ThemeAwareText>
                    </Pressable>
                  ))}
                  <Pressable
                    accessibilityLabel={t('settings.color.custom')}
                    accessibilityRole="radio"
                    accessibilityState={{
                      checked: settings.screenBackgroundColor === 'custom',
                    }}
                    onPress={() => settings.setScreenBackgroundColor('custom')}
                    style={styles.colorOption}
                  >
                    <View
                      style={[
                        styles.colorSwatch,
                        {
                          backgroundColor: settings.customScreenBackgroundColor,
                          borderColor:
                            settings.screenBackgroundColor === 'custom'
                              ? colors.tint
                              : colors.border,
                        },
                      ]}
                    />
                    <ThemeAwareText style={styles.colorLabel}>
                      {t('settings.color.custom')}
                    </ThemeAwareText>
                  </Pressable>
                </View>
                {settings.screenBackgroundColor === 'custom' ? (
                  <ThemeAwareColorPicker
                    accessibilityLabel={t('settings.customColorPicker')}
                    hueAccessibilityLabel={t('settings.colorHue')}
                    onColorChange={settings.setCustomScreenBackgroundColor}
                    value={settings.customScreenBackgroundColor}
                  />
                ) : null}
              </>
            </ThemeAwareSettingsRow>
          ) : null}
        </ThemeAwareSettingsSection>
      </View>
    </ThemeAwareScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 24,
  },
  themeOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  themeButton: {
    flex: 1,
  },
  colorOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorOption: {
    alignItems: 'center',
    gap: 6,
    minWidth: 64,
  },
  colorSwatch: {
    borderRadius: 24,
    borderWidth: 2,
    height: 48,
    width: 48,
  },
  colorLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
});
