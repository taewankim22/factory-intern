import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);
const messagesDir = path.join(projectRoot, 'src', 'messages');
const languageConfigPath = path.join(
  projectRoot,
  'src',
  'i18n',
  'supported-languages.ts'
);

const readJson = (filePath) => {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    throw new Error(
      `${path.relative(projectRoot, filePath)}: ${error.message}`
    );
  }
};

const flattenKeys = (value, prefix = '', keys = []) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    keys.push(prefix);
    return keys;
  }

  Object.entries(value).forEach(([key, child]) => {
    flattenKeys(child, prefix ? `${prefix}.${key}` : key, keys);
  });

  return keys.sort();
};

const languageConfig = fs.readFileSync(languageConfigPath, 'utf8');
const languageCodes = [...languageConfig.matchAll(/code:\s*'([a-z-]+)'/g)].map(
  (match) => match[1]
);

if (languageCodes.length === 0) {
  throw new Error('No language code found in src/i18n/supported-languages.ts');
}

const fileGroups = [
  {
    label: 'layout messages',
    referenceLocale: 'ko',
    fileName: (locale) => `${locale}.json`,
  },
  {
    label: 'without-layout messages',
    referenceLocale: 'ko',
    fileName: (locale) => `without-layout-${locale}.json`,
  },
];

const errors = [];

fileGroups.forEach(({ label, referenceLocale, fileName }) => {
  const referenceFilePath = path.join(messagesDir, fileName(referenceLocale));

  if (!fs.existsSync(referenceFilePath)) {
    errors.push(
      `${label}: missing reference file ${fileName(referenceLocale)}`
    );
    return;
  }

  const referenceKeys = flattenKeys(readJson(referenceFilePath));
  const referenceKeySet = new Set(referenceKeys);

  languageCodes.forEach((locale) => {
    const messageFileName = fileName(locale);
    const messageFilePath = path.join(messagesDir, messageFileName);

    if (!fs.existsSync(messageFilePath)) {
      errors.push(`${label}: missing file ${messageFileName}`);
      return;
    }

    const keys = flattenKeys(readJson(messageFilePath));
    const keySet = new Set(keys);
    const missingKeys = referenceKeys.filter((key) => !keySet.has(key));
    const extraKeys = keys.filter((key) => !referenceKeySet.has(key));

    if (missingKeys.length > 0) {
      errors.push(
        `${label}: ${messageFileName} missing ${missingKeys.length} key(s): ${missingKeys.join(
          ', '
        )}`
      );
    }

    if (extraKeys.length > 0) {
      errors.push(
        `${label}: ${messageFileName} has ${extraKeys.length} extra key(s): ${extraKeys.join(
          ', '
        )}`
      );
    }
  });
});

if (errors.length > 0) {
  console.error('i18n validation failed');
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`i18n validation passed for locales: ${languageCodes.join(', ')}`);
