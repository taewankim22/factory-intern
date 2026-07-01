'use client';

import { useState, useEffect } from 'react';
import Dropdown from '@/ui/dropdown/dropdown';
import DropdownItem from '@/ui/dropdown/dropdown-item';
import useAuthStore from '@/store/auth-store';
import { useMe } from '@/hooks';
import { useRouter, usePathname } from '@/i18n/navigation';
import { useToast } from '@/hooks';
import Toast from '@/ui/toast';
import { WarningCircle } from '@phosphor-icons/react';
import { useTranslations } from 'next-intl';
import {
  SUPPORTED_LANGUAGES,
  getSupportedLanguage,
  type SupportedLanguageType,
} from '@/i18n/supported-languages';

const LanguageSetting = () => {
  const { userInfo } = useAuthStore();
  const { updateMe } = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const { isToastOpen, isVisible, showToast } = useToast();
  const tLanguageSetting = useTranslations(
    'setting.systemSetting.general.languageSetting'
  );

  const [selectedLanguage, setSelectedLanguage] =
    useState<SupportedLanguageType>(() =>
      getSupportedLanguage(userInfo?.language)
    );
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    setSelectedLanguage(getSupportedLanguage(userInfo?.language));
  }, [userInfo?.language]);

  const handleLanguageSelect = async (language: SupportedLanguageType) => {
    const result = await updateMe({ language: language.code });

    if (result.success) {
      setSelectedLanguage(language);
      setIsDropdownOpen(false);
      router.replace(pathname, { locale: language.code });
    } else {
      console.error('언어 변경 실패:', result.error);
      showToast();
    }
  };

  return (
    <div className="flex flex-col py-8 gap-4 border-b border-b-lg">
      <h3 className="Heading-3">{tLanguageSetting('title')}</h3>
      <div className="flex flex-col gap-2">
        <p className="Me_Body-1 text-sv">
          {tLanguageSetting('selectLanguage')}
        </p>
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center justify-between w-full max-w-[300px] h-12 px-4 border border-lg rounded-lg bg-white hover:bg-bg transition-colors duration-200 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span className="Heading-4 text-dg">
                {selectedLanguage.countryCode}
              </span>
              <span className="Heading-4 text-dg">
                {selectedLanguage.nativeName}
              </span>
            </div>
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className={`text-sv transition-transform duration-200 ${
                isDropdownOpen ? 'rotate-180' : ''
              }`}
            >
              <path
                d="M4 6L8 10L12 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {isDropdownOpen && (
            <div className="absolute top-full left-0 z-10 mt-2">
              <Dropdown
                onClose={() => setIsDropdownOpen(false)}
                width="w-[300px]"
              >
                {SUPPORTED_LANGUAGES.map((language) => {
                  const isSelected = selectedLanguage.code === language.code;
                  return (
                    <DropdownItem
                      key={language.code}
                      onClick={() => handleLanguageSelect(language)}
                      textColor={isSelected ? 'text-primary' : 'text-dg'}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <span className="Heading-4">
                          {language.countryCode}
                        </span>
                        <span className="Heading-4">{language.nativeName}</span>
                        {isSelected && (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="ml-auto text-primary"
                          >
                            <path
                              d="M16.6667 5L7.50004 14.1667L3.33337 10"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>
                    </DropdownItem>
                  );
                })}
              </Dropdown>
            </div>
          )}
        </div>
      </div>

      {isToastOpen && (
        <Toast
          icon={<WarningCircle size={20} className="text-red" />}
          text={tLanguageSetting('errors.changeFailed')}
          subtext={tLanguageSetting('errors.tryAgain')}
          type="red"
          isVisible={isVisible}
        />
      )}
    </div>
  );
};

export default LanguageSetting;
