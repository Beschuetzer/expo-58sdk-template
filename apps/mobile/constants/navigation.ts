export enum Routes {
  AccountTab = '(account)',
}

export const AppRoutePaths = {
  home: '/(tabs)/(home)/index',
  account: '/(tabs)/(account)/AccountScreen',
  settings: '/(tabs)/(account)/SettingsScreen',
} as const;
