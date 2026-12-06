const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const templateSharedTypesName = '@expo-58sdk-template/shared-types';
const templateSolutionFileName = 'ExpoSDK58Template.slnx';
const templateAppHostProjectFileName = 'ExpoSDK58Template.AppHost.csproj';
const projectId = '00000000-0000-0000-0000-000000000001';
const referenceFiles = [
  'AGENTS.md',
  'package.json',
  'apps/api/package.json',
  'apps/api/src/features/notifications/expoPush.ts',
  'apps/api/src/logging.ts',
  'apps/api/src/routes/health.ts',
  'apps/api/src/routes/mobileLogs.spec.ts',
  'apps/api/tsconfig.build.json',
  'apps/api/tsconfig.json',
  'README.md',
];
const trackedFiles = [
  ...referenceFiles,
  'package-lock.json',
  'apps/mobile/app.json',
  'apps/mobile/eas.json',
  'libs/shared-types/package.json',
  templateSolutionFileName,
  'AppHost/aspire.config.json',
  `AppHost/${templateAppHostProjectFileName}`,
];

function writeJson(root, relativePath, document) {
  const filePath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(document, null, 2)}\n`);
}

function writeText(root, relativePath, contents) {
  const filePath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, contents);
}

function createFixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-init-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const scriptsPath = path.join(root, 'scripts');
  fs.mkdirSync(scriptsPath, { recursive: true });
  fs.copyFileSync(
    path.join(__dirname, 'init.js'),
    path.join(scriptsPath, 'init.js'),
  );

  writeJson(root, 'package.json', {
    name: 'starter-template',
    jest: {
      moduleNameMapper: {
        [`^${templateSharedTypesName}$`]: '<rootDir>/libs/shared-types',
      },
    },
  });
  writeJson(root, 'apps/api/package.json', {
    name: 'api',
    dependencies: {
      [templateSharedTypesName]: '*',
    },
  });
  writeJson(root, 'libs/shared-types/package.json', {
    name: templateSharedTypesName,
  });
  writeJson(root, 'package-lock.json', {
    name: 'starter-template',
    lockfileVersion: 2,
    requires: true,
    packages: {
      '': {
        name: 'starter-template',
        dependencies: {},
      },
      'apps/api': {
        dependencies: {
          [templateSharedTypesName]: '*',
        },
      },
      'libs/shared-types': {
        name: templateSharedTypesName,
      },
      [`node_modules/${templateSharedTypesName}`]: {
        name: templateSharedTypesName,
        resolved: 'libs/shared-types',
        link: true,
      },
    },
    dependencies: {
      [templateSharedTypesName]: {
        version: '1.0.0',
        resolved: 'libs/shared-types',
        link: true,
        requires: {},
      },
    },
  });
  writeJson(root, 'apps/mobile/app.json', {
    expo: {
      name: 'Configured Starter Name',
      slug: 'starter-template',
      scheme: 'starter',
      ios: {},
      android: {},
      extra: {
        eas: {
          projectId,
        },
      },
    },
  });
  writeJson(root, 'apps/mobile/eas.json', {
    build: {
      preview: { env: {} },
      production: { env: {} },
    },
  });
  writeJson(root, 'AppHost/aspire.config.json', {
    appHost: {
      path: templateAppHostProjectFileName,
    },
  });
  writeText(
    root,
    `AppHost/${templateAppHostProjectFileName}`,
    '<Project />\n',
  );
  writeText(
    root,
    templateSolutionFileName,
    `<Solution>\n  <Project Path="AppHost/${templateAppHostProjectFileName}" />\n</Solution>\n`,
  );

  for (const relativePath of referenceFiles) {
    if (
      relativePath === 'package.json' ||
      relativePath === 'apps/api/package.json'
    ) {
      continue;
    }

    writeText(root, relativePath, `${templateSharedTypesName}\n`);
  }

  return { root };
}

function runInit(fixture, answers) {
  return spawnSync(
    process.execPath,
    [path.join(fixture.root, 'scripts', 'init.js')],
    {
      cwd: fixture.root,
      input: `${answers.join('\n')}\n`,
      encoding: 'utf8',
      timeout: 10000,
    },
  );
}

function readJson(fixture, relativePath) {
  return JSON.parse(
    fs.readFileSync(path.join(fixture.root, relativePath), 'utf8'),
  );
}

function captureTrackedFiles(fixture) {
  return new Map(
    [...new Set(trackedFiles)].map((relativePath) => [
      relativePath,
      fs.readFileSync(path.join(fixture.root, relativePath), 'utf8'),
    ]),
  );
}

function assertUnchanged(fixture, snapshot) {
  for (const [relativePath, contents] of snapshot) {
    assert.equal(
      fs.readFileSync(path.join(fixture.root, relativePath), 'utf8'),
      contents,
      `${relativePath} should not change when validation fails`,
    );
  }
}

function assertRejectedBeforeWrites(t, answers, expectedMessage) {
  const fixture = createFixture(t);
  const snapshot = captureTrackedFiles(fixture);
  const result = runInit(fixture, answers);
  const output = `${result.stdout}\n${result.stderr}`;

  assert.equal(result.status, 1, output);
  assert.ok(output.includes(expectedMessage), output);
  assertUnchanged(fixture, snapshot);
}

test('reruns update the shared-types package and references consistently', (t) => {
  const fixture = createFixture(t);
  const firstRun = runInit(fixture, [
    '',
    'first-app',
    'com.example.firstapp',
    'com.example.firstapp',
    'firstapp',
    'https://api.example.test/v1/',
    'https://identity.example.test/tenant/',
  ]);
  assert.equal(firstRun.status, 0, `${firstRun.stdout}\n${firstRun.stderr}`);
  assert.ok(
    fs.existsSync(path.join(fixture.root, 'first-app.slnx')),
    'solution file should be renamed to the first Expo slug',
  );
  assert.ok(
    !fs.existsSync(path.join(fixture.root, templateSolutionFileName)),
    'template solution filename should be removed',
  );
  assert.ok(
    fs.existsSync(
      path.join(fixture.root, 'AppHost', 'first-app.AppHost.csproj'),
    ),
    'AppHost project file should be renamed to the first Expo slug',
  );
  assert.ok(
    !fs.existsSync(
      path.join(fixture.root, 'AppHost', templateAppHostProjectFileName),
    ),
    'template AppHost project filename should be removed',
  );
  assert.equal(
    readJson(fixture, 'AppHost/aspire.config.json').appHost.path,
    'first-app.AppHost.csproj',
  );
  assert.ok(
    fs
      .readFileSync(path.join(fixture.root, 'first-app.slnx'), 'utf8')
      .includes('AppHost/first-app.AppHost.csproj'),
    'solution project reference should use the renamed AppHost file',
  );

  const secondRun = runInit(fixture, [
    'Second App',
    'second-app',
    'com.example.secondapp',
    'com.example.secondapp',
    'secondapp',
    'https://api.example.test/v2',
    'https://identity.example.test/tenant',
  ]);
  assert.equal(secondRun.status, 0, `${secondRun.stdout}\n${secondRun.stderr}`);

  const newSharedTypesName = '@second-app/shared-types';
  const rootPackage = readJson(fixture, 'package.json');
  const apiPackage = readJson(fixture, 'apps/api/package.json');
  const sharedTypesPackage = readJson(
    fixture,
    'libs/shared-types/package.json',
  );
  const lockfile = readJson(fixture, 'package-lock.json');
  const appConfig = readJson(fixture, 'apps/mobile/app.json');
  const easConfig = readJson(fixture, 'apps/mobile/eas.json');
  const aspireConfig = readJson(fixture, 'AppHost/aspire.config.json');
  const solutionContents = fs.readFileSync(
    path.join(fixture.root, 'second-app.slnx'),
    'utf8',
  );

  assert.equal(rootPackage.name, 'second-app');
  assert.equal(apiPackage.dependencies[newSharedTypesName], '*');
  assert.equal(sharedTypesPackage.name, newSharedTypesName);
  assert.equal(lockfile.packages['libs/shared-types'].name, newSharedTypesName);
  assert.ok(
    lockfile.packages[`node_modules/${newSharedTypesName}`],
    'lockfile workspace link should use the current package name',
  );
  assert.ok(lockfile.dependencies[newSharedTypesName]);
  assert.equal(
    lockfile.packages[`node_modules/${templateSharedTypesName}`],
    undefined,
  );
  assert.equal(
    lockfile.packages['node_modules/@first-app/shared-types'],
    undefined,
  );
  assert.equal(appConfig.expo.name, 'Second App');
  assert.equal(appConfig.expo.slug, 'second-app');
  assert.ok(
    fs.existsSync(path.join(fixture.root, 'second-app.slnx')),
    'solution file should be renamed to the current Expo slug on reruns',
  );
  assert.ok(
    !fs.existsSync(path.join(fixture.root, 'first-app.slnx')),
    'the previous solution filename should be removed on reruns',
  );
  assert.ok(
    fs.existsSync(
      path.join(fixture.root, 'AppHost', 'second-app.AppHost.csproj'),
    ),
    'AppHost project file should be renamed to the current Expo slug on reruns',
  );
  assert.ok(
    !fs.existsSync(
      path.join(fixture.root, 'AppHost', 'first-app.AppHost.csproj'),
    ),
    'the previous AppHost project filename should be removed on reruns',
  );
  assert.equal(aspireConfig.appHost.path, 'second-app.AppHost.csproj');
  assert.ok(
    solutionContents.includes('AppHost/second-app.AppHost.csproj'),
    'solution project reference should use the current AppHost filename',
  );
  assert.ok(
    !solutionContents.includes('AppHost/first-app.AppHost.csproj'),
    'solution project reference should not retain the previous AppHost filename',
  );

  for (const profileName of ['preview', 'production']) {
    const env = easConfig.build[profileName].env;
    assert.equal(env.EXPO_PUBLIC_API_URL, 'https://api.example.test/v2');
    assert.equal(
      env.EXPO_PUBLIC_IDP_URL,
      'https://identity.example.test/tenant',
    );
    assert.equal(
      env.EXPO_PUBLIC_OAUTH_AUDIENCE,
      'https://identity.example.test/tenant/resources/api',
    );
    assert.equal(env.EXPO_PUBLIC_OAUTH_SCHEME, 'secondapp');
  }

  for (const relativePath of referenceFiles) {
    const contents = fs.readFileSync(
      path.join(fixture.root, relativePath),
      'utf8',
    );
    assert.ok(contents.includes(newSharedTypesName), relativePath);
    assert.ok(!contents.includes('@first-app/shared-types'), relativePath);
    assert.ok(!contents.includes(templateSharedTypesName), relativePath);
  }
});

test('numeric slugs produce valid default identifiers and schemes', (t) => {
  const fixture = createFixture(t);
  const result = runInit(fixture, [
    'Numeric App',
    '123-app',
    '',
    '',
    '',
    'https://api.example.test',
    'https://identity.example.test',
  ]);

  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);

  const appConfig = readJson(fixture, 'apps/mobile/app.json');
  assert.equal(appConfig.expo.ios.bundleIdentifier, 'com.app123app');
  assert.equal(appConfig.expo.android.package, 'com.app123app');
  assert.equal(appConfig.expo.scheme, 'app123app');
});

test('invalid app identities fail before writing project files', (t) => {
  const cases = [
    {
      answers: ['Valid App', 'bad slug'],
      message: 'Expo slug must be 1-50',
    },
    {
      answers: ['Valid App', 'valid-app', 'com..invalid'],
      message: 'iOS bundle identifier must be',
    },
    {
      answers: [
        'Valid App',
        'valid-app',
        'com.example.app',
        'com.1invalid.app',
      ],
      message: 'Android package must be',
    },
    {
      answers: [
        'Valid App',
        'valid-app',
        'com.example.app',
        'com.example.app',
        '1invalid',
      ],
      message: 'Deep-link scheme must start with a letter',
    },
  ];

  for (const { answers, message } of cases) {
    assertRejectedBeforeWrites(t, answers, message);
  }
});

test('service URLs with queries or fragments fail before writing files', (t) => {
  assertRejectedBeforeWrites(
    t,
    [
      'Valid App',
      'valid-app',
      'com.example.app',
      'com.example.app',
      'validapp',
      'https://api.example.test',
      'https://identity.example.test?tenant=example',
    ],
    'OAuth/OIDC issuer URL must be an absolute HTTP or HTTPS URL without credentials, a query, or a fragment.',
  );
});
