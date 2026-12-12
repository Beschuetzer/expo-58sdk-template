import { useRelationshipAppUISettings } from './ThemeAwareAppUiProvider';
import { useThemeAwareColors } from './useThemeAwareColors';

export function useThemeAwareTypography() {
  const { getTextColor, textColor } = useThemeAwareColors();
  const { fontFamily } = useRelationshipAppUISettings();

  return {
    color: textColor,
    fontFamily,
    getTextColor,
  } as const;
}
