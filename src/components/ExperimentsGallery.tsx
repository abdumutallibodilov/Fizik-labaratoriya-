import { Play } from 'lucide-react';
import { useState } from 'react';
import { PRESET_EXPERIMENTS } from '../data/presets';
import { useLabStore } from '../store/useLabStore';
import { PresetExperiment } from '../types/physics';

export function ExperimentsGallery() {
  const { setSection, setSimMode, setCreativeSubMode, setGravity, setActivePreset, updateSettings } = useLabStore();
  const [filter, setFilter] = useState<string>('Barchasi');

  const categories = ['Barchasi', ...Array.from(new Set(PRESET_EXPERIMENTS.map((p) => p.category)))];
  const filtered =
    filter === 'Barchasi'
      ? PRESET_EXPERIMENTS
      : PRESET_EXPERIMENTS.filter((p) => p.category === filter);

  const launchExperiment = (exp: PresetExperiment) => {
    setGravity(exp.gravity);
    updateSettings({ airResistance: exp.airResistance });
    if (exp.creativeSubMode) {
      setCreativeSubMode(exp.creativeSubMode);
    }
    setActivePreset(exp.id, exp.explanation);
    setSimMode(exp.targetMode);
    setSection('simulations');
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Tayyor tajribalar galereyasi
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
            12 ta tayyor fizik tajribadan birini tanlang. Har bir tajriba kerakli sahna va fizik
            parametrlarni avtomatik yuklaydi — ularni xohlagancha o‘zgartirishingiz mumkin.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#10182B] border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filter === cat
                  ? 'bg-[#38BDF8] text-[#080D1B]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((exp, idx) => (
          <div
            key={exp.id}
            className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] overflow-hidden flex flex-col justify-between hover:border-[#38BDF8]/60 transition-colors"
          >
            <div>
              {/* Custom Schematic Preview */}
              <div className="h-36 bg-slate-50 dark:bg-[#080D1B] border-b border-slate-200 dark:border-slate-800 flex items-center justify-center p-4">
                <ExperimentPreviewSvg type={exp.previewType} color={exp.accentColor} />
              </div>

              <div className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold" style={{ color: exp.accentColor }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{exp.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">g={exp.gravity}</span>
                </div>

                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {exp.title}
                </h2>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {exp.description}
                </p>
              </div>
            </div>

            <div className="px-5 pb-5">
              <button
                onClick={() => launchExperiment(exp)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 dark:bg-[#151F35] text-white dark:text-[#38BDF8] border border-transparent dark:border-[#38BDF8]/30 text-xs font-bold hover:bg-[#38BDF8] hover:text-[#080D1B] transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Tajribani ochish
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

function ExperimentPreviewSvg({ type, color }: { type: PresetExperiment['previewType']; color: string }) {
  return (
    <svg viewBox="0 0 200 100" className="w-full h-full max-w-[200px]" aria-hidden="true">
      {type === 'freefall' && (
        <>
          <line x1="25" y1="88" x2="175" y2="88" stroke="#475569" strokeWidth="2" />
          <circle cx="70" cy="24" r="10" fill={color} />
          <line x1="70" y1="38" x2="70" y2="72" stroke="#34D399" strokeWidth="2" strokeDasharray="3 3" />
          <circle cx="130" cy="30" r="14" fill="#FB923C" />
          <line x1="130" y1="48" x2="130" y2="75" stroke="#34D399" strokeWidth="2" strokeDasharray="3 3" />
        </>
      )}
      {type === 'collision' && (
        <>
          <circle cx="65" cy="50" r="16" fill={color} />
          <line x1="85" y1="50" x2="108" y2="50" stroke="#34D399" strokeWidth="2" />
          <circle cx="138" cy="50" r="14" fill="#FB923C" />
          <line x1="120" y1="50" x2="102" y2="50" stroke="#F472B6" strokeWidth="2" />
        </>
      )}
      {type === 'pendulum' && (
        <>
          <line x1="65" y1="12" x2="135" y2="12" stroke="#64748B" strokeWidth="3" />
          <line x1="100" y1="12" x2="62" y2="72" stroke="#94A3B8" strokeWidth="2" />
          <path d="M 62 72 Q 100 88 138 72" fill="none" stroke={color} strokeDasharray="4 3" />
          <circle cx="62" cy="72" r="11" fill={color} />
        </>
      )}
      {type === 'spring' && (
        <>
          <line x1="70" y1="10" x2="130" y2="10" stroke="#64748B" strokeWidth="3" />
          <polyline
            points="100,10 90,20 110,30 90,40 110,50 100,60"
            fill="none"
            stroke={color}
            strokeWidth="2.5"
          />
          <rect x="85" y="60" width="30" height="24" rx="4" fill="#38BDF8" />
        </>
      )}
      {type === 'gravity' && (
        <>
          <circle cx="60" cy="50" r="22" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="2" />
          <circle cx="122" cy="50" r="12" fill="#94A3B8" />
          <circle cx="162" cy="50" r="16" fill="#FB923C" />
        </>
      )}
      {type === 'ramp' && (
        <>
          <polygon points="35,85 165,85 165,28" fill="#1E293B" stroke={color} strokeWidth="2" />
          <rect x="108" y="34" width="22" height="22" transform="rotate(-24 119 45)" fill="#38BDF8" />
        </>
      )}
      {type === 'domino' && (
        <>
          <circle cx="32" cy="64" r="9" fill="#FB923C" />
          <rect x="58" y="34" width="9" height="48" rx="2" transform="rotate(18 62 58)" fill={color} />
          <rect x="92" y="34" width="9" height="48" rx="2" transform="rotate(8 96 58)" fill="#A78BFA" />
          <rect x="126" y="34" width="9" height="48" rx="2" fill="#34D399" />
          <rect x="158" y="34" width="9" height="48" rx="2" fill="#38BDF8" />
        </>
      )}
      {type === 'pyramid' && (
        <>
          <circle cx="42" cy="68" r="12" fill="#38BDF8" />
          <circle cx="122" cy="72" r="9" fill={color} />
          <circle cx="142" cy="72" r="9" fill="#FB923C" />
          <circle cx="162" cy="72" r="9" fill="#34D399" />
          <circle cx="132" cy="55" r="9" fill="#F472B6" />
          <circle cx="152" cy="55" r="9" fill={color} />
          <circle cx="142" cy="38" r="9" fill="#38BDF8" />
        </>
      )}
      {type === 'elastic' && (
        <>
          <line x1="40" y1="12" x2="160" y2="12" stroke="#64748B" strokeWidth="3" />
          <line x1="65" y1="12" x2="45" y2="68" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="45" cy="70" r="10" fill={color} />
          <line x1="90" y1="12" x2="90" y2="70" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="90" cy="70" r="10" fill="#38BDF8" />
          <line x1="112" y1="12" x2="112" y2="70" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="112" cy="70" r="10" fill="#A78BFA" />
          <line x1="134" y1="12" x2="134" y2="70" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="134" cy="70" r="10" fill="#FB923C" />
        </>
      )}
      {type === 'rocket' && (
        <>
          <polygon points="100,14 114,50 86,50" fill={color} />
          <rect x="90" y="50" width="20" height="20" fill="#E2E8F0" />
          <polygon points="92,70 108,70 100,90" fill="#FB923C" />
        </>
      )}
      {type === 'orbital' && (
        <>
          <ellipse cx="100" cy="50" rx="68" ry="26" fill="none" stroke={color} strokeDasharray="4 3" />
          <circle cx="100" cy="50" r="14" fill="#FB923C" />
          <circle cx="162" cy="42" r="7" fill="#38BDF8" />
          <circle cx="44" cy="58" r="6" fill="#34D399" />
        </>
      )}
      {type === 'energy' && (
        <>
          <path d="M 28 24 Q 100 96 172 24" fill="none" stroke={color} strokeWidth="3" />
          <circle cx="54" cy="46" r="10" fill="#FB923C" />
        </>
      )}
    </svg>
  );
}
