import { useLabStore } from '../../store/useLabStore';

export function LivePhysicsMonitor() {
  const { metrics, selectedInfo, settings } = useLabStore();

  if (!settings.showTelemetry) return null;

  return (
    <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-start justify-between gap-2 z-10">
      <div className="pointer-events-auto grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 shadow-sm">
        <MetricItem label="FPS" value={`${metrics.fps}`} accent="text-[#34D399]" />
        <MetricItem label="Jismlar" value={`${metrics.objectCount}`} accent="text-slate-900 dark:text-white" />
        <MetricItem label="Sim. vaqti" value={`${metrics.simTime.toFixed(1)} s`} accent="text-[#38BDF8]" />
        <MetricItem label="Kinetik E" value={`${metrics.kineticEnergy.toFixed(1)} J`} accent="text-[#FB923C]" />
        <MetricItem label="Potensial E" value={`${metrics.potentialEnergy.toFixed(1)} J`} accent="text-[#A78BFA]" />
        <MetricItem label="Impuls" value={`${metrics.totalMomentum.toFixed(1)}`} accent="text-[#F472B6]" />
        <MetricItem label="Gravitatsiya" value={`${metrics.gravity.toFixed(2)}`} accent="text-[#38BDF8]" />
      </div>

      {selectedInfo && (
        <div className="pointer-events-auto hidden sm:flex items-center gap-3 bg-white/90 dark:bg-[#10182B]/90 border border-[#38BDF8]/40 rounded-xl px-3 py-2 text-xs shadow-sm">
          <span className="font-semibold text-slate-900 dark:text-white">{selectedInfo.label}</span>
          <span className="text-slate-400">·</span>
          <span className="font-mono tabular-nums text-[#34D399]">
            v = {selectedInfo.speed.toFixed(2)} m/s
          </span>
          <span className="text-slate-400">·</span>
          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
            h = {selectedInfo.y.toFixed(2)} m
          </span>
        </div>
      )}
    </div>
  );
}

function MetricItem({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="px-1.5">
      <div className="text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">{label}</div>
      <div className={`text-xs font-mono font-bold tabular-nums whitespace-nowrap ${accent}`}>
        {value}
      </div>
    </div>
  );
}
