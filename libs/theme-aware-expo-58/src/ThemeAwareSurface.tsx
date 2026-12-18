import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';

import { ThemeAwareTextColorContext } from './ThemeAwareTextColorContext';
import { Box } from './box';
import {
  resolveLegacyColor,
  splitLegacyStyleProps,
  type LegacyStyleProps,
} from './legacyStyle';
import { useColorScheme } from './useColorScheme';

type ThemeAwareSurfaceProps = ComponentProps<typeof Box> &
  LegacyStyleProps & {
    darkBackground?: string;
    lightBackground?: string;
  };

export function ThemeAwareSurface({
  darkBackground = '$backgroundDark950',
  lightBackground = '$backgroundLight0',
  ...props
}: ThemeAwareSurfaceProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const { className, style: explicitStyle, ...styleProps } = props;
  const hasBorderWidth = [
    styleProps.borderWidth,
    styleProps.borderTopWidth,
    styleProps.borderRightWidth,
    styleProps.borderBottomWidth,
    styleProps.borderLeftWidth,
  ].some((width) => width !== undefined);
  const defaultBorderColor =
    hasBorderWidth && styleProps.borderColor === undefined
      ? 'transparent'
      : undefined;
  const { props: boxProps, style: legacyStyle } = splitLegacyStyleProps(
    styleProps,
    colorScheme,
  );

  return (
    <ThemeAwareTextColorContext.Provider value={undefined}>
      <Box
        {...boxProps}
        className={className}
        style={StyleSheet.flatten([
          {
            backgroundColor: resolveLegacyColor(
              colorScheme === 'dark' ? darkBackground : lightBackground,
              colorScheme,
            ),
          },
          defaultBorderColor === undefined
            ? undefined
            : { borderColor: defaultBorderColor },
          legacyStyle,
          explicitStyle,
        ])}
      />
    </ThemeAwareTextColorContext.Provider>
  );
}
