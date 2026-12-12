import { Play, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLabStore } from '../../store/useLabStore';

interface TrajectoryRun {
  id: number;
  points: Array<{ x: number; y: number }>;
  color: string;
  angle: number;
  speed: number;
  maxH: number;
  range: number;
  flightTime: number;
}

const RUN_COLORS = ['#38BDF8', '#FB923C', '#34D399', '#A78BFA', '#F472B6'];

export function ProjectileSimulator() {
  const { theme } = useLabStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [angle, setAngle] = useState(45);
  const [speed, setSpeed] = useState(22);
  const [gravity, setGravity] = useState(9.81);
  const [startHeight, setStartHeight] = useState(0);
  const [airDrag, setAirDrag] = useState(false);

  const activeSimRef = useRef<{
    active: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    t: number;
    maxH: number;
    points: Array<{ x: number; y: number }>;
    color: string;
  } | null>(null);

  const [history, setHistory] = useState<TrajectoryRun[]>([]);
  const [liveStats, setLiveStats] = useState({
    maxHeight: 0,
    range: 0,
    flightTime: 0,
    currentSpeed: 0,
  });

  const launch = () => {
    const rad = (angle * Math.PI) / 180;
    const vx = Math.cos(rad) * speed;
    const vy = Math.sin(rad) * speed;
    const color = RUN_COLORS[history.length % RUN_COLORS.length];
    activeSimRef.current = {
      active: true,
      x: 0,
      y: startHeight,
      vx,
      vy,
      t: 0,
      maxH: startHeight,
      points: [{ x: 0, y: startHeight }],
      color,
    };
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;

      const sim = activeSimRef.current;
      if (sim && sim.active) {
        const sub = 4;
        const hDt = dt / sub;
        for (let i = 0; i < sub; i++) {
          if (!sim.active) break;
          const v = Math.hypot(sim.vx, sim.vy);
          const drag = airDrag ? 0.015 * v : 0;
          const ax = -drag * sim.vx;
          const ay = -gravity - drag * sim.vy;
          sim.vx += ax * hDt;
          sim.vy += ay * hDt;
          sim.x += sim.vx * hDt;
          sim.y += sim.vy * hDt;
          sim.t += hDt;
          sim.maxH = Math.max(sim.maxH, sim.y);

          if (sim.y <= 0 && sim.t > 0.05) {
            sim.y = 0;
            sim.active = false;
            sim.points.push({ x: sim.x, y: 0 });
            const finished: TrajectoryRun = {
              id: Date.now(),
              points: [...sim.points],
              color: sim.color,
              angle,
              speed,
              maxH: sim.maxH,
              range: sim.x,
              flightTime: sim.t,
            };
            setHistory((prev) => [...prev.slice(-4), finished]);
          }
        }
        if (sim.active) {
          sim.points.push({ x: sim.x, y: sim.y });
        }
        setLiveStats({
          maxHeight: sim.maxH,
          range: sim.x,
          flightTime: sim.t,
          currentSpeed: Math.hypot(sim.vx, sim.vy),
        });
      }

      draw();
      raf = requestAnimationFrame(tick);
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w < 10 || h < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = theme === 'dark' ? '#080D1B' : '#F8FAFC';
      ctx.fillRect(0, 0, w, h);

      const marginL = 54;
      const groundY = h - 42;
      // Adaptive scale based on max range/height
      const maxObservedX = Math.max(60, ...history.map((r) => r.range * 1.15), (activeSimRef.current?.x || 0) * 1.15);
      const maxObservedY = Math.max(30, ...history.map((r) => r.maxH * 1.25), (activeSimRef.current?.maxH || 0) * 1.25);
      const scaleX = (w - marginL - 28) / maxObservedX;
      const scaleY = (groundY - 40) / maxObservedY;
      const scale = Math.min(scaleX, scaleY);

      // Grid lines every 10m
      ctx.strokeStyle = theme === 'dark' ? 'rgba(56,189,248,0.08)' : 'rgba(15,23,42,0.08)';
      ctx.fillStyle = '#64748B';
      ctx.font = '10px JetBrains Mono, monospace';
      for (let xm = 0; xm <= maxObservedX; xm += 10) {
        const px = marginL + xm * scale;
        if (px > w - 10) break;
        ctx.beginPath();
        ctx.moveTo(px, 20);
        ctx.lineTo(px, groundY);
        ctx.stroke();
        ctx.fillText(`${xm}m`, px - 8, groundY + 16);
      }
      for (let ym = 10; ym <= maxObservedY; ym += 10) {
        const py = groundY - ym * scale;
        if (py < 20) break;
        ctx.beginPath();
        ctx.moveTo(marginL, py);
        ctx.lineTo(w - 15, py);
        ctx.stroke();
        ctx.fillText(`${ym}m`, 10, py + 3);
      }

      // Ground line
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      // Saved comparison trajectories
      for (const run of history) {
        ctx.strokeStyle = run.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        run.points.forEach((pt, idx) => {
          const px = marginL + pt.x * scale;
          const py = groundY - pt.y * scale;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Launcher platform
      const launchY = groundY - startHeight * scale;
      const rad = (angle * Math.PI) / 180;
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(marginL, launchY);
      ctx.lineTo(marginL + Math.cos(rad) * 30, launchY - Math.sin(rad) * 30);
      ctx.stroke();

      // Active projectile
      const sim = activeSimRef.current;
      if (sim) {
        ctx.strokeStyle = sim.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        sim.points.forEach((pt, idx) => {
          const px = marginL + pt.x * scale;
          const py = groundY - pt.y * scale;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        const bx = marginL + sim.x * scale;
        const by = groundY - sim.y * scale;
        ctx.fillStyle = sim.color;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [angle, speed, gravity, startHeight, airDrag, history, theme]);

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden">
      <div className="flex-1 relative min-h-[340px]">
        <canvas ref={canvasRef} className="w-full h-full block" />
        <div className="absolute top-3 left-3 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Maks. balandlik</div>
            <div className="font-mono font-bold tabular-nums text-[#38BDF8]">
              {liveStats.maxHeight.toFixed(2)} m
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Uchish masofasi</div>
            <div className="font-mono font-bold tabular-nums text-[#34D399]">
              {liveStats.range.toFixed(2)} m
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Uchish vaqti</div>
            <div className="font-mono font-bold tabular-nums text-[#A78BFA]">
              {liveStats.flightTime.toFixed(2)} s
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Joriy tezlik</div>
            <div className="font-mono font-bold tabular-nums text-[#FB923C]">
              {liveStats.currentSpeed.toFixed(2)} m/s
            </div>
          </div>
        </div>
      </div>

      <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-4 sm:p-5 overflow-y-auto space-y-4 shrink-0">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Jismning otilishi</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Turli burchak va tezliklarda jismni uchirib, bir nechta trayektoriyalarni solishtiring.
          </p>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span>Otish burchagi (α)</span>
              <span className="font-mono text-[#38BDF8]">{angle}°</span>
            </div>
            <input type="range" min={5} max={85} step={1} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Boshlang‘ich tezlik (v₀)</span>
              <span className="font-mono text-[#34D399]">{speed} m/s</span>
            </div>
            <input type="range" min={5} max={45} step={1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Gravitatsiya (g)</span>
              <span className="font-mono">{gravity.toFixed(2)} m/s²</span>
            </div>
            <input type="range" min={1.6} max={25} step={0.1} value={gravity} onChange={(e) => setGravity(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Boshlang‘ich balandlik (h₀)</span>
              <span className="font-mono">{startHeight} m</span>
            </div>
            <input type="range" min={0} max={20} step={1} value={startHeight} onChange={(e) => setStartHeight(Number(e.target.value))} className="w-full" />
          </div>

          <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-[#151F35] cursor-pointer">
            <span className="font-semibold">Havo qarshiligini qo‘shish</span>
            <input type="checkbox" checked={airDrag} onChange={(e) => setAirDrag(e.target.checked)} className="h-4 w-4 accent-[#38BDF8]" />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={launch}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#F472B6] text-[#080D1B] text-sm font-bold"
          >
            <Play className="w-4 h-4 fill-current" />
            Uchirish
          </button>
          <button
            onClick={() => {
              activeSimRef.current = null;
              setHistory([]);
              setLiveStats({ maxHeight: 0, range: 0, flightTime: 0, currentSpeed: 0 });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <Trash2 className="w-4 h-4" />
            Tozalash
          </button>
        </div>

        {history.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Taqqoslash tarixi ({history.length})</span>
              <button
                onClick={() => setHistory([])}
                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
              >
                <RotateCcw className="w-3 h-3" />
                Nollash
              </button>
            </div>
            <div className="space-y-1.5">
              {history.map((r, i) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#151F35] text-[11px] font-mono"
                >
                  <span style={{ color: r.color }}>
                    #{i + 1} · {r.angle}° / {r.speed}m/s
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    R={r.range.toFixed(1)}m · H={r.maxH.toFixed(1)}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
