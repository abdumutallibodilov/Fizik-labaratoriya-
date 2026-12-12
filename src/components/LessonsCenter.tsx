import { ArrowRight, Search } from 'lucide-react';
import { useState } from 'react';
import { PHYSICS_LESSONS } from '../data/lessons';
import { useLabStore } from '../store/useLabStore';

export function LessonsCenter() {
  const { setSection, setSimMode, setActivePreset } = useLabStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Barchasi');

  const categories = ['Barchasi', ...Array.from(new Set(PHYSICS_LESSONS.map((l) => l.category)))];

  const filtered = PHYSICS_LESSONS.filter((lesson) => {
    const matchesCat = category === 'Barchasi' || lesson.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      lesson.title.toLowerCase().includes(q) ||
      lesson.summary.toLowerCase().includes(q) ||
      lesson.formula.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const handleTrySimulation = (lesson: (typeof PHYSICS_LESSONS)[number]) => {
    if (lesson.presetId) {
      setActivePreset(lesson.presetId, lesson.summary);
    } else {
      setActivePreset(null, null);
    }
    setSimMode(lesson.targetMode);
    setSection('simulations');
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Fizika darslari markazi
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
            Asosiy fizik tushunchalar, formulalar va amaliy misollar. Har bir mavzuni jonli
            simulyatorda darhol sinab ko‘rishingiz mumkin.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Mavzu yoki formula qidirish..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] text-sm text-slate-900 dark:text-white w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
            />
          </div>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              category === cat
                ? 'bg-[#38BDF8] text-[#080D1B]'
                : 'bg-white dark:bg-[#10182B] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Lessons Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((lesson) => (
          <article
            key={lesson.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {lesson.category}
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {lesson.title}
              </h2>

              <div className="rounded-xl bg-slate-50 dark:bg-[#080D1B] border border-slate-200 dark:border-slate-800 px-4 py-3 font-mono text-base font-bold text-[#0284C7] dark:text-[#38BDF8]">
                {lesson.formula}
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lesson.summary}
              </p>

              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Belgilar ma’nosi:
                </div>
                <ul className="space-y-1 text-xs">
                  {lesson.symbols.map((s) => (
                    <li key={s.symbol} className="flex items-baseline gap-2">
                      <span className="font-mono font-bold text-[#A78BFA] min-w-[60px]">
                        {s.symbol}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">{s.meaning}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-[#151F35]/60 p-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="font-semibold text-slate-900 dark:text-white">Amaliy misol: </span>
                {lesson.example}
              </div>
            </div>

            <button
              onClick={() => handleTrySimulation(lesson)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#38BDF8] text-[#080D1B] text-xs font-bold hover:bg-[#38BDF8]/90 transition-colors"
            >
              Sinab ko‘rish
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>
        ))}
      </div>
    </main>
  );
}
