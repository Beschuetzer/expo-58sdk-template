import { ActivityIndicator } from 'react-native';

import { COLORS } from './colors';
import { useThemeAwareColors } from './useThemeAwareColors';
import { useThemeAwareI18n } from './useThemeAwareI18n';

export function ThemeAwareLoadingIndicator({
  size = 'large',
  testID,
}: {
  size?: 'small' | 'large';
  testID?: string;
}) {
  const { colorScheme } = useThemeAwareColors();
  const { t } = useThemeAwareI18n();

  return (
    <ActivityIndicator
      accessibilityLabel={t('common.loading')}
      color={COLORS[colorScheme].tint}
      size={size}
      testID={testID}
    />
  );
}
