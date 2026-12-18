import { Checkbox } from 'expo-checkbox';
import type { ComponentProps } from 'react';

import { ThemeAwareText } from './ThemeAwareText';
import { COLORS } from './colors';
import { HStack } from './hstack';
import { useThemeAwareColors } from './useThemeAwareColors';

export type ThemeAwareCheckboxProps = Omit<
  ComponentProps<typeof Checkbox>,
  'onValueChange' | 'value'
> & {
  checkboxPosition?: 'left' | 'right';
  label?: string;
  onValueChange: (value: boolean) => void;
  value: boolean;
};

export function ThemeAwareCheckbox({
  accessibilityLabel,
  checkboxPosition = 'left',
  color: checkboxColor,
  label = '',
  onValueChange,
  value,
  ...checkboxProps
}: ThemeAwareCheckboxProps) {
  const { colorScheme } = useThemeAwareColors();
  const resolvedCheckboxColor =
    checkboxColor === undefined ? COLORS[colorScheme].tint : checkboxColor;
  const checkbox = (
    <Checkbox
      {...checkboxProps}
      accessibilityLabel={accessibilityLabel ?? label}
      color={resolvedCheckboxColor}
      onValueChange={onValueChange}
      value={value}
    />
  );
  const labelText = <ThemeAwareText flexShrink={1}>{label}</ThemeAwareText>;

  return (
    <HStack space="sm" className="items-center">
      {checkboxPosition === 'left' ? checkbox : labelText}
      {checkboxPosition === 'left' ? labelText : checkbox}
    </HStack>
  );
}
