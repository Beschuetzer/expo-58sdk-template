import { useCallback } from 'react';

import { useRelationshipAppUISettings } from './ThemeAwareAppUiProvider';
import { DEFAULT_THEME_AWARE_TRANSLATIONS } from './translations';
import type { ThemeAwareTranslationKey } from './translations';

export function useThemeAwareI18n() {
  const { locale, translate } = useRelationshipAppUISettings();
  const t = useCallback(
    (key: ThemeAwareTranslationKey) => {
      const fallback = DEFAULT_THEME_AWARE_TRANSLATIONS[key];
      const translated = translate?.(key, fallback);

      return translated && translated !== key ? translated : fallback;
    },
    [translate],
  );

  return { locale, t };
}
