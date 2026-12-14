export enum Routes {
  AccountTab = '(account)',
}

export const AppRoutePaths = {
  home: '/(tabs)/(home)',
  account: '/(tabs)/(account)/AccountScreen',
  settings: '/(tabs)/(account)/SettingsScreen',
} as const;
