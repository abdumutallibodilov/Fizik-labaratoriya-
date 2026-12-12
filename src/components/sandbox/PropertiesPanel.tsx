import { Copy, SlidersHorizontal, Trash2, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import { useLabStore } from '../../store/useLabStore';

const COLORS = ['#38BDF8', '#A78BFA', '#34D399', '#FB923C', '#F472B6', '#94A3B8'];

interface PropertiesPanelProps {
  onUpdateProperty: (patch: Record<string, unknown>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
}

export function PropertiesPanel({
  onUpdateProperty,
  onDelete,
  onDuplicate,
}: PropertiesPanelProps) {
  const { selectedInfo, selectedIds } = useLabStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const content = selectedInfo ? (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            {selectedInfo.label}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {selectedIds.length > 1
              ? `${selectedIds.length} ta jism tanlangan`
              : `X: ${selectedInfo.x.toFixed(2)} m · Y: ${selectedInfo.y.toFixed(2)} m`}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onDuplicate}
            title="Nusxalash"
            aria-label="Jismdan nusxa olish"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F35]"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onDelete}
            title="O‘chirish (Delete)"
            aria-label="Tanlangan jismni o‘chirish"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live readout */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#151F35]">
          <div className="text-slate-500 dark:text-slate-400">Tezlik</div>
          <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
            {selectedInfo.speed.toFixed(2)} m/s
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#151F35]">
          <div className="text-slate-500 dark:text-slate-400">Burchak</div>
          <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
            {selectedInfo.angleDeg.toFixed(0)}°
          </div>
        </div>
      </div>

      {/* Static vs Dynamic */}
      <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-[#151F35] cursor-pointer">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          Qo‘zg‘almas (Statik)
        </span>
        <input
          type="checkbox"
          checked={selectedInfo.isStatic}
          onChange={(e) => onUpdateProperty({ isStatic: e.target.checked })}
          className="h-4 w-4 accent-[#38BDF8]"
        />
      </label>

      {!selectedInfo.isStatic && (
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-300">Massa (kg)</span>
            <span className="font-mono tabular-nums text-[#38BDF8]">
              {selectedInfo.mass.toFixed(2)} kg
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={35}
            step={0.5}
            value={Math.min(35, Math.max(0.5, selectedInfo.mass))}
            onChange={(e) => onUpdateProperty({ mass: Number(e.target.value) })}
            className="w-full"
          />
        </div>
      )}

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="text-slate-600 dark:text-slate-300">Elastiklik (Sakrash)</span>
          <span className="font-mono tabular-nums text-[#34D399]">
            {selectedInfo.restitution.toFixed(2)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={selectedInfo.restitution}
          onChange={(e) => onUpdateProperty({ restitution: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="text-slate-600 dark:text-slate-300">Ishqalanish (μ)</span>
          <span className="font-mono tabular-nums text-[#FB923C]">
            {selectedInfo.friction.toFixed(2)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={selectedInfo.friction}
          onChange={(e) => onUpdateProperty({ friction: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="text-slate-600 dark:text-slate-300">Burchak (°)</span>
          <span className="font-mono tabular-nums text-[#A78BFA]">
            {selectedInfo.angleDeg.toFixed(0)}°
          </span>
        </div>
        <input
          type="range"
          min={-180}
          max={180}
          step={1}
          value={Math.round(selectedInfo.angleDeg)}
          onChange={(e) => onUpdateProperty({ angleDeg: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      {!selectedInfo.isStatic && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              Tezlik Vx (m/s)
            </label>
            <input
              type="number"
              step={0.5}
              value={Number(selectedInfo.vx.toFixed(1))}
              onChange={(e) => onUpdateProperty({ vx: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151F35] text-xs font-mono text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              Tezlik Vy (m/s)
            </label>
            <input
              type="number"
              step={0.5}
              value={Number(selectedInfo.vy.toFixed(1))}
              onChange={(e) => onUpdateProperty({ vy: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151F35] text-xs font-mono text-slate-900 dark:text-white"
            />
          </div>
        </div>
      )}

      {/* Resize quick buttons */}
      <div>
        <span className="block text-xs text-slate-600 dark:text-slate-300 mb-1.5">
          O‘lchamni o‘zgartirish
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onUpdateProperty({ scale: 0.85 })}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-[#151F35]"
          >
            Kichiklashtirish (-15%)
          </button>
          <button
            onClick={() => onUpdateProperty({ scale: 1.15 })}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-[#151F35]"
          >
            Kattalashtirish (+15%)
          </button>
        </div>
      </div>

      {/* Special element controls */}
      {selectedInfo.kind === 'magnet' && (
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-300">Magnit kuchi (N / S)</span>
            <span className="font-mono tabular-nums text-[#F472B6]">
              {selectedInfo.magnetStrength.toFixed(1)}
            </span>
          </div>
          <input
            type="range"
            min={-3}
            max={3}
            step={0.2}
            value={selectedInfo.magnetStrength}
            onChange={(e) => onUpdateProperty({ magnetStrength: Number(e.target.value) })}
            className="w-full"
          />
        </div>
      )}

      {selectedInfo.kind === 'thruster' && (
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-300">Tortish quvvati</span>
            <span className="font-mono tabular-nums text-[#38BDF8]">
              {(selectedInfo.thrustForce * 1000).toFixed(1)} mN
            </span>
          </div>
          <input
            type="range"
            min={0.001}
            max={0.018}
            step={0.001}
            value={selectedInfo.thrustForce}
            onChange={(e) => onUpdateProperty({ thrustForce: Number(e.target.value) })}
            className="w-full"
          />
        </div>
      )}

      {/* Color picker */}
      <div>
        <span className="block text-xs text-slate-600 dark:text-slate-300 mb-1.5">Rang</span>
        <div className="flex items-center gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => onUpdateProperty({ color: c })}
              aria-label={`Rang ${c}`}
              className={`w-6 h-6 rounded-full border-2 transition-transform ${
                selectedInfo.color === c ? 'border-white scale-110' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>
    </div>
  ) : (
    <div className="py-10 text-center space-y-2">
      <SlidersHorizontal className="w-8 h-8 text-slate-400 mx-auto" />
      <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        Jism tanlanmagan
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Xususiyatlarini ko‘rish va o‘zgartirish uchun maydondagi biror jism ustiga bosing.
      </p>
    </div>
  );

  return (
    <>
      {/* Desktop & Tablet Right Panel */}
      <aside
        className={`hidden md:flex flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-12' : 'w-72'
        }`}
        aria-label="Jism xususiyatlari paneli"
      >
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Xususiyatlar panelini ochish' : 'Xususiyatlar panelini yig‘ish'}
            className="w-7 h-7 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#151F35] hover:text-slate-900 dark:hover:text-white"
          >
            {collapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          {!collapsed && (
            <span className="text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
              Fizik xususiyatlar
            </span>
          )}
        </div>

        {!collapsed && <div className="flex-1 overflow-y-auto p-4">{content}</div>}
      </aside>

      {/* Mobile Floating Button + Slide-up Drawer */}
      <div className="md:hidden">
        {selectedInfo && !mobileOpen && (
          <button
            onClick={() => setMobileOpen(true)}
            className="fixed bottom-24 right-4 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#151F35] text-white border border-[#38BDF8]/40 shadow-lg text-xs font-semibold"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#38BDF8]" />
            Xususiyatlar ({selectedInfo.label})
          </button>
        )}

        {mobileOpen && (
          <div className="fixed inset-x-0 bottom-0 z-40 rounded-t-2xl border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10182B] p-4 max-h-[70vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Fizik xususiyatlar
              </span>
              <button
                onClick={() => setMobileOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {content}
          </div>
        )}
      </div>
    </>
  );
}
