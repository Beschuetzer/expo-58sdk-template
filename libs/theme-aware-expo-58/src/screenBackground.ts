export const SCREEN_BACKGROUND_OPTIONS = [
  'none',
  'color',
  'default',
  'futuristic',
  'classic',
] as const;
export type ScreenBackgroundOption = (typeof SCREEN_BACKGROUND_OPTIONS)[number];

export const SCREEN_BACKGROUND_COLOR_OPTIONS = [
  'cream',
  'rose',
  'sage',
  'blue',
  'lavender',
  'slate',
] as const;
export type ScreenBackgroundColorPreset =
  (typeof SCREEN_BACKGROUND_COLOR_OPTIONS)[number];
export type ScreenBackgroundColor = ScreenBackgroundColorPreset | 'custom';

export const SCREEN_BACKGROUND_COLORS: Record<
  ScreenBackgroundColorPreset,
  { light: string; dark: string }
> = {
  cream: { light: '#F6F0E5', dark: '#28241C' },
  rose: { light: '#F4E4E6', dark: '#35232B' },
  sage: { light: '#E5ECDF', dark: '#253027' },
  blue: { light: '#E3EDF4', dark: '#22303B' },
  lavender: { light: '#EAE5F2', dark: '#2D2637' },
  slate: { light: '#E5E8ED', dark: '#282D35' },
};

export const DEFAULT_CUSTOM_SCREEN_BACKGROUND_COLOR = '#F6F0E5';

export const SCREEN_BACKGROUND_ARTWORK = {
  default: require('./assets/images/screen-backgrounds/background-default.png'),
  futuristic: require('./assets/images/screen-backgrounds/background-futuristic.png'),
  classic: require('./assets/images/screen-backgrounds/background-classic.png'),
} as const;
