const appConfig = require('./app.config');
const easConfig = require('./eas.json');

const environmentNames = [
  'EAS_BUILD',
  'EAS_BUILD_PROFILE',
  'EXPO_PUBLIC_API_URL',
  'EXPO_PUBLIC_ENV',
  'EXPO_PUBLIC_IDP_URL',
];
const originalEnvironment = Object.fromEntries(
  environmentNames.map((name) => [name, process.env[name]]),
);

beforeEach(() => {
  for (const name of environmentNames) {
    delete process.env[name];
  }
});

afterAll(() => {
  for (const name of environmentNames) {
    const value = originalEnvironment[name];
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  }
});

test('production builds require both service URLs', () => {
  process.env.EXPO_PUBLIC_ENV = 'production';

  expect(() => appConfig({ config: {} })).toThrow(
    'Production and EAS builds require EXPO_PUBLIC_API_URL, EXPO_PUBLIC_IDP_URL.',
  );
});

test('EAS builds require both service URLs', () => {
  process.env.EAS_BUILD = 'true';

  expect(() => appConfig({ config: {} })).toThrow(
    'Production and EAS builds require EXPO_PUBLIC_API_URL, EXPO_PUBLIC_IDP_URL.',
  );
});

test('production builds accept configured service URLs', () => {
  process.env.EXPO_PUBLIC_ENV = 'production';
  process.env.EAS_BUILD_PROFILE = 'production';
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  process.env.EXPO_PUBLIC_IDP_URL = 'https://identity.example.test';

  const result = appConfig({ config: {} });

  expect(result.plugins).toContainEqual([
    'expo-notifications',
    { defaultChannel: 'default', mode: 'production' },
  ]);
});

test('local development does not use expo-build-properties', () => {
  process.env.EXPO_PUBLIC_ENV = 'development';

  const { expo } = require('./app.json');
  const result = appConfig({
    config: {
      ...expo,
      plugins: [...expo.plugins, ['existing-plugin', {}]],
    },
  });

  expect(result.plugins).toContainEqual(['existing-plugin', {}]);
  expect(result.plugins).not.toContainEqual(
    expect.arrayContaining(['expo-build-properties']),
  );
  expect(result.mods.android.gradleProperties).toBeDefined();
  expect(result.plugins).toContainEqual([
    'expo-notifications',
    { defaultChannel: 'default', mode: 'development' },
  ]);
});

test('checked-in EAS profiles leave service URLs for initialization', () => {
  for (const profileName of ['preview', 'production']) {
    const environment = easConfig.build[profileName].env;

    expect(environment.EXPO_PUBLIC_API_URL).toBeUndefined();
    expect(environment.EXPO_PUBLIC_IDP_URL).toBeUndefined();
  }
});
