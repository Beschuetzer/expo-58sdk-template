import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemeAwareSurface } from './ThemeAwareSurface';
import { ThemeAwareHeading, ThemeAwareText } from './ThemeAwareText';
import { COLORS } from './colors';
import { useThemeAwareColors } from './useThemeAwareColors';

export type ThemeAwareSettingsSectionProps = {
  children: ReactNode;
  description?: string;
  title: string;
};

export type ThemeAwareSettingsRowProps = {
  children: ReactNode;
  description?: string;
  label: string;
};

export function ThemeAwareSettingsSection({
  children,
  description,
  title,
}: ThemeAwareSettingsSectionProps) {
  const { colorScheme } = useThemeAwareColors();

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <ThemeAwareHeading>{title}</ThemeAwareHeading>
        {description ? <ThemeAwareText>{description}</ThemeAwareText> : null}
      </View>
      <ThemeAwareSurface
        style={[styles.surface, { borderColor: COLORS[colorScheme].border }]}
      >
        {children}
      </ThemeAwareSurface>
    </View>
  );
}

export function ThemeAwareSettingsRow({
  children,
  description,
  label,
}: ThemeAwareSettingsRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.heading}>
        <ThemeAwareText style={styles.label}>{label}</ThemeAwareText>
        {description ? <ThemeAwareText>{description}</ThemeAwareText> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  heading: {
    gap: 4,
  },
  surface: {
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
    padding: 16,
  },
  row: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
});
