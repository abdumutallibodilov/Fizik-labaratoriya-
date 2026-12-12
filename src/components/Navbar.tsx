import { Maximize2, Minimize2, Moon, Settings, Sun, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useLabStore } from '../store/useLabStore';
import { AppSection } from '../types/physics';

const NAV_ITEMS: Array<{ id: AppSection; label: string }> = [
  { id: 'home', label: 'Bosh sahifa' },
  { id: 'simulations', label: 'Simulyatsiyalar' },
  { id: 'experiments', label: 'Tajribalar' },
  { id: 'lessons', label: 'Fizika darslari' },
  { id: 'about', label: 'Biz haqimizda' },
];

interface NavbarProps {
  onToggleFullscreen: () => void;
}

export function Navbar({ onToggleFullscreen }: NavbarProps) {
  const { section, setSection, theme, toggleTheme, isFullscreen, setSettingsOpen } = useLabStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (id: AppSection) => {
    setSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#080D1B]/95 backdrop-blur-md">
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6 h-14 flex items-center justify-between gap-6">
        {/* Zone 1: Brand wordmark */}
        <button
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded-lg px-1 py-1"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <ellipse
              cx="16"
              cy="16"
              rx="13"
              ry="5.5"
              transform="rotate(30 16 16)"
              stroke="#38BDF8"
              strokeWidth="1.75"
            />
            <ellipse
              cx="16"
              cy="16"
              rx="13"
              ry="5.5"
              transform="rotate(-30 16 16)"
              stroke="#A78BFA"
              strokeWidth="1.75"
            />
            <ellipse
              cx="16"
              cy="16"
              rx="13"
              ry="5.5"
              transform="rotate(90 16 16)"
              stroke="#34D399"
              strokeWidth="1.5"
              strokeOpacity="0.85"
            />
            <circle cx="16" cy="16" r="3" fill="#38BDF8" />
          </svg>
          <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Fizika Laboratoriyasi
          </span>
        </button>

        {/* Zone 2: Primary navigation links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Asosiy navigatsiya">
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded ${
                  active
                    ? 'text-[#0284C7] dark:text-[#38BDF8]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[15px] h-0.5 bg-[#38BDF8]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Utility controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Yorug‘ rejim' : 'Tungi rejim'}
            aria-label={theme === 'dark' ? 'Yorug‘ rejimni yoqish' : 'Tungi rejimni yoqish'}
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F35] transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran rejimi'}
            aria-label={isFullscreen ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran rejimi'}
            className="hidden sm:flex w-10 h-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F35] transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setSettingsOpen(true)}
            title="Sozlamalar"
            aria-label="Laboratoriya sozlamalari"
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F35] transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menyuni ochish"
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F35] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] px-4 py-3 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8]'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#151F35]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
