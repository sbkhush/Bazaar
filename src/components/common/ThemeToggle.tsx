import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface ThemeToggleProps {
  className?: string;
  compact?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', compact = true }) => {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B54] dark:focus-visible:ring-[#18B88C] ${
        compact ? 'w-9 h-9' : 'px-3 py-2 text-xs font-medium'
      } border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] text-[#111317] dark:text-[#F4EFE6] hover:border-[#B89452] dark:hover:border-[#C9A76A] ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#C9A76A]" strokeWidth={1.75} />
      ) : (
        <Moon className="w-4 h-4 text-[#111317]" strokeWidth={1.75} />
      )}
      {!compact && <span>{isDark ? 'Ivory' : 'Obsidian'}</span>}
    </button>
  );
};
