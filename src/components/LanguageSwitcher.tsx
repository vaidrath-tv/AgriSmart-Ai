import React from 'react';
import { Languages } from 'lucide-react';
import { LanguageCode } from '../types';

interface LanguageSwitcherProps {
  language: LanguageCode;
  onChange: (lang: LanguageCode) => void;
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  language,
  onChange,
  variant = 'light',
  compact = false,
}) => {
  const wrapperClass =
    variant === 'dark'
      ? 'bg-white/10 border border-white/15'
      : 'bg-[#EEF3ED] border border-[#D8E3D6]';

  const activeClass =
    variant === 'dark'
      ? 'bg-white text-[#143D22] shadow-xs'
      : 'bg-white text-[#143D22] shadow-xs';

  const inactiveClass =
    variant === 'dark'
      ? 'text-[#D6E7D9] hover:text-white'
      : 'text-[#4A5B50] hover:text-[#112118]';

  return (
    <div
      role="group"
      aria-label={language === 'kn' ? 'ಭಾಷೆ ಆಯ್ಕೆ' : 'Select language'}
      className={`inline-flex items-center p-0.5 rounded-lg shrink-0 whitespace-nowrap ${wrapperClass}`}
    >
      {!compact && (
        <Languages
          className={`w-3.5 h-3.5 mx-2 shrink-0 ${
            variant === 'dark' ? 'text-[#9BE0A0]' : 'text-[#1E5631]'
          }`}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={() => onChange('kn')}
        aria-pressed={language === 'kn'}
        className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          language === 'kn' ? activeClass : inactiveClass
        }`}
      >
        ಕನ್ನಡ
      </button>
      <button
        type="button"
        onClick={() => onChange('en')}
        aria-pressed={language === 'en'}
        className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          language === 'en' ? activeClass : inactiveClass
        }`}
      >
        English
      </button>
    </div>
  );
};
