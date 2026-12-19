const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const templateSharedTypesName = '@expo-58sdk-template/shared-types';
const templateOAuth2Name = 'oauth2';
const templateOAuth2MobileName = 'oauth2-mobile';
const templateSolutionFileName = 'ExpoSDK58Template.slnx';
const templateAppHostProjectFileName = 'ExpoSDK58Template.AppHost.csproj';
const projectId = '00000000-0000-0000-0000-000000000001';
const expectedOAuthScopes = 'openid profile email offline_access';
const staleOAuthScopes = `${expectedOAuthScopes} relationships:read`;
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
  'apps/mobile/tsconfig.json',
  'README.md',
];
const mobileTypeReferenceFile = 'apps/mobile/features/sample/contract.ts';
const oauth2ReferenceFiles = [
  'apps/api/src/app.ts',
  'apps/api/src/app.spec.ts',
  'apps/api/src/config/env.ts',
  'apps/mobile/app/_layout.tsx',
  'apps/mobile/features/auth/setup.ts',
];
const trackedFiles = [
  ...referenceFiles,
  ...oauth2ReferenceFiles,
  'package-lock.json',
  'apps/api/src/app.ts',
  'apps/mobile/app.json',
  'apps/mobile/eas.json',
  'apps/mobile/package.json',
  mobileTypeReferenceFile,
  'libs/shared-types/package.json',
  'libs/oauth2/package.json',
  'libs/oauth2-mobile/package.json',
  templateSolutionFileName,
  'AppHost/aspire.config.json',
  'AppHost/Program.cs',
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

function createNpmStub(root) {
  const stubDirectory = path.join(root, 'npm-stub');
  const logPath = path.join(stubDirectory, 'install-calls.jsonl');
  const stubScriptPath = path.join(stubDirectory, 'npm-stub.js');
  const npxStubScriptPath = path.join(stubDirectory, 'npx-stub.js');
  fs.mkdirSync(stubDirectory, { recursive: true });

  const stubScript = [
    "const fs = require('node:fs');",
    "const path = require('node:path');",
    'const call = { cwd: process.cwd(), args: process.argv.slice(2) };',
    'fs.appendFileSync(process.env.INIT_TEST_NPM_LOG, `${JSON.stringify(call)}\\n`);',
    "if (call.args[0] === 'run' && call.args[1] === 'prisma:generate') {",
    "  for (const provider of ['mongodb', 'postgresql']) {",
    "    const output = path.join(process.cwd(), 'src', 'generated', provider);",
    '    fs.mkdirSync(output, { recursive: true });',
    "    fs.writeFileSync(path.join(output, 'index.js'), 'export {};');",
    '  }',
    '}',
  ].join('\n');
  const npxStubScript = [
    "const fs = require('node:fs');",
    "const path = require('node:path');",
    "const call = { command: 'npx', cwd: process.cwd(), args: process.argv.slice(2) };",
    'fs.appendFileSync(process.env.INIT_TEST_NPM_LOG, `${JSON.stringify(call)}\\n`);',
    "const appJsonPath = path.join(process.cwd(), 'app.json');",
    "const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));",
    'appJson.expo.extra = appJson.expo.extra ?? {};',
    'appJson.expo.extra.eas = {',
    '  ...appJson.expo.extra.eas,',
    `  projectId: '${projectId}',`,
    '};',
    'fs.writeFileSync(appJsonPath, `${JSON.stringify(appJson, null, 2)}\\n`);',
  ].join('\n');
  fs.writeFileSync(stubScriptPath, `${stubScript}\n`);
  fs.writeFileSync(npxStubScriptPath, `${npxStubScript}\n`);

  if (process.platform === 'win32') {
    fs.writeFileSync(
      path.join(stubDirectory, 'npm.cmd'),
      '@echo off\r\nnode "%INIT_TEST_NPM_STUB_SCRIPT%" %*\r\nexit /b %ERRORLEVEL%\r\n',
    );
    fs.writeFileSync(
      path.join(stubDirectory, 'npx.cmd'),
      '@echo off\r\nnode "%INIT_TEST_NPX_STUB_SCRIPT%" %*\r\nexit /b %ERRORLEVEL%\r\n',
    );
  } else {
    const npmCommandPath = path.join(stubDirectory, 'npm');
    fs.writeFileSync(npmCommandPath, `#!/usr/bin/env node\n${stubScript}\n`);
    fs.chmodSync(npmCommandPath, 0o755);
    const npxCommandPath = path.join(stubDirectory, 'npx');
    fs.writeFileSync(npxCommandPath, `#!/usr/bin/env node\n${npxStubScript}\n`);
    fs.chmodSync(npxCommandPath, 0o755);
  }

  const systemPath = process.env.PATH ?? process.env.Path ?? '';
  return {
    env: {
      ...process.env,
      PATH: `${stubDirectory}${path.delimiter}${systemPath}`,
      INIT_TEST_NPM_LOG: logPath,
      INIT_TEST_NPM_STUB_SCRIPT: stubScriptPath,
      INIT_TEST_NPX_STUB_SCRIPT: npxStubScriptPath,
    },
    logPath,
  };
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
    scripts: {
      'api:build': 'npm run build --workspace=oauth2',
      'test:all':
        'npm run test --workspace=oauth2 && npm run test --workspace=oauth2-mobile',
      typecheck:
        'npm run typecheck --workspace=oauth2 && npm run typecheck --workspace=oauth2-mobile',
    },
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
      [templateOAuth2Name]: '*',
    },
  });
  writeJson(root, 'apps/mobile/package.json', {
    name: 'mobile',
    dependencies: {
      [templateSharedTypesName]: '*',
      [templateOAuth2MobileName]: '*',
    },
  });
  writeText(
    root,
    mobileTypeReferenceFile,
    `import type { Example } from '${templateSharedTypesName}';\n`,
  );
  writeJson(root, 'libs/shared-types/package.json', {
    name: templateSharedTypesName,
  });
  writeJson(root, 'libs/oauth2/package.json', {
    name: templateOAuth2Name,
  });
  writeJson(root, 'libs/oauth2-mobile/package.json', {
    name: templateOAuth2MobileName,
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
          [templateOAuth2Name]: '*',
        },
      },
      'apps/mobile': {
        dependencies: {
          [templateSharedTypesName]: '*',
          [templateOAuth2MobileName]: '*',
        },
      },
      'libs/shared-types': {
        name: templateSharedTypesName,
      },
      'libs/oauth2': {
        name: templateOAuth2Name,
      },
      'libs/oauth2-mobile': {
        name: templateOAuth2MobileName,
      },
      [`node_modules/${templateSharedTypesName}`]: {
        name: templateSharedTypesName,
        resolved: 'libs/shared-types',
        link: true,
      },
      [`node_modules/${templateOAuth2Name}`]: {
        name: templateOAuth2Name,
        resolved: 'libs/oauth2',
        link: true,
      },
      [`node_modules/${templateOAuth2MobileName}`]: {
        name: templateOAuth2MobileName,
        resolved: 'libs/oauth2-mobile',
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
      [templateOAuth2Name]: {
        version: '1.0.0',
        resolved: 'libs/oauth2',
        link: true,
        requires: {},
      },
      [templateOAuth2MobileName]: {
        version: '1.0.0',
        resolved: 'libs/oauth2-mobile',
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
      preview: { env: { EXPO_PUBLIC_OAUTH_SCOPES: staleOAuthScopes } },
      production: { env: { EXPO_PUBLIC_OAUTH_SCOPES: staleOAuthScopes } },
    },
  });
  writeText(
    root,
    oauth2ReferenceFiles[0],
    `import { createOAuth2Router } from '${templateOAuth2Name}';\n`,
  );
  writeText(
    root,
    oauth2ReferenceFiles[1],
    `import { createOAuth2Router } from '${templateOAuth2Name}';\n`,
  );
  writeText(
    root,
    oauth2ReferenceFiles[2],
    `import { loadOAuth2Config } from '${templateOAuth2Name}';\n`,
  );
  writeText(
    root,
    oauth2ReferenceFiles[3],
    `import { OAuth2AuthProvider } from '${templateOAuth2MobileName}';\n`,
  );
  writeText(
    root,
    oauth2ReferenceFiles[4],
    `import { configureOAuth2Mobile } from '${templateOAuth2MobileName}';\n`,
  );
  writeJson(root, 'AppHost/aspire.config.json', {
    appHost: {
      path: templateAppHostProjectFileName,
    },
  });
  writeText(
    root,
    'AppHost/Program.cs',
    fs.readFileSync(
      path.join(__dirname, '..', 'AppHost', 'Program.cs'),
      'utf8',
    ),
  );
  writeText(root, `AppHost/${templateAppHostProjectFileName}`, '<Project />\n');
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

function runInit(fixture, answers, env = process.env, timeout = 10000) {
  return spawnSync(
    process.execPath,
    [path.join(fixture.root, 'scripts', 'init.js')],
    {
      cwd: fixture.root,
      input: `${answers.join('\n')}\n`,
      encoding: 'utf8',
      timeout,
      env,
    },
  );
}

function runGit(root, args, env = process.env) {
  const result = spawnSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    env,
  });
  if (result.error) {
    throw result.error;
  }
  assert.equal(
    result.status,
    0,
    `${result.error ?? ''}\n${result.stdout}\n${result.stderr}`,
  );
  return result.stdout.trim();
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

test('updates the identity-server submodule to the latest main commit', (t) => {
  const fixture = createFixture(t);
  const identityRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'expo-init-submodule-source-'),
  );
  const cloneRoot = path.join(
    os.tmpdir(),
    `expo-init-submodule-clone-${process.pid}-${Date.now()}`,
  );
  t.after(() => fs.rmSync(identityRoot, { recursive: true, force: true }));
  t.after(() => fs.rmSync(cloneRoot, { recursive: true, force: true }));

  runGit(identityRoot, ['init', '--quiet']);
  runGit(identityRoot, ['config', 'user.name', 'Init Test']);
  runGit(identityRoot, ['config', 'user.email', 'init-test@example.test']);
  writeText(identityRoot, 'README.md', 'Local identity test repository\n');
  writeJson(identityRoot, 'package.json', {
    name: 'identity-server-test',
    version: '1.0.0',
    private: true,
  });
  runGit(identityRoot, ['add', '.']);
  runGit(identityRoot, [
    'commit',
    '--quiet',
    '-m',
    'Create test identity repo',
  ]);
  runGit(identityRoot, ['branch', '-M', 'main']);
  const pinnedIdentityCommit = runGit(identityRoot, ['rev-parse', 'HEAD']);

  runGit(fixture.root, ['init', '--quiet']);
  runGit(fixture.root, ['config', 'user.name', 'Init Test']);
  runGit(fixture.root, ['config', 'user.email', 'init-test@example.test']);
  runGit(fixture.root, ['add', '.']);
  runGit(fixture.root, ['commit', '--quiet', '-m', 'Create test template']);
  runGit(fixture.root, [
    '-c',
    'protocol.file.allow=always',
    'submodule',
    'add',
    '--branch',
    'main',
    identityRoot,
    'apps/identity-server',
  ]);
  runGit(fixture.root, ['commit', '--quiet', '-m', 'Add test submodule']);

  writeText(identityRoot, 'README.md', 'Updated identity server on main\n');
  runGit(identityRoot, ['add', 'README.md']);
  runGit(identityRoot, ['commit', '--quiet', '-m', 'Advance main']);
  const latestMainCommit = runGit(identityRoot, ['rev-parse', 'HEAD']);
  assert.notEqual(latestMainCommit, pinnedIdentityCommit);
  runGit(os.tmpdir(), [
    'clone',
    '--quiet',
    '--no-recurse-submodules',
    fixture.root,
    cloneRoot,
  ]);

  const appJson = readJson({ root: cloneRoot }, 'apps/mobile/app.json');
  delete appJson.expo.extra.eas.projectId;
  writeJson(cloneRoot, 'apps/mobile/app.json', appJson);

  const npmStub = createNpmStub(cloneRoot);
  const submoduleEnvironment = {
    ...npmStub.env,
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'protocol.file.allow',
    GIT_CONFIG_VALUE_0: 'always',
  };
  const result = runInit(
    { root: cloneRoot },
    [
      '',
      'initialized-app',
      'com.example.initializedapp',
      'com.example.initializedapp',
      'initializedapp',
      'https://api.example.test',
      'https://identity.example.test',
    ],
    submoduleEnvironment,
    60000,
  );
  assert.equal(
    result.status,
    0,
    `${result.error ?? ''}\n${result.stdout}\n${result.stderr}`,
  );
  assert.ok(
    fs
      .readFileSync(path.join(cloneRoot, 'AppHost', 'Program.cs'), 'utf8')
      .includes('builder.AddMongoDB("initialized-app")'),
    'the MongoDB resource should use the configured Expo slug',
  );
  assert.equal(
    runGit(path.join(cloneRoot, 'apps', 'identity-server'), [
      'rev-parse',
      'HEAD',
    ]),
    latestMainCommit,
  );
  assert.equal(
    runGit(path.join(cloneRoot, 'apps', 'identity-server'), [
      'branch',
      '--show-current',
    ]),
    'main',
    'the identity-server submodule should be checked out on main',
  );
  assert.equal(
    runGit(path.join(cloneRoot, 'apps', 'identity-server'), [
      'rev-parse',
      '--abbrev-ref',
      '--symbolic-full-name',
      '@{upstream}',
    ]),
    'origin/main',
    'the identity-server main branch should track origin/main',
  );
  assert.ok(
    runGit(cloneRoot, ['submodule', 'status', '--recursive']).startsWith(
      `+${latestMainCommit} apps/identity-server`,
    ),
    'the submodule should be initialized at the latest main commit',
  );
  assert.deepEqual(
    fs
      .readFileSync(npmStub.logPath, 'utf8')
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line)),
    [
      {
        cwd: cloneRoot,
        args: ['install', '--no-audit', '--no-fund'],
      },
      {
        command: 'npx',
        cwd: path.join(cloneRoot, 'apps', 'mobile'),
        args: ['--yes', 'eas-cli@latest', 'init'],
      },
      {
        cwd: path.join(cloneRoot, 'apps', 'identity-server'),
        args: ['install', '--no-audit', '--no-fund'],
      },
      {
        cwd: path.join(cloneRoot, 'apps', 'identity-server'),
        args: ['run', 'prisma:generate'],
      },
      {
        cwd: cloneRoot,
        args: ['run', 'lint'],
      },
    ],
    'root dependencies should be installed before EAS initialization, then identity-server dependencies, Prisma clients, and lint autofixes',
  );
  assert.equal(
    readJson({ root: cloneRoot }, 'apps/mobile/app.json').expo.extra.eas
      .projectId,
    projectId,
    'EAS initialization should write the project ID',
  );
});

test('reruns update workspace packages and references consistently', (t) => {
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
    fs
      .readFileSync(path.join(fixture.root, 'AppHost', 'Program.cs'), 'utf8')
      .includes('builder.AddMongoDB("first-app")'),
    'the MongoDB resource should use the first configured Expo slug',
  );
  const firstAppHostProgram = fs.readFileSync(
    path.join(fixture.root, 'AppHost', 'Program.cs'),
    'utf8',
  );
  assert.ok(firstAppHostProgram.includes('.WithDataVolume("first-app-data")'));
  assert.ok(
    firstAppHostProgram.includes(
      'mongo.AddDatabase("first-app-dev", "first-app_dev")',
    ),
  );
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
  const newOAuth2Name = '@second-app/oauth2';
  const newOAuth2MobileName = '@second-app/oauth2-mobile';
  const rootPackage = readJson(fixture, 'package.json');
  const apiPackage = readJson(fixture, 'apps/api/package.json');
  const mobilePackage = readJson(fixture, 'apps/mobile/package.json');
  const sharedTypesPackage = readJson(
    fixture,
    'libs/shared-types/package.json',
  );
  const oauth2Package = readJson(fixture, 'libs/oauth2/package.json');
  const oauth2MobilePackage = readJson(
    fixture,
    'libs/oauth2-mobile/package.json',
  );
  const lockfile = readJson(fixture, 'package-lock.json');
  const appConfig = readJson(fixture, 'apps/mobile/app.json');
  const easConfig = readJson(fixture, 'apps/mobile/eas.json');
  const aspireConfig = readJson(fixture, 'AppHost/aspire.config.json');
  const solutionContents = fs.readFileSync(
    path.join(fixture.root, 'second-app.slnx'),
    'utf8',
  );
  const appHostProgram = fs.readFileSync(
    path.join(fixture.root, 'AppHost', 'Program.cs'),
    'utf8',
  );

  assert.ok(
    appHostProgram.includes('builder.AddMongoDB("second-app")'),
    'rerunning init should update the MongoDB resource to the current Expo slug',
  );
  assert.ok(
    !appHostProgram.includes('builder.AddMongoDB("first-app")'),
    'rerunning init should remove the previous MongoDB resource name',
  );
  assert.ok(appHostProgram.includes('.WithDataVolume("second-app-data")'));
  assert.ok(
    appHostProgram.includes(
      'mongo.AddDatabase("second-app-dev", "second-app_dev")',
    ),
  );
  assert.ok(!appHostProgram.includes('first-app-data'));
  assert.ok(!appHostProgram.includes('first-app_dev'));
  assert.ok(
    appHostProgram.includes(
      'mongo.AddDatabase("identity-server-db", "identity_server")',
    ),
  );
  assert.equal(rootPackage.name, 'second-app');
  assert.equal(apiPackage.dependencies[newSharedTypesName], '*');
  assert.equal(apiPackage.dependencies[newOAuth2Name], '*');
  assert.equal(apiPackage.dependencies[templateOAuth2Name], undefined);
  assert.equal(mobilePackage.dependencies[newOAuth2MobileName], '*');
  assert.equal(mobilePackage.dependencies[templateOAuth2MobileName], undefined);
  assert.equal(mobilePackage.dependencies[newSharedTypesName], '*');
  assert.equal(mobilePackage.dependencies[templateSharedTypesName], undefined);
  assert.equal(sharedTypesPackage.name, newSharedTypesName);
  assert.equal(oauth2Package.name, newOAuth2Name);
  assert.equal(oauth2MobilePackage.name, newOAuth2MobileName);
  assert.equal(lockfile.packages['libs/shared-types'].name, newSharedTypesName);
  assert.equal(lockfile.packages['libs/oauth2'].name, newOAuth2Name);
  assert.equal(
    lockfile.packages['libs/oauth2-mobile'].name,
    newOAuth2MobileName,
  );
  assert.ok(
    lockfile.packages[`node_modules/${newSharedTypesName}`],
    'lockfile workspace link should use the current package name',
  );
  assert.ok(
    lockfile.packages[`node_modules/${newOAuth2Name}`],
    'OAuth2 server workspace link should use the current package name',
  );
  assert.ok(
    lockfile.packages[`node_modules/${newOAuth2MobileName}`],
    'OAuth2 mobile workspace link should use the current package name',
  );
  assert.ok(lockfile.dependencies[newSharedTypesName]);
  assert.ok(lockfile.dependencies[newOAuth2Name]);
  assert.ok(lockfile.dependencies[newOAuth2MobileName]);
  assert.equal(
    lockfile.packages[`node_modules/${templateOAuth2Name}`],
    undefined,
  );
  assert.equal(
    lockfile.packages[`node_modules/${templateOAuth2MobileName}`],
    undefined,
  );
  assert.equal(lockfile.dependencies[templateOAuth2Name], undefined);
  assert.equal(lockfile.dependencies[templateOAuth2MobileName], undefined);
  assert.equal(
    lockfile.packages[`node_modules/${templateSharedTypesName}`],
    undefined,
  );
  assert.equal(
    lockfile.packages['node_modules/@first-app/shared-types'],
    undefined,
  );
  assert.ok(
    rootPackage.scripts['api:build'].includes(`--workspace=${newOAuth2Name}`),
  );
  assert.ok(
    rootPackage.scripts['test:all'].includes(`--workspace=${newOAuth2Name}`),
  );
  assert.ok(
    rootPackage.scripts['test:all'].includes(
      `--workspace=${newOAuth2MobileName}`,
    ),
  );
  const expectedPackageImports = [
    [oauth2ReferenceFiles[0], newOAuth2Name, templateOAuth2Name],
    [oauth2ReferenceFiles[1], newOAuth2Name, templateOAuth2Name],
    [oauth2ReferenceFiles[2], newOAuth2Name, templateOAuth2Name],
    [oauth2ReferenceFiles[3], newOAuth2MobileName, templateOAuth2MobileName],
    [oauth2ReferenceFiles[4], newOAuth2MobileName, templateOAuth2MobileName],
  ];
  for (const [filePath, newName, oldName] of expectedPackageImports) {
    const contents = fs.readFileSync(path.join(fixture.root, filePath), 'utf8');
    assert.ok(contents.includes(`'${newName}'`), filePath);
    assert.ok(!contents.includes(`'${oldName}'`), filePath);
  }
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
    assert.equal(env.EXPO_PUBLIC_OAUTH_SCOPES, expectedOAuthScopes);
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
  const mobileTypeReference = fs.readFileSync(
    path.join(fixture.root, mobileTypeReferenceFile),
    'utf8',
  );
  assert.ok(mobileTypeReference.includes(newSharedTypesName));
  assert.ok(!mobileTypeReference.includes(templateSharedTypesName));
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
  const appHostProgram = fs.readFileSync(
    path.join(fixture.root, 'AppHost', 'Program.cs'),
    'utf8',
  );
  assert.ok(appHostProgram.includes('.WithDataVolume("123-app-data")'));
  assert.ok(
    appHostProgram.includes('mongo.AddDatabase("123-app-dev", "123-app_dev")'),
  );
});

test('missing MongoDB volume fails before modifying project files', (t) => {
  const fixture = createFixture(t);
  const programPath = path.join(fixture.root, 'AppHost', 'Program.cs');
  const program = fs.readFileSync(programPath, 'utf8');
  fs.writeFileSync(
    programPath,
    program.replace('.WithDataVolume("expoSDK58-template-data")', ''),
  );
  const snapshot = captureTrackedFiles(fixture);
  const result = runInit(fixture, [
    'Valid App',
    'valid-app',
    'com.example.app',
    'com.example.app',
    'validapp',
    'https://api.example.test',
    'https://identity.example.test',
  ]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Expected exactly one MongoDB data volume/);
  assertUnchanged(fixture, snapshot);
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
