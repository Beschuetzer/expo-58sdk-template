import { APP_FONT_NAMES, useAppSettings } from './appSettings';
import type { AppFontName } from './appSettings';

export const FONT_FAMILIES: Record<AppFontName, string | undefined> = {
  system: undefined,
  serif: 'serif',
  monospace: 'monospace',
};

export function useFont() {
  const { fontName, setFontName } = useAppSettings();

  return {
    font: fontName,
    fonts: APP_FONT_NAMES,
    fontFamily: FONT_FAMILIES[fontName],
    setFont: setFontName,
  } as const;
}
