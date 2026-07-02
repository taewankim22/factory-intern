export const SUPPORTED_LANGUAGES = [
  {
    code: 'ko',
    nativeName: '한국어',
    countryCode: 'KR',
    backendAliases: ['korean'],
  },
  {
    code: 'en',
    nativeName: 'English',
    countryCode: 'US',
    backendAliases: ['english'],
  },
  {
    code: 'vi',
    nativeName: 'Tiếng Việt',
    countryCode: 'VN',
    backendAliases: ['vietnamese'],
  },
  {
    code: 'id',
    nativeName: 'Bahasa Indonesia',
    countryCode: 'ID',
    backendAliases: ['indonesian'],
  },
  {
    code: 'ne',
    nativeName: 'नेपाली',
    countryCode: 'NP',
    backendAliases: ['nepali'],
  },
] as const;

export type LocaleType = (typeof SUPPORTED_LANGUAGES)[number]['code'];
export type UserLanguageType = LocaleType;
export type SupportedLanguageType = (typeof SUPPORTED_LANGUAGES)[number];

export const locales = SUPPORTED_LANGUAGES.map((language) => language.code) as [
  LocaleType,
  ...LocaleType[],
];

export const defaultLocale: LocaleType = 'en';
export const settingsDefaultLocale: LocaleType = 'ko';

const languageAliasMap = SUPPORTED_LANGUAGES.reduce<Record<string, LocaleType>>(
  (acc, language) => {
    acc[language.code] = language.code;
    language.backendAliases.forEach((alias) => {
      acc[alias] = language.code;
    });
    return acc;
  },
  {}
);

export const normalizeLanguageCode = (
  language?: string | null,
  fallback: LocaleType = defaultLocale
): LocaleType => {
  if (!language) {
    return fallback;
  }

  return languageAliasMap[language] ?? fallback;
};

export const getSupportedLanguage = (
  language?: string | null,
  fallback: LocaleType = settingsDefaultLocale
) => {
  const code = normalizeLanguageCode(language, fallback);
  return (
    SUPPORTED_LANGUAGES.find((supportedLanguage) => {
      return supportedLanguage.code === code;
    }) ?? SUPPORTED_LANGUAGES[0]
  );
};
