import React from 'react';
import { Languages } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useLanguage } from '../../i18n';

interface LanguageSwitcherProps {
  compact?: boolean;
  tone?: 'light' | 'dark';
  className?: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  compact = false,
  tone = 'light',
  className = '',
}) => {
  const { language, setLanguage, t } = useLanguage();

  const containerCls =
    tone === 'dark'
      ? 'bg-slate-800 border-slate-700 text-slate-200'
      : 'bg-slate-100 border-slate-200 text-slate-700';

  const activeCls =
    tone === 'dark'
      ? 'bg-emerald-600 text-white shadow-xs'
      : 'bg-[#065F46] text-white shadow-xs';

  const inactiveCls =
    tone === 'dark'
      ? 'text-slate-300 hover:text-white'
      : 'text-slate-600 hover:text-slate-900';

  if (compact) {
    return (
      <div className={`inline-flex items-center gap-1 ${className}`}>
        <Languages className="w-3.5 h-3.5 opacity-70 shrink-0" aria-hidden="true" />
        <select
          aria-label={t('common.language')}
          value={language}
          onChange={(e) => setLanguage(e.target.value as any)}
          className={`px-2 py-1.5 rounded-lg border text-xs font-semibold focus:outline-hidden ${
            tone === 'dark'
              ? 'bg-slate-800 border-slate-700 text-white'
              : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          {SUPPORTED_LANGUAGES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.nativeLabel}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={t('common.language')}
      className={`inline-flex items-center p-0.5 rounded-lg border ${containerCls} ${className}`}
    >
      {SUPPORTED_LANGUAGES.map((item) => {
        const active = language === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLanguage(item.code)}
            aria-pressed={active}
            title={item.label}
            className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
              active ? activeCls : inactiveCls
            }`}
          >
            {item.shortLabel}
          </button>
        );
      })}
    </div>
  );
};
