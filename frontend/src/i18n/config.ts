import { notFound } from 'next/navigation';
import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, locales, type LocaleType } from './supported-languages';

export { defaultLocale, locales, type LocaleType } from './supported-languages';

type MessagesType = Record<string, unknown>;

const messageLoaders: Record<
  LocaleType,
  () => Promise<{
    baseMessages: MessagesType;
    withoutLayoutMessages: MessagesType;
  }>
> = {
  ko: async () => ({
    baseMessages: (await import('../messages/ko.json')).default,
    withoutLayoutMessages: (await import('../messages/without-layout-ko.json'))
      .default,
  }),
  en: async () => ({
    baseMessages: (await import('../messages/en.json')).default,
    withoutLayoutMessages: (await import('../messages/without-layout-en.json'))
      .default,
  }),
  vi: async () => ({
    baseMessages: (await import('../messages/vi.json')).default,
    withoutLayoutMessages: (await import('../messages/without-layout-vi.json'))
      .default,
  }),
  id: async () => ({
    baseMessages: (await import('../messages/id.json')).default,
    withoutLayoutMessages: (await import('../messages/without-layout-id.json'))
      .default,
  }),
  ne: async () => ({
    baseMessages: (await import('../messages/ne.json')).default,
    withoutLayoutMessages: (await import('../messages/without-layout-ne.json'))
      .default,
  }),
};

export const routing = {
  locales,
  defaultLocale,
} as const;

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  if (!locale || !locales.includes(locale as LocaleType)) {
    locale = defaultLocale;
  }

  const loadMessages = messageLoaders[locale as LocaleType];

  if (!loadMessages) {
    notFound();
  }

  const { baseMessages, withoutLayoutMessages } = await loadMessages();

  const messages = {
    ...baseMessages,
    ...withoutLayoutMessages,
  };

  return {
    locale,
    messages,
  };
});
