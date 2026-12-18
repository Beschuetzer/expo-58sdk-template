export const DEFAULT_THEME_AWARE_TRANSLATIONS = {
  'common.backToTop': 'Back to top',
  'common.clear': 'Clear',
  'common.done': 'Done',
  'common.filterAndSort': 'Filter and Sort',
  'common.filters': 'Filters',
  'common.loading': 'Loading...',
  'common.search': 'Search',
  'common.sort': 'Sort',
  'datePicker.cancel': 'Cancel',
  'datePicker.clear': 'Clear date',
  'datePicker.confirm': 'Done',
  'datePicker.open': 'Open date picker',
  'datePicker.placeholder': 'Select a date',
  'datePicker.title': 'Select a date',
  'dateTimePicker.cancel': 'Cancel',
  'dateTimePicker.clear': 'Clear date and time',
  'dateTimePicker.confirm': 'Done',
  'dateTimePicker.open': 'Open date and time picker',
  'dateTimePicker.placeholder': 'Select a date and time',
  'dateTimePicker.title': 'Select a date and time',
  'detailNavigation.loadMoreError': 'Could not load another item.',
  'detailNavigation.next': 'Next item',
  'detailNavigation.previous': 'Previous item',
  'menu.close': 'Close menu',
  'menu.moreActions': 'More menu actions',
  'menu.open': 'Open menu',
  'paymentRequests.retry': 'Try again',
} as const;

export type ThemeAwareTranslationKey =
  keyof typeof DEFAULT_THEME_AWARE_TRANSLATIONS;

export type ThemeAwareTranslate = (
  key: ThemeAwareTranslationKey,
  defaultValue: string,
) => string | null | undefined;
