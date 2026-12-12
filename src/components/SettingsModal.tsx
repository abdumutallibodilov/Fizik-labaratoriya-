import { X, RotateCcw } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';

export function SettingsModal() {
  const { settingsOpen, setSettingsOpen, settings, updateSettings, showToast } = useLabStore();

  if (!settingsOpen) return null;

  const toggles: Array<{
    key: 'showVectors' | 'showGrid' | 'showTrails' | 'airResistance' | 'soundEnabled' | 'showTelemetry';
    title: string;
    desc: string;
  }> = [
    {
      key: 'showVectors',
      title: 'Tezlik vektorlarini ko‘rsatish',
      desc: 'Harakatlanayotgan jismlarda yo‘nalish va tezlik strelkasini chizish.',
    },
    {
      key: 'showGrid',
      title: 'O‘lchov to‘rini ko‘rsatish (1 m = 50 px)',
      desc: 'Maydonda metrik koordinata kataklarini aks ettirish.',
    },
    {
      key: 'showTrails',
      title: 'Harakat izini (trayektoriya) chizish',
      desc: 'Jismlar harakatlangan yo‘l ortidan yengil chiziq qoldirish.',
    },
    {
      key: 'airResistance',
      title: 'Havo qarshiligi',
      desc: 'Yoqilganda jismlar harakatiga aerodinamik qarshilik ta’sir qiladi.',
    },
    {
      key: 'showTelemetry',
      title: 'Jonli fizika monitorini ko‘rsatish',
      desc: 'FPS, energiya, impuls va vaqt ko‘rsatkichlarini ekranda tutish.',
    },
    {
      key: 'soundEnabled',
      title: 'To‘qnashuv tovush effektlari',
      desc: 'Jismlar urilganda brauzer ichida sintez qilingan yumshoq ovoz chiqarish.',
    },
  ];

  const handleResetDefaults = () => {
    updateSettings({
      showVectors: true,
      showGrid: true,
      showTrails: true,
      airResistance: false,
      soundEnabled: false,
      showTelemetry: true,
      maxObjects: window.innerWidth < 768 ? 100 : 250,
    });
    showToast('Sozlamalar standart holatga qaytarildi');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Laboratoriya sozlamalari"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#10182B] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Laboratoriya sozlamalari
          </h2>
          <button
            onClick={() => setSettingsOpen(false)}
            aria-label="Yopish"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#151F35] hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {toggles.map((item) => {
            const checked = settings[item.key];
            return (
              <label
                key={item.key}
                className="flex items-start justify-between gap-4 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#151F35]/60 cursor-pointer"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {item.desc}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded accent-[#38BDF8] cursor-pointer"
                />
              </label>
            );
          })}

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#151F35]/60">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Maksimal jismlar limiti
              </span>
              <span className="text-xs font-mono tabular-nums text-[#38BDF8]">
                {settings.maxObjects} ta
              </span>
            </div>
            <input
              type="range"
              min={40}
              max={350}
              step={10}
              value={settings.maxObjects}
              onChange={(e) => updateSettings({ maxObjects: Number(e.target.value) })}
              className="w-full"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Mobil qurilmalarda yuqori FPS ni saqlash uchun 100 ta tavsiya etiladi.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D1B]/60">
          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Standart holatga qaytarish
          </button>
          <button
            onClick={() => setSettingsOpen(false)}
            className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#080D1B] text-sm font-semibold hover:bg-[#38BDF8]/90 transition-colors"
          >
            Saqlash
          </button>
        </div>
      </div>
    </div>
  );
}
