import {
  Play,
  Pause,
  RotateCcw,
  Trash2,
  Undo2,
  Redo2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';

const SPEEDS = [0.25, 0.5, 1, 2, 4];

interface SimulationControlBarProps {
  onReset: () => void;
  onClear: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleFullscreen: () => void;
}

export function SimulationControlBar({
  onReset,
  onClear,
  onUndo,
  onRedo,
  onToggleFullscreen,
}: SimulationControlBarProps) {
  const {
    isRunning,
    toggleRunning,
    speedMultiplier,
    setSpeedMultiplier,
    gravity,
    setGravity,
    canUndo,
    canRedo,
    isFullscreen,
  } = useLabStore();

  return (
    <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] px-3 sm:px-5 py-2.5">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Play/Pause/Reset/Clear/Undo/Redo */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={toggleRunning}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              isRunning
                ? 'bg-amber-500/15 text-amber-500 hover:bg-amber-500/25'
                : 'bg-[#34D399] text-[#080D1B] hover:bg-[#34D399]/90'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pauza
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Davom ettirish
              </>
            )}
          </button>

          <button
            onClick={onReset}
            title="Qayta boshlash (R)"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#151F35] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Qayta boshlash</span>
          </button>

          <button
            onClick={onClear}
            title="Maydonni tozalash"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-rose-500/10 hover:text-rose-500 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tozalash</span>
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 hidden sm:block" />

          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Orqaga"
            aria-label="Orqaga qaytarish"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-[#151F35]"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Orqaga</span>
          </button>

          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="Oldinga"
            aria-label="Oldinga qaytarish"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-[#151F35]"
          >
            <Redo2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Oldinga</span>
          </button>
        </div>

        {/* Speed multiplier controls */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#151F35] p-1 rounded-lg">
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => setSpeedMultiplier(s)}
              className={`px-2 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                speedMultiplier === s
                  ? 'bg-[#38BDF8] text-[#080D1B]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Gravity Slider + Fullscreen + Keyboard Hints */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 min-w-[170px]">
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              g:
            </span>
            <input
              type="range"
              min={0}
              max={25}
              step={0.1}
              value={gravity}
              onChange={(e) => setGravity(Number(e.target.value))}
              aria-label="Gravitatsiya tezlanishi"
              className="w-24 sm:w-28"
            />
            <span className="text-xs font-mono tabular-nums text-[#38BDF8] w-16 text-right">
              {gravity.toFixed(2)} m/s²
            </span>
          </div>

          <button
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Chiqish (Esc)' : 'To‘liq ekran'}
            aria-label="To‘liq ekran"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F35]"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Keyboard shortcut hint strip */}
      <div className="hidden xl:flex items-center justify-center gap-5 mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800/60 text-[11px] text-slate-500 dark:text-slate-400">
        <span><kbd className="font-mono text-slate-700 dark:text-slate-300">Space</kbd> — Boshlash / Pauza</span>
        <span>·</span>
        <span><kbd className="font-mono text-slate-700 dark:text-slate-300">R</kbd> — Qayta boshlash</span>
        <span>·</span>
        <span><kbd className="font-mono text-slate-700 dark:text-slate-300">Delete</kbd> — Tanlangan jismni o‘chirish</span>
        <span>·</span>
        <span><kbd className="font-mono text-slate-700 dark:text-slate-300">Esc</kbd> — To‘liq ekrandan chiqish</span>
      </div>
    </div>
  );
}
