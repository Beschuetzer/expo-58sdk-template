const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { stdin: input, stdout: output } = require('node:process');
const readline = require('node:readline/promises');

const root = path.resolve(__dirname, '..');
const appHostRoot = path.join(root, 'AppHost');
const appHostProgramPath = path.join(appHostRoot, 'Program.cs');
const rootPackagePath = path.join(root, 'package.json');
const lockfilePath = path.join(root, 'package-lock.json');
const aspireConfigPath = path.join(appHostRoot, 'aspire.config.json');
const sharedTypesPackagePath = path.join(
  root,
  'libs',
  'shared-types',
  'package.json',
);
const oauth2PackagePath = path.join(root, 'libs', 'oauth2', 'package.json');
const oauth2MobilePackagePath = path.join(
  root,
  'libs',
  'oauth2-mobile',
  'package.json',
);
const identityServerRoot = path.join(root, 'apps', 'identity-server');
const identityServerPackagePath = path.join(identityServerRoot, 'package.json');
const apiPackagePath = path.join(root, 'apps', 'api', 'package.json');
const mobilePackagePath = path.join(root, 'apps', 'mobile', 'package.json');
const mobileAppConfigPath = path.join(root, 'apps', 'mobile', 'app.json');
const mobileRoot = path.dirname(mobileAppConfigPath);
const easConfigPath = path.join(root, 'apps', 'mobile', 'eas.json');
const sharedTypesReferenceFiles = [
  path.join(root, 'AGENTS.md'),
  rootPackagePath,
  apiPackagePath,
  path.join(
    root,
    'apps',
    'api',
    'src',
    'features',
    'notifications',
    'expoPush.ts',
  ),
  path.join(root, 'apps', 'api', 'src', 'logging.ts'),
  path.join(root, 'apps', 'api', 'src', 'routes', 'health.ts'),
  path.join(root, 'apps', 'api', 'src', 'routes', 'mobileLogs.spec.ts'),
  path.join(root, 'apps', 'api', 'tsconfig.build.json'),
  path.join(root, 'apps', 'api', 'tsconfig.json'),
  path.join(root, 'apps', 'mobile', 'tsconfig.json'),
  path.join(root, 'README.md'),
];
const mobileSourceDirectories = [
  '__mocks__',
  '__tests__',
  'app',
  'components',
  'constants',
  'features',
  'state',
  'types',
  'utils',
];
const oauth2ReferenceFiles = [
  path.join(root, 'apps', 'api', 'src', 'app.ts'),
  path.join(root, 'apps', 'api', 'src', 'app.spec.ts'),
  path.join(root, 'apps', 'api', 'src', 'config', 'env.ts'),
  path.join(root, 'apps', 'mobile', 'app', '_layout.tsx'),
  path.join(root, 'apps', 'mobile', 'features', 'auth', 'setup.ts'),
];
const EAS_PROJECT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OAUTH_SCOPES = 'openid profile email offline_access';
const EXPO_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IOS_BUNDLE_IDENTIFIER_PATTERN =
  /^[A-Za-z0-9][A-Za-z0-9-]*(?:\.[A-Za-z0-9][A-Za-z0-9-]*)+$/;
const ANDROID_PACKAGE_PATTERN =
  /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/;
const DEEP_LINK_SCHEME_PATTERN = /^[A-Za-z][A-Za-z0-9+.-]*$/;

function isValidEasProjectId(projectId) {
  return (
    typeof projectId === 'string' && EAS_PROJECT_ID_PATTERN.test(projectId)
  );
}

function ensureEasProject() {
  const appConfig = JSON.parse(fs.readFileSync(mobileAppConfigPath, 'utf8'));
  const projectId = appConfig.expo.extra?.eas?.projectId;
  if (isValidEasProjectId(projectId)) {
    return projectId;
  }

  console.log('\nCreate or link the EAS project for this app:');
  const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const result = spawnSync(command, ['--yes', 'eas-cli@latest', 'init'], {
    cwd: mobileRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.error) {
    throw new Error(
      `Unable to start EAS project initialization: ${result.error.message}`,
    );
  }
  if (result.status !== 0) {
    throw new Error('EAS project initialization failed.');
  }

  const updatedConfig = JSON.parse(
    fs.readFileSync(mobileAppConfigPath, 'utf8'),
  );
  const initializedProjectId = updatedConfig.expo.extra?.eas?.projectId;
  if (!isValidEasProjectId(initializedProjectId)) {
    throw new Error(
      'EAS did not write a valid project ID to apps/mobile/app.json.',
    );
  }

  return initializedProjectId;
}

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

function compactIdentifier(value) {
  return value.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
}

function validateExpoSlug(slug) {
  if (slug.length > 50 || !EXPO_SLUG_PATTERN.test(slug)) {
    throw new Error(
      'Expo slug must be 1-50 lowercase letters or numbers separated by single hyphens.',
    );
  }
}

function validateIosBundleIdentifier(identifier) {
  if (!IOS_BUNDLE_IDENTIFIER_PATTERN.test(identifier)) {
    throw new Error(
      'iOS bundle identifier must be dot-separated segments beginning with a letter and containing only letters, numbers, or hyphens.',
    );
  }
}

function validateAndroidPackage(packageName) {
  if (!ANDROID_PACKAGE_PATTERN.test(packageName)) {
    throw new Error(
      'Android package must be dot-separated segments beginning with a letter and containing only letters, numbers, or underscores.',
    );
  }
}

function validateDeepLinkScheme(scheme) {
  if (!DEEP_LINK_SCHEME_PATTERN.test(scheme)) {
    throw new Error(
      'Deep-link scheme must start with a letter and contain only letters, numbers, "+", ".", or "-".',
    );
  }
}

function runIdentityServerGitCommand(args, description) {
  const result = spawnSync('git', ['-C', identityServerRoot, ...args], {
    cwd: root,
    stdio: 'inherit',
  });
  if (result.error) {
    throw new Error(`Unable to ${description}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${description} failed.`);
  }
}

function initializeSubmodules() {
  const gitmodulesPath = path.join(root, '.gitmodules');
  if (!fs.existsSync(gitmodulesPath)) {
    return false;
  }

  const result = spawnSync(
    'git',
    ['submodule', 'update', '--init', '--recursive'],
    {
      cwd: root,
      stdio: 'inherit',
    },
  );
  if (result.error) {
    throw new Error(
      `Unable to start Git submodule initialization: ${result.error.message}`,
    );
  }
  if (result.status !== 0) {
    throw new Error(
      'Git submodule initialization failed. Run "git submodule update --init --recursive" from the repository root and retry.',
    );
  }

  const identityServerResult = spawnSync(
    'git',
    ['submodule', 'update', '--remote', '--', 'apps/identity-server'],
    {
      cwd: root,
      stdio: 'inherit',
    },
  );
  if (identityServerResult.error) {
    throw new Error(
      `Unable to start identity-server branch update: ${identityServerResult.error.message}`,
    );
  }
  if (identityServerResult.status !== 0) {
    throw new Error(
      'Identity-server submodule update failed. Run "git submodule update --remote -- apps/identity-server" from the repository root and retry.',
    );
  }

  const mainBranchResult = spawnSync(
    'git',
    [
      '-C',
      identityServerRoot,
      'show-ref',
      '--verify',
      '--quiet',
      'refs/heads/main',
    ],
    {
      cwd: root,
      stdio: 'ignore',
    },
  );
  if (mainBranchResult.error) {
    throw new Error(
      `Unable to check the identity-server main branch: ${mainBranchResult.error.message}`,
    );
  }

  if (mainBranchResult.status === 1) {
    runIdentityServerGitCommand(
      ['switch', '--track', '--create', 'main', 'origin/main'],
      'create the identity-server main branch',
    );
  } else if (mainBranchResult.status === 0) {
    runIdentityServerGitCommand(
      ['switch', 'main'],
      'switch to the identity-server main branch',
    );
    runIdentityServerGitCommand(
      ['merge', '--ff-only', 'origin/main'],
      'fast-forward the identity-server main branch',
    );
  } else {
    throw new Error(
      'Unable to determine whether the identity-server main branch exists.',
    );
  }

  runIdentityServerGitCommand(
    ['branch', '--set-upstream-to=origin/main', 'main'],
    'configure the identity-server main branch to track origin/main',
  );

  return true;
}

function runNpmCommand(directory, args, label) {
  const command = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = spawnSync(command, args, {
    cwd: directory,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.error) {
    throw new Error(`Unable to start ${label}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} failed.`);
  }
}

function runNpmInstall(directory, label) {
  runNpmCommand(
    directory,
    ['install', '--no-audit', '--no-fund'],
    `${label} dependency installation`,
  );
}

function ensureIdentityServerPrismaClients() {
  const generatedClientPaths = ['mongodb', 'postgresql'].map((provider) =>
    path.join(identityServerRoot, 'src', 'generated', provider, 'index.js'),
  );
  if (generatedClientPaths.every((filePath) => fs.existsSync(filePath))) {
    return;
  }

  console.log('\nGenerating identity-server Prisma clients...');
  runNpmCommand(
    identityServerRoot,
    ['run', 'prisma:generate'],
    'Identity-server Prisma client generation',
  );

  if (!generatedClientPaths.every((filePath) => fs.existsSync(filePath))) {
    throw new Error(
      'Identity-server Prisma client generation completed without producing both generated clients.',
    );
  }
}

function installRootWorkspaceDependencies() {
  console.log('\nInstalling root workspace dependencies...');
  runNpmInstall(root, 'Root workspace');
}

function installIdentityServerDependencies() {
  if (!fs.existsSync(identityServerPackagePath)) {
    throw new Error(
      'The apps/identity-server submodule is not initialized. Run "git submodule update --init --recursive" from the repository root and retry.',
    );
  }

  console.log('\nInstalling identity-server dependencies...');
  runNpmInstall(identityServerRoot, 'Identity-server');
  ensureIdentityServerPrismaClients();
}

function updateJson(filePath, update) {
  const document = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  update(document);
  fs.writeFileSync(filePath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
}

function findSolutionFile() {
  const solutionFiles = fs
    .readdirSync(root)
    .filter((fileName) => fileName.toLowerCase().endsWith('.slnx'));
  if (solutionFiles.length !== 1) {
    throw new Error(
      `Expected exactly one .slnx solution file in the project root, found ${solutionFiles.length}.`,
    );
  }

  return path.join(root, solutionFiles[0]);
}

function findAppHostProjectFile(solutionFilePath) {
  const projectFiles = fs
    .readdirSync(appHostRoot)
    .filter((fileName) => fileName.toLowerCase().endsWith('.apphost.csproj'));
  if (projectFiles.length !== 1) {
    throw new Error(
      `Expected exactly one AppHost .csproj file, found ${projectFiles.length}.`,
    );
  }

  const projectFileName = projectFiles[0];
  const solutionProjectReference = `AppHost/${projectFileName}`;
  const solutionContents = fs.readFileSync(solutionFilePath, 'utf8');
  if (!solutionContents.includes(solutionProjectReference)) {
    throw new Error(
      `The solution file must reference ${solutionProjectReference}.`,
    );
  }

  const aspireConfig = JSON.parse(fs.readFileSync(aspireConfigPath, 'utf8'));
  if (aspireConfig.appHost?.path !== projectFileName) {
    throw new Error(
      `AppHost/aspire.config.json must reference ${projectFileName}.`,
    );
  }

  return {
    fileName: projectFileName,
    filePath: path.join(appHostRoot, projectFileName),
    solutionContents,
    solutionProjectReference,
  };
}

function renameMongoResource(slug) {
  const contents = fs.readFileSync(appHostProgramPath, 'utf8');
  function replaceOne(source, pattern, description, replacement) {
    const matches = [...source.matchAll(pattern)];
    if (matches.length !== 1) {
      throw new Error(
        `Expected exactly one ${description} in AppHost/Program.cs, found ${matches.length}.`,
      );
    }
    return source.replace(pattern, replacement);
  }

  const updatedContents = replaceOne(
    contents,
    /(var\s+mongo\s*=\s*builder\.AddMongoDB\(\s*")[^"]+("\s*\)[^;]*;)/g,
    'MongoDB resource registration',
    (_match, prefix, suffix) =>
      `${prefix}${slug}${replaceOne(
        suffix,
        /(\.WithDataVolume\(\s*")[^"]+("\s*\))/g,
        'MongoDB data volume',
        (_volume, volumePrefix, volumeSuffix) =>
          `${volumePrefix}${slug}-data${volumeSuffix}`,
      )}`,
  );
  const updatedDatabaseContents = replaceOne(
    updatedContents,
    /(var\s+database\s*=\s*mongo\.AddDatabase\(\s*")[^"]+("\s*,\s*")[^"]+("\s*\))/g,
    'API MongoDB database registration',
    (_match, prefix, separator, suffix) =>
      `${prefix}${slug}-dev${separator}${slug}_dev${suffix}`,
  );
  if (updatedDatabaseContents !== contents) {
    fs.writeFileSync(appHostProgramPath, updatedDatabaseContents, 'utf8');
  }
}

function renameSolutionFile(solutionFilePath, slug) {
  const newSolutionPath = path.join(root, `${slug}.slnx`);
  if (solutionFilePath !== newSolutionPath) {
    fs.renameSync(solutionFilePath, newSolutionPath);
  }
}

function renameAppHostProjectFile(appHostProject, solutionFilePath, slug) {
  const newProjectFileName = `${slug}.AppHost.csproj`;
  if (appHostProject.fileName === newProjectFileName) {
    return;
  }

  fs.renameSync(
    appHostProject.filePath,
    path.join(appHostRoot, newProjectFileName),
  );
  fs.writeFileSync(
    solutionFilePath,
    appHostProject.solutionContents.replaceAll(
      appHostProject.solutionProjectReference,
      `AppHost/${newProjectFileName}`,
    ),
    'utf8',
  );
  updateJson(aspireConfigPath, (config) => {
    config.appHost.path = newProjectFileName;
  });
}

function renameDependency(dependencies, oldName, newName) {
  if (
    !dependencies ||
    oldName === newName ||
    !Object.hasOwn(dependencies, oldName)
  ) {
    return;
  }

  dependencies[newName] = dependencies[oldName];
  delete dependencies[oldName];
}

function renamePackageReferences(packageInfo, oldName, newName) {
  if (!packageInfo || typeof packageInfo !== 'object') {
    return;
  }

  if (packageInfo.name === oldName) {
    packageInfo.name = newName;
  }

  for (const referenceType of [
    'dependencies',
    'devDependencies',
    'optionalDependencies',
    'peerDependencies',
    'requires',
  ]) {
    const references = packageInfo[referenceType];
    renameDependency(references, oldName, newName);
    if (references && typeof references === 'object') {
      for (const nestedPackageInfo of Object.values(references)) {
        renamePackageReferences(nestedPackageInfo, oldName, newName);
      }
    }
  }
}

function getPackageName(filePath, label) {
  const packageJson = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (typeof packageJson.name !== 'string' || !packageJson.name) {
    throw new Error(
      `${label} must define a package name before initialization.`,
    );
  }

  return packageJson.name;
}

function renamePackageDependencies(packagePath, packageRenames) {
  updateJson(packagePath, (packageJson) => {
    for (const dependencyType of [
      'dependencies',
      'devDependencies',
      'optionalDependencies',
      'peerDependencies',
    ]) {
      for (const { oldName, newName } of packageRenames) {
        renameDependency(packageJson[dependencyType], oldName, newName);
      }
    }
  });
}

function renameLockfilePackageEntry(lockfile, oldName, newName) {
  const oldEntryName = `node_modules/${oldName}`;
  const newEntryName = `node_modules/${newName}`;
  const oldEntry = lockfile.packages[oldEntryName];
  if (oldEntry && oldEntryName !== newEntryName) {
    delete lockfile.packages[oldEntryName];
    lockfile.packages[newEntryName] = oldEntry;
  }
}

function replacePackageImportReferences(filePath, packageRenames) {
  const originalContents = fs.readFileSync(filePath, 'utf8');
  let contents = originalContents;
  for (const { oldName, newName } of packageRenames) {
    for (const quote of ["'", '"', '`']) {
      contents = contents.replaceAll(
        `${quote}${oldName}${quote}`,
        `${quote}${newName}${quote}`,
      );
    }
  }

  if (contents !== originalContents) {
    fs.writeFileSync(filePath, contents, 'utf8');
  }
}

function getMobileSourceFiles() {
  const sourceFiles = [];
  const visitDirectory = (directoryPath) => {
    if (!fs.existsSync(directoryPath)) {
      return;
    }

    for (const entry of fs.readdirSync(directoryPath, {
      withFileTypes: true,
    })) {
      const entryPath = path.join(directoryPath, entry.name);
      if (entry.isDirectory()) {
        visitDirectory(entryPath);
      } else if (entry.isFile() && /\.tsx?$/.test(entry.name)) {
        sourceFiles.push(entryPath);
      }
    }
  };

  for (const entry of fs.readdirSync(mobileRoot, { withFileTypes: true })) {
    if (entry.isFile() && /\.tsx?$/.test(entry.name)) {
      sourceFiles.push(path.join(mobileRoot, entry.name));
    }
  }
  for (const directory of mobileSourceDirectories) {
    visitDirectory(path.join(mobileRoot, directory));
  }

  return sourceFiles;
}

function updatePackageNames(packageName, sharedTypesName) {
  const packageRenames = [
    {
      filePath: sharedTypesPackagePath,
      oldName: getPackageName(
        sharedTypesPackagePath,
        'libs/shared-types/package.json',
      ),
      newName: sharedTypesName,
    },
    {
      filePath: oauth2PackagePath,
      oldName: getPackageName(oauth2PackagePath, 'libs/oauth2/package.json'),
      newName: `@${packageName}/oauth2`,
    },
    {
      filePath: oauth2MobilePackagePath,
      oldName: getPackageName(
        oauth2MobilePackagePath,
        'libs/oauth2-mobile/package.json',
      ),
      newName: `@${packageName}/oauth2-mobile`,
    },
  ];

  updateJson(rootPackagePath, (packageJson) => {
    packageJson.name = packageName;
    for (const [scriptName, script] of Object.entries(
      packageJson.scripts ?? {},
    )) {
      if (typeof script !== 'string') {
        continue;
      }

      packageJson.scripts[scriptName] = packageRenames
        .slice(1)
        .reduce(
          (updatedScript, { oldName, newName }) =>
            updatedScript.replaceAll(
              `--workspace=${oldName}`,
              `--workspace=${newName}`,
            ),
          script,
        );
    }
  });

  renamePackageDependencies(apiPackagePath, packageRenames);
  renamePackageDependencies(mobilePackagePath, packageRenames);
  for (const { filePath, newName } of packageRenames) {
    updateJson(filePath, (packageJson) => {
      packageJson.name = newName;
    });
  }

  updateJson(lockfilePath, (lockfile) => {
    lockfile.name = packageName;
    lockfile.packages[''].name = packageName;

    for (const { oldName, newName } of packageRenames) {
      renameLockfilePackageEntry(lockfile, oldName, newName);
      renameDependency(lockfile.dependencies, oldName, newName);
    }

    const lockfilePackageInfos = [
      ...Object.values(lockfile.packages),
      ...Object.values(lockfile.dependencies ?? {}),
    ];
    for (const packageInfo of lockfilePackageInfos) {
      for (const { oldName, newName } of packageRenames) {
        renamePackageReferences(packageInfo, oldName, newName);
      }
    }
  });

  for (const filePath of [
    ...sharedTypesReferenceFiles,
    ...getMobileSourceFiles(),
  ]) {
    const contents = fs.readFileSync(filePath, 'utf8');
    fs.writeFileSync(
      filePath,
      contents.replaceAll(packageRenames[0].oldName, sharedTypesName),
      'utf8',
    );
  }

  for (const filePath of oauth2ReferenceFiles) {
    replacePackageImportReferences(filePath, packageRenames.slice(1));
  }
}

function createPrompt(rl) {
  const answers = rl[Symbol.asyncIterator]();
  return async (label, defaultValue) => {
    const defaultHint = defaultValue ? ` [${defaultValue}]` : '';
    output.write(`${label}${defaultHint}: `);
    const { value, done } = await answers.next();
    const answer = done ? '' : value.trim();
    return answer || defaultValue || '';
  };
}

async function askRequired(prompt, label, defaultValue) {
  const answer = await prompt(label, defaultValue);
  if (!answer) {
    throw new Error(`${label} is required.`);
  }

  return answer;
}

function normalizeServiceUrl(value, label) {
  const normalizedValue = value.trim();
  let url;
  try {
    url = new URL(normalizedValue);
  } catch {
    throw new Error(
      `${label} must be an absolute HTTP or HTTPS URL without credentials, a query, or a fragment.`,
    );
  }

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password ||
    normalizedValue.includes('?') ||
    normalizedValue.includes('#')
  ) {
    throw new Error(
      `${label} must be an absolute HTTP or HTTPS URL without credentials, a query, or a fragment.`,
    );
  }

  url.pathname = url.pathname.replace(/\/+$/, '') || '/';
  return url.toString().replace(/\/+$/, '');
}

function createOAuthAudience(issuerUrl) {
  const audience = new URL(issuerUrl);
  const issuerPath = audience.pathname.replace(/\/+$/, '');
  audience.pathname = `${issuerPath}/resources/api`;
  return audience.toString().replace(/\/+$/, '');
}

async function main() {
  const hasSubmodules = initializeSubmodules();
  const rl = readline.createInterface({ input, output });
  try {
    const prompt = createPrompt(rl);
    const appConfig = JSON.parse(fs.readFileSync(mobileAppConfigPath, 'utf8'));
    const defaultName = appConfig.expo.name || 'My Expo App';
    const displayName = await prompt('Display name', defaultName);
    const slug = await prompt('Expo slug', slugify(displayName));
    validateExpoSlug(slug);
    const compactSlug = compactIdentifier(slug);
    const identifier = /^[a-z]/.test(compactSlug)
      ? compactSlug
      : `app${compactSlug}`;
    const packageName = slug;
    const sharedTypesName = `@${packageName}/shared-types`;
    const bundleIdentifier = await prompt(
      'iOS bundle identifier',
      `com.${identifier}`,
    );
    validateIosBundleIdentifier(bundleIdentifier);
    const androidPackage = await prompt('Android package', bundleIdentifier);
    validateAndroidPackage(androidPackage);
    const scheme = await prompt('Deep-link scheme', identifier);
    validateDeepLinkScheme(scheme);
    const easConfig = JSON.parse(fs.readFileSync(easConfigPath, 'utf8'));
    for (const profileName of ['preview', 'production']) {
      if (!easConfig.build?.[profileName]) {
        throw new Error(
          `apps/mobile/eas.json must define a ${profileName} build profile.`,
        );
      }
    }

    const productionEnv = easConfig.build.production.env ?? {};
    const apiUrl = normalizeServiceUrl(
      await askRequired(
        prompt,
        'Deployed API URL',
        productionEnv.EXPO_PUBLIC_API_URL || process.env.EXPO_PUBLIC_API_URL,
      ),
      'Deployed API URL',
    );
    const issuerUrl = normalizeServiceUrl(
      await askRequired(
        prompt,
        'OAuth/OIDC issuer URL',
        productionEnv.EXPO_PUBLIC_IDP_URL || process.env.EXPO_PUBLIC_IDP_URL,
      ),
      'OAuth/OIDC issuer URL',
    );
    const audience = createOAuthAudience(issuerUrl);
    const solutionFilePath = findSolutionFile();
    const appHostProject = findAppHostProjectFile(solutionFilePath);
    renameMongoResource(slug);

    updateJson(mobileAppConfigPath, (config) => {
      config.expo.name = displayName;
      config.expo.slug = slug;
      config.expo.scheme = scheme;
      config.expo.ios.bundleIdentifier = bundleIdentifier;
      config.expo.android.package = androidPackage;
      const easProjectId = config.expo.extra?.eas?.projectId;
      if (!isValidEasProjectId(easProjectId)) {
        delete config.expo.extra?.eas?.projectId;
      }
    });

    updatePackageNames(packageName, sharedTypesName);

    updateJson(easConfigPath, (config) => {
      for (const profileName of ['preview', 'production']) {
        config.build[profileName].env = {
          ...config.build[profileName].env,
          EXPO_PUBLIC_ENV: 'production',
          EXPO_PUBLIC_API_URL: apiUrl,
          EXPO_PUBLIC_IDP_URL: issuerUrl,
          EXPO_PUBLIC_OAUTH_SCOPES: OAUTH_SCOPES,
          EXPO_PUBLIC_OAUTH_AUDIENCE: audience,
          EXPO_PUBLIC_OAUTH_SCHEME: scheme,
        };
      }
    });

    if (hasSubmodules) {
      installRootWorkspaceDependencies();
    }

    rl.close();
    const easProjectId = ensureEasProject();
    renameAppHostProjectFile(appHostProject, solutionFilePath, slug);
    renameSolutionFile(solutionFilePath, slug);
    if (hasSubmodules) {
      installIdentityServerDependencies();
      runNpmCommand(root, ['run', 'lint'], 'Lint autofix');
    }

    console.log('\nInitialized mobile deployment configuration.');
    console.log(`- Expo slug: ${slug}`);
    console.log(`- Bundle/package identity: ${bundleIdentifier}`);
    console.log(`- EAS project: ${easProjectId}`);
    console.log(
      'Secrets and production provider credentials still need to be configured.',
    );
  } finally {
    rl.close();
  }
}

main().catch((error) => {
  console.error(`Initialization failed: ${error.message}`);
  process.exitCode = 1;
});
