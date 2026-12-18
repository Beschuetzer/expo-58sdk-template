const { withGradleProperties } = require('@expo/config-plugins');

const requiredServiceUrls = ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_IDP_URL'];

function setGradleProperty(properties, key, value) {
  const property = properties.find(
    (item) => item.type === 'property' && item.key === key,
  );
  if (property) {
    property.value = value;
  } else {
    properties.push({ type: 'property', key, value });
  }
}

function withAndroidGradleProperties(config) {
  return withGradleProperties(config, (config) => {
    // AGP already selects Kotlin 2.2.10; align the React Native catalog to it.
    setGradleProperty(config.modResults, 'android.kotlinVersion', '2.2.10');

    if (process.platform === 'win32') {
      // Keep Windows' CMake default path limit for the bundled Ninja version.
      setGradleProperty(
        config.modResults,
        'expo.android.cmakeObjectPathMax',
        '0',
      );
    }

    return config;
  });
}

function validateBuildServiceUrls(environment) {
  const isProductionOrEasBuild =
    environment.EAS_BUILD === 'true' ||
    environment.EXPO_PUBLIC_ENV?.trim().toLowerCase() === 'production';
  if (!isProductionOrEasBuild) return;

  const missing = requiredServiceUrls.filter(
    (name) => !environment[name]?.trim(),
  );
  if (missing.length > 0) {
    throw new Error(`Production and EAS builds require ${missing.join(', ')}.`);
  }
}

module.exports = ({ config }) => {
  const environment = process.env;
  validateBuildServiceUrls(environment);
  const oauthScheme = environment.EXPO_PUBLIC_OAUTH_SCHEME?.trim();

  const updatedConfig = {
    ...config,
    ...(oauthScheme ? { scheme: oauthScheme } : {}),
    plugins: [
      ...(config.plugins ?? []),
      [
        'expo-notifications',
        {
          defaultChannel: 'default',
          mode:
            environment.EAS_BUILD_PROFILE === 'production'
              ? 'production'
              : 'development',
        },
      ],
    ],
  };

  return withAndroidGradleProperties(updatedConfig);
};
