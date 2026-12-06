import React from 'react';
import renderer from 'react-test-renderer';

import { ThemeAwareAppUiProvider } from '../src/ThemeAwareAppUiProvider';
import { useThemeAwareI18n } from '../src/useThemeAwareI18n';

function TranslationProbe() {
  const { locale, t } = useThemeAwareI18n();

  return React.createElement('TranslationProbe', {
    locale,
    loading: t('common.loading'),
    openMenu: t('menu.open'),
  });
}

describe('theme-aware-expo-58 translations', () => {
  it('uses English strings and locale when no i18n provider is configured', () => {
    const tree = renderer.create(<TranslationProbe />);

    expect(
      tree.root.find((instance) => String(instance.type) === 'TranslationProbe')
        .props,
    ).toEqual({
      locale: 'en',
      loading: 'Loading...',
      openMenu: 'Open menu',
    });

    tree.unmount();
  });

  it('delegates translations to the configured callback', () => {
    const translate = jest.fn((key: string) => `translated:${key}`);
    const tree = renderer.create(
      <ThemeAwareAppUiProvider locale="fr" translate={translate}>
        <TranslationProbe />
      </ThemeAwareAppUiProvider>,
    );

    expect(
      tree.root.find((instance) => String(instance.type) === 'TranslationProbe')
        .props,
    ).toEqual({
      locale: 'fr',
      loading: 'translated:common.loading',
      openMenu: 'translated:menu.open',
    });
    expect(translate).toHaveBeenCalledWith('common.loading', 'Loading...');

    tree.unmount();
  });

  it('falls back to English when the configured translator misses a key', () => {
    const tree = renderer.create(
      <ThemeAwareAppUiProvider translate={(key) => key}>
        <TranslationProbe />
      </ThemeAwareAppUiProvider>,
    );

    expect(
      tree.root.find((instance) => String(instance.type) === 'TranslationProbe')
        .props,
    ).toEqual({
      locale: 'en',
      loading: 'Loading...',
      openMenu: 'Open menu',
    });

    tree.unmount();
  });
});
