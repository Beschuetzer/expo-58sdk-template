import { createContext, useContext, useMemo, type ReactNode } from 'react';

import type { ColorScheme } from './colors';
import {
  DEFAULT_CUSTOM_SCREEN_BACKGROUND_COLOR,
  type ScreenBackgroundColor,
  type ScreenBackgroundOption,
} from './screenBackground';
import {
  DEFAULT_TILE_GRADIENT_SETTINGS,
  type TileGradientSettings,
} from './tileGradient';
import type { ThemeAwareTranslate } from './translations';

export type RelationshipAppUISettings = {
  colorScheme?: ColorScheme;
  fontFamily?: string;
  locale: string;
  screenBackground: ScreenBackgroundOption;
  screenBackgroundColor: ScreenBackgroundColor;
  customScreenBackgroundColor: string;
  tileSet: string;
  tileGradientsEnabled: boolean;
  tileGradientSettings: TileGradientSettings;
  translate?: ThemeAwareTranslate;
};

export type ThemeAwareAppUiProviderProps = {
  children: ReactNode;
  colorScheme?: ColorScheme;
  fontFamily?: string;
  locale?: string;
  screenBackground?: ScreenBackgroundOption;
  screenBackgroundColor?: ScreenBackgroundColor;
  customScreenBackgroundColor?: string;
  tileSet?: string;
  tileGradientsEnabled?: boolean;
  tileGradientSettings?: TileGradientSettings;
  translate?: ThemeAwareTranslate;
};

const DEFAULT_SETTINGS: RelationshipAppUISettings = {
  locale: 'en',
  screenBackground: 'none',
  screenBackgroundColor: 'cream',
  customScreenBackgroundColor: DEFAULT_CUSTOM_SCREEN_BACKGROUND_COLOR,
  tileSet: 'default',
  tileGradientsEnabled: DEFAULT_TILE_GRADIENT_SETTINGS.enabled,
  tileGradientSettings: DEFAULT_TILE_GRADIENT_SETTINGS,
};

const RelationshipAppUISettingsContext =
  createContext<RelationshipAppUISettings>(DEFAULT_SETTINGS);

export function ThemeAwareAppUiProvider({
  children,
  colorScheme,
  fontFamily,
  locale,
  screenBackground,
  screenBackgroundColor,
  customScreenBackgroundColor,
  tileSet,
  tileGradientsEnabled,
  tileGradientSettings,
  translate,
}: ThemeAwareAppUiProviderProps) {
  const parentSettings = useContext(RelationshipAppUISettingsContext);
  const settings = useMemo(
    () => ({
      ...parentSettings,
      ...(colorScheme === undefined ? {} : { colorScheme }),
      ...(fontFamily === undefined ? {} : { fontFamily }),
      ...(locale === undefined ? {} : { locale }),
      ...(screenBackground === undefined ? {} : { screenBackground }),
      ...(screenBackgroundColor === undefined ? {} : { screenBackgroundColor }),
      ...(customScreenBackgroundColor === undefined
        ? {}
        : { customScreenBackgroundColor }),
      ...(tileSet === undefined ? {} : { tileSet }),
      ...(tileGradientsEnabled === undefined ? {} : { tileGradientsEnabled }),
      ...(tileGradientSettings === undefined ? {} : { tileGradientSettings }),
      ...(translate === undefined ? {} : { translate }),
    }),
    [
      parentSettings,
      colorScheme,
      fontFamily,
      locale,
      screenBackground,
      screenBackgroundColor,
      customScreenBackgroundColor,
      tileSet,
      tileGradientsEnabled,
      tileGradientSettings,
      translate,
    ],
  );

  return (
    <RelationshipAppUISettingsContext.Provider value={settings}>
      {children}
    </RelationshipAppUISettingsContext.Provider>
  );
}

export function useRelationshipAppUISettings() {
  return useContext(RelationshipAppUISettingsContext);
}
