import { ArrowRight, Play, Compass, BookOpen, FlaskConical, Sliders, MousePointerClick, Sparkles } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import { SimulationMode } from '../types/physics';

const QUICK_MODULES: Array<{
  mode: SimulationMode;
  title: string;
  desc: string;
  formula: string;
  accent: string;
}> = [
  {
    mode: 'gravity',
    title: 'Gravitatsiya laboratoriyasi',
    desc: 'Yer, Oy, Mars va Yupiterda erkin tushish tezlanishini taqqoslang.',
    formula: 'g = 9.81 m/s²',
    accent: '#38BDF8',
  },
  {
    mode: 'collisions',
    title: 'To‘qnashuvlar simulyatori',
    desc: 'Elastik va noelastik to‘qnashuvlarda impuls hamda energiya saqlanishini tekshiring.',
    formula: 'p = m·v',
    accent: '#A78BFA',
  },
  {
    mode: 'pendulum',
    title: 'Mayatnik harakati',
    desc: 'Ip uzunligi va burchak o‘zgarishining tebranish davriga ta’sirini o‘rganing.',
    formula: 'T = 2π√(L/g)',
    accent: '#34D399',
  },
  {
    mode: 'spring',
    title: 'Prujina va Guk qonuni',
    desc: 'Yukni tortib qo‘yib yuboring va elastiklik kuchi grafigini kuzating.',
    formula: 'F = -kx',
    accent: '#FB923C',
  },
  {
    mode: 'projectile',
    title: 'Jismning otilishi',
    desc: 'Turli burchak va tezliklarda uchish uzoqligi hamda balandligini solishtiring.',
    formula: 'R = v₀²sin(2α)/g',
    accent: '#F472B6',
  },
  {
    mode: 'creative',
    title: '3D Gravitatsiya va ijodiy maydon',
    desc: '3D orbital sayyoralar, domino zanjiri, magnit maydon va minglab zarrachalar.',
    formula: 'F = G·m₁m₂/r²',
    accent: '#38BDF8',
  },
];

const TUTORIAL_STEPS = [
  {
    num: '01',
    title: 'Jism tanlash',
    desc: 'Chap paneldan shar, kvadrat, prujina, mayatnik yoki maxsus kuchni tanlang.',
    icon: MousePointerClick,
  },
  {
    num: '02',
    title: 'Uni maydonga joylashtirish',
    desc: 'Simulyatsiya maydoniga bosing yoki tortib jismga boshlang‘ich tezlik bering.',
    icon: Compass,
  },
  {
    num: '03',
    title: 'Fizik xususiyatlarni o‘zgartirish',
    desc: 'O‘ng panelda massa, ishqalanish, elastiklik va burchakni aniq sozlang.',
    icon: Sliders,
  },
  {
    num: '04',
    title: 'Simulyatsiyani boshlash',
    desc: 'Tezlikni 0.25x dan 4x gacha o‘zgartirib, energiya va impulsni jonli kuzating.',
    icon: Play,
  },
];

export function HomeView() {
  const { setSection, setSimMode, setTutorialStep } = useLabStore();

  const startSandbox = () => {
    setSimMode('sandbox');
    setSection('simulations');
  };

  const openModule = (mode: SimulationMode) => {
    setSimMode(mode);
    setSection('simulations');
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-16">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
          <div className="text-xs font-medium tracking-wide text-[#0284C7] dark:text-[#38BDF8]">
            Interaktiv Virtual Fizika Laboratoriyasi · 100% Brauzerda
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white [text-wrap:balance]">
            Fizika qonunlarini o‘zing kashf et!
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Jismlarni harakatlantir, tajribalar o‘tkaz va tabiat sirlarini o‘rgan. Gravitatsiya,
            to‘qnashuvlar, mayatnik tebranishi, Guk qonuni va 3D orbital mexanikani jonli muhitda sinab ko‘r.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={startSandbox}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#38BDF8] text-[#080D1B] font-bold text-sm sm:text-base hover:bg-[#38BDF8]/90 transition-colors shadow-lg shadow-[#38BDF8]/20 whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              Tajribani boshlash
            </button>

            <button
              onClick={() => setSection('experiments')}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm sm:text-base hover:bg-slate-100 dark:hover:bg-[#151F35] transition-colors whitespace-nowrap shrink-0"
            >
              <FlaskConical className="w-4 h-4" />
              Tayyor tajribalar
            </button>

            <button
              onClick={() => setTutorialStep(0)}
              className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium text-sm transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#A78BFA]" />
              Qisqa qo‘llanma
            </button>
          </div>
        </div>

        {/* Right Hero Interactive Schematic Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              Laboratoriya ko‘rinishi
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              1 m = 50 px · SI tizimi
            </span>
          </div>

          <div className="my-4 rounded-xl bg-slate-50 dark:bg-[#080D1B] border border-slate-200 dark:border-slate-800/90 p-4 flex items-center justify-center">
            <svg viewBox="0 0 360 220" className="w-full h-48" aria-label="Fizika tajribalari sxemasi">
              {/* Coordinate grid */}
              <defs>
                <pattern id="hero-grid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path
                    d="M 30 0 L 0 0 0 30"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="360" height="220" fill="url(#hero-grid)" className="text-sky-400" />

              {/* Pendulum */}
              <circle cx="95" cy="24" r="4" fill="#94A3B8" />
              <line x1="95" y1="24" x2="54" y2="128" stroke="#A78BFA" strokeWidth="2" />
              <path
                d="M 54 128 Q 95 152 136 128"
                fill="none"
                stroke="#A78BFA"
                strokeDasharray="4 4"
                strokeOpacity="0.55"
              />
              <circle cx="54" cy="128" r="14" fill="#34D399" />

              {/* Inclined ramp + rolling ball */}
              <polygon points="150,185 330,185 330,105" fill="#151F35" stroke="#38BDF8" strokeWidth="1.5" />
              <circle cx="265" cy="118" r="15" fill="#FB923C" />
              <line x1="265" y1="118" x2="225" y2="136" stroke="#34D399" strokeWidth="2" />
              <polygon points="220,138 231,139 226,129" fill="#34D399" />

              {/* Projectile arc */}
              <path
                d="M 30 190 Q 145 40 250 185"
                fill="none"
                stroke="#F472B6"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              <circle cx="142" cy="114" r="7" fill="#F472B6" />

              {/* Axis label */}
              <text x="14" y="208" fill="#64748B" fontSize="10" fontFamily="JetBrains Mono, monospace">
                g = 9.81 m/s² · T = 2π√(L/g)
              </text>
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 text-center">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#151F35]">
              <div className="text-lg font-bold font-mono tabular-nums text-[#38BDF8]">8</div>
              <div className="text-xs text-slate-600 dark:text-slate-400">Simulyator</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#151F35]">
              <div className="text-lg font-bold font-mono tabular-nums text-[#A78BFA]">12</div>
              <div className="text-xs text-slate-600 dark:text-slate-400">Tayyor tajriba</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#151F35]">
              <div className="text-lg font-bold font-mono tabular-nums text-[#34D399]">12</div>
              <div className="text-xs text-slate-600 dark:text-slate-400">Fizika darsi</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Beginner Workflow */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Laboratoriya qanday ishlaydi?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              To‘rtta oddiy qadamda o‘z fizik tajribangizni yarating
            </p>
          </div>
          <button
            onClick={() => setTutorialStep(0)}
            className="text-sm font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
          >
            Interaktiv darslikni ochish
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TUTORIAL_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold text-[#38BDF8]">
                    {step.num}-qadam
                  </span>
                  <Icon className="w-4 h-4 text-slate-400" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Modules Grid */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Maxsus simulyatsiya bo‘limlari
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Har bir fizik hodisa uchun alohida kalibrlangan laboratoriya rejimi
            </p>
          </div>
          <button
            onClick={() => setSection('lessons')}
            className="text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-[#38BDF8] inline-flex items-center gap-1.5"
          >
            <BookOpen className="w-4 h-4" />
            Nazariy darslarni ko‘rish
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_MODULES.map((mod) => (
            <button
              key={mod.mode}
              onClick={() => openModule(mod.mode)}
              className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-5 hover:border-[#38BDF8]/60 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-mono font-medium"
                    style={{ color: mod.accent }}
                  >
                    {mod.formula}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#38BDF8] group-hover:translate-x-0.5 transition-transform" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {mod.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {mod.desc}
                </p>
              </div>
              <div className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                Laboratoriyani ochish →
              </div>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
