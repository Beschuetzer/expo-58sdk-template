import type { ComponentProps } from 'react';
import { useContext } from 'react';
import { StyleSheet } from 'react-native';

import { ThemeAwareTextColorContext } from './ThemeAwareTextColorContext';
import {
  resolveLegacyColor,
  splitLegacyStyleProps,
  type LegacyStyleProps,
} from './legacyStyle';
import { Text } from './text';
import { useThemeAwareColors } from './useThemeAwareColors';
import { useThemeAwareTypography } from './useThemeAwareTypography';

type ThemeAwareHeadingProps = ComponentProps<typeof Text> & LegacyStyleProps;

export function ThemeAwareHeading(props: ThemeAwareHeadingProps) {
  const { colorScheme } = useThemeAwareColors();
  const { color: themeColor, fontFamily } = useThemeAwareTypography();
  const inheritedColor = useContext(ThemeAwareTextColorContext);
  const {
    className,
    color: explicitColor,
    style: explicitStyle,
    ...styleProps
  } = props;
  const color = explicitColor ?? inheritedColor ?? themeColor;
  const { props: textProps, style: legacyStyle } = splitLegacyStyleProps(
    { ...styleProps, color },
    colorScheme,
  );

  return (
    <Text
      {...textProps}
      className={`text-xl ${className ?? ''}`}
      style={StyleSheet.flatten([
        {
          color: resolveLegacyColor(color, colorScheme),
          fontFamily,
          fontSize: 20,
        },
        legacyStyle,
        explicitStyle,
      ])}
    />
  );
}
