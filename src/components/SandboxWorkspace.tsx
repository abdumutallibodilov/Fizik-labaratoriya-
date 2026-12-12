import { X, MousePointerClick, PlusCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { PhysicsSandboxEngine } from '../engine/physicsEngine';
import { useLabStore } from '../store/useLabStore';
import { SimulationMode, ToolType } from '../types/physics';
import { LivePhysicsMonitor } from './sandbox/LivePhysicsMonitor';
import { PropertiesPanel } from './sandbox/PropertiesPanel';
import { SimulationControlBar } from './sandbox/SimulationControlBar';
import { ToolboxPanel } from './sandbox/ToolboxPanel';
import { BallPlayground } from './simulators/BallPlayground';
import { CollisionSimulator } from './simulators/CollisionSimulator';
import { CreativeModes } from './simulators/CreativeModes';
import { GravitySimulator } from './simulators/GravitySimulator';
import { PendulumSimulator } from './simulators/PendulumSimulator';
import { ProjectileSimulator } from './simulators/ProjectileSimulator';
import { SpringSimulator } from './simulators/SpringSimulator';

const MODE_TABS: Array<{ id: SimulationMode; label: string }> = [
  { id: 'sandbox', label: 'Erkin maydon' },
  { id: 'gravity', label: 'Gravitatsiya' },
  { id: 'collisions', label: 'To‘qnashuvlar' },
  { id: 'balls', label: 'Sharlar maydoni' },
  { id: 'pendulum', label: 'Mayatnik' },
  { id: 'spring', label: 'Prujina' },
  { id: 'projectile', label: 'Jismning otilishi' },
  { id: 'creative', label: 'Ijodiy rejimlar' },
];

interface SandboxWorkspaceProps {
  onToggleFullscreen: () => void;
}

export function SandboxWorkspace({ onToggleFullscreen }: SandboxWorkspaceProps) {
  const {
    simMode,
    setSimMode,
    theme,
    activeTool,
    isRunning,
    toggleRunning,
    speedMultiplier,
    gravity,
    settings,
    metrics,
    activePresetId,
    activeExplanation,
    setActivePreset,
    setSelectedIds,
    setSelectedInfo,
    setMetrics,
    setUndoRedoFlags,
    showToast,
  } = useLabStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PhysicsSandboxEngine | null>(null);

  // Initialize Matter.js sandbox engine when in sandbox mode
  useEffect(() => {
    if (simMode !== 'sandbox') return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const eng = new PhysicsSandboxEngine(canvas, {
      onMetrics: (m) => setMetrics(m),
      onSelectionChange: (ids, info) => {
        setSelectedIds(ids);
        setSelectedInfo(info);
      },
      onHistoryChange: (u, r) => setUndoRedoFlags(u, r),
      onNotice: (msg) => showToast(msg),
    });
    engineRef.current = eng;

    if (activePresetId) {
      eng.loadPresetScene(activePresetId);
    } else {
      eng.loadPresetScene('default');
    }

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        eng.resize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      eng.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simMode]);

  // Load preset scene if activePresetId changes while already in sandbox
  useEffect(() => {
    if (simMode === 'sandbox' && engineRef.current && activePresetId) {
      engineRef.current.loadPresetScene(activePresetId);
    }
  }, [simMode, activePresetId]);

  // Sync store states into engine
  useEffect(() => {
    engineRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    engineRef.current?.setTool(activeTool);
  }, [activeTool]);

  useEffect(() => {
    engineRef.current?.setRunning(isRunning);
  }, [isRunning]);

  useEffect(() => {
    engineRef.current?.setSpeedMultiplier(speedMultiplier);
  }, [speedMultiplier]);

  useEffect(() => {
    engineRef.current?.setGravity(gravity);
  }, [gravity]);

  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        toggleRunning();
      } else if (e.key === 'r' || e.key === 'R') {
        engineRef.current?.resetSimulation();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        engineRef.current?.deleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleRunning]);

  const handleQuickSpawn = (tool: ToolType) => {
    if (tool === 'select' || tool === 'explosion' || !containerRef.current) return;
    const w = containerRef.current.clientWidth;
    const h = containerRef.current.clientHeight;
    engineRef.current?.spawnObject(tool, w / 2 + (Math.random() - 0.5) * 60, h * 0.35);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-slate-50 dark:bg-[#080D1B]">
      {/* Top Mode Switcher Strip */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] px-3 sm:px-5 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
        {MODE_TABS.map((tab) => {
          const active = simMode === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSimMode(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#38BDF8] text-[#080D1B]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F35] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      {simMode === 'sandbox' ? (
        <>
          <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
            <ToolboxPanel onQuickSpawn={handleQuickSpawn} />

            {/* Central Interactive Canvas */}
            <div ref={containerRef} className="flex-1 relative min-h-[280px] overflow-hidden">
              <canvas
                ref={canvasRef}
                className={`w-full h-full block touch-none ${
                  activeTool === 'select' ? 'cursor-default' : 'cursor-crosshair'
                }`}
              />

              <LivePhysicsMonitor />

              {/* Preset Explanation Banner */}
              {activeExplanation && (
                <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 sm:max-w-md z-10 rounded-xl border border-[#38BDF8]/40 bg-white/95 dark:bg-[#10182B]/95 px-4 py-3 text-xs shadow-lg flex items-start justify-between gap-3">
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                    {activeExplanation}
                  </p>
                  <button
                    onClick={() => setActivePreset(activePresetId, null)}
                    aria-label="Izohni yopish"
                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Attractive Empty State */}
              {metrics.objectCount === 0 && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                  <div className="pointer-events-auto max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#10182B]/95 p-6 text-center space-y-3 shadow-xl">
                    <MousePointerClick className="w-8 h-8 text-[#38BDF8] mx-auto" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Simulyatsiya maydoni bo‘sh
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Chap paneldan jism tanlab maydonga bosing yoki tezda namuna tajribani yuklang.
                    </p>
                    <button
                      onClick={() => engineRef.current?.loadPresetScene('default')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#38BDF8] text-[#080D1B] text-xs font-bold"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      Namuna jismlarni qo‘yish
                    </button>
                  </div>
                </div>
              )}
            </div>

            <PropertiesPanel
              onUpdateProperty={(patch) => engineRef.current?.updateSelectedProperty(patch)}
              onDelete={() => engineRef.current?.deleteSelected()}
              onDuplicate={() => engineRef.current?.duplicateSelected()}
            />
          </div>

          <SimulationControlBar
            onReset={() => engineRef.current?.resetSimulation()}
            onClear={() => engineRef.current?.clearAll()}
            onUndo={() => engineRef.current?.undo()}
            onRedo={() => engineRef.current?.redo()}
            onToggleFullscreen={onToggleFullscreen}
          />
        </>
      ) : (
        <div className="flex-1 min-h-0 overflow-hidden">
          {simMode === 'gravity' && <GravitySimulator />}
          {simMode === 'collisions' && <CollisionSimulator />}
          {simMode === 'balls' && <BallPlayground />}
          {simMode === 'pendulum' && <PendulumSimulator />}
          {simMode === 'spring' && <SpringSimulator />}
          {simMode === 'projectile' && <ProjectileSimulator />}
          {simMode === 'creative' && <CreativeModes />}
        </div>
      )}
    </div>
  );
}
