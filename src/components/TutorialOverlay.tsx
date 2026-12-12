import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';

const STEPS = [
  {
    title: '1. Jism tanlash',
    description:
      'Chap tarafdagi asboblar panelidan dumaloq shar, kvadrat, prujina, mayatnik yoki maxsus kuch elementlaridan birini tanlang.',
    tip: 'Maslahat: "Harakatlantiruvchi kuch" raketa harakatini modellashtirish uchun juda mos keladi.',
  },
  {
    title: '2. Uni maydonga joylashtirish',
    description:
      'Simulyatsiya maydoniga bosing va jismni yarating. Agar jismni bosib tortib qo‘yib yuborsangiz, unga boshlang‘ich tezlik ham bera olasiz.',
    tip: 'Maslahat: Shift tugmasini bosib turib bir nechta jismni tanlashingiz mumkin.',
  },
  {
    title: '3. Fizik xususiyatlarni o‘zgartirish',
    description:
      'O‘ng panelda tanlangan jismning massasi (kg), elastikligi (0–1), ishqalanishi, tezligi va burchagini o‘zgartiring.',
    tip: 'Maslahat: Jismlarning burchakdagi nuqtalaridan tortib o‘lchamini va burchagini ham burish mumkin.',
  },
  {
    title: '4. Simulyatsiyani boshlash',
    description:
      'Pastki panelda Space tugmasi bilan simulyatsiyani to‘xtating/davom ettiring, 0.25x dan 4x gacha tezlikni sozlang va jonli energiyani kuzating.',
    tip: 'Maslahat: R tugmasi tajribani qayta boshlaydi, Delete esa tanlangan jismni o‘chiradi.',
  },
];

export function TutorialOverlay() {
  const { tutorialStep, setTutorialStep, setSection, setSimMode } = useLabStore();

  if (tutorialStep === null) return null;
  const current = STEPS[tutorialStep] || STEPS[0];

  const handleFinish = () => {
    setTutorialStep(null);
    setSimMode('sandbox');
    setSection('simulations');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Boshlang‘ich qo‘llanma"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10182B] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-semibold text-[#38BDF8]">
            Qadam {tutorialStep + 1} / {STEPS.length}
          </span>
          <button
            onClick={() => setTutorialStep(null)}
            aria-label="Yopish"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">{current.title}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {current.description}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#151F35] p-3.5 text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
          {current.tip}
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => setTutorialStep(Math.max(0, tutorialStep - 1))}
            disabled={tutorialStep === 0}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-[#151F35]"
          >
            <ChevronLeft className="w-4 h-4" />
            Orqaga
          </button>

          {tutorialStep < STEPS.length - 1 ? (
            <button
              onClick={() => setTutorialStep(tutorialStep + 1)}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#38BDF8] text-[#080D1B] text-sm font-bold hover:bg-[#38BDF8]/90"
            >
              Keyingi
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleFinish}
              className="px-4 py-2 rounded-lg bg-[#34D399] text-[#080D1B] text-sm font-bold hover:bg-[#34D399]/90"
            >
              Maydonni ochish
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
