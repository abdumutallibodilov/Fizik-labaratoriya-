import { Play, Pause, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLabStore } from '../../store/useLabStore';

export function SpringSimulator() {
  const { theme } = useLabStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [stiffness, setStiffness] = useState(40); // N/m
  const [mass, setMass] = useState(2.0); // kg
  const [damping, setDamping] = useState(0.15);
  const [gravityOn, setGravityOn] = useState(true);
  const [running, setRunning] = useState(true);

  const simRef = useRef({
    x: 0.75, // displacement in meters (+ downward)
    v: 0,
    dragging: false,
    history: [] as number[],
  });

  const [telemetry, setTelemetry] = useState({
    force: -30,
    displacement: 0.75,
    velocity: 0,
    energy: 11.25,
  });

  const resetSpring = () => {
    simRef.current.x = 0.8;
    simRef.current.v = 0;
    simRef.current.history = [];
    setTelemetry({
      force: -stiffness * 0.8,
      displacement: 0.8,
      velocity: 0,
      energy: 0.5 * stiffness * 0.64,
    });
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.025, (now - last) / 1000);
      last = now;
      const s = simRef.current;

      if (running && !s.dragging) {
        const g = gravityOn ? 9.81 : 0;
        // F_net = -k*x + m*g - c*v
        const sub = 4;
        const hDt = dt / sub;
        for (let i = 0; i < sub; i++) {
          const force = -stiffness * s.x + mass * g - damping * s.v;
          const a = force / mass;
          s.v += a * hDt;
          s.x += s.v * hDt;
          s.x = Math.max(-1.1, Math.min(1.6, s.x));
        }

        s.history.push(s.x);
        if (s.history.length > 140) s.history.shift();
      }

      const springForce = -stiffness * s.x;
      const totalE = 0.5 * stiffness * s.x * s.x + 0.5 * mass * s.v * s.v;
      setTelemetry({
        force: springForce,
        displacement: s.x,
        velocity: s.v,
        energy: totalE,
      });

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

      const anchorX = w * 0.38;
      const anchorY = 48;
      const restLenPx = h * 0.36;
      const pxPerM = 95;
      const massY = Math.max(anchorY + 45, Math.min(h - 45, anchorY + restLenPx + simRef.current.x * pxPerM));

      // Equilibrium dashed line
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(anchorX - 90, anchorY + restLenPx);
      ctx.lineTo(anchorX + 90, anchorY + restLenPx);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#38BDF8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('x = 0 (Muvozanat)', anchorX + 96, anchorY + restLenPx + 4);

      // Anchor ceiling
      ctx.fillStyle = '#475569';
      ctx.fillRect(anchorX - 55, anchorY - 10, 110, 10);

      // Coil spring
      const coils = 14;
      const coilW = 18;
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      const span = massY - 24 - anchorY;
      for (let i = 1; i < coils; i++) {
        const y = anchorY + (i / coils) * span;
        const x = anchorX + (i % 2 === 0 ? -coilW : coilW);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(anchorX, massY - 24);
      ctx.stroke();

      // Mass block
      const boxSize = 46 + Math.min(18, mass * 2);
      ctx.save();
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(anchorX - boxSize / 2, massY - boxSize / 2, boxSize, boxSize);
      ctx.restore();

      ctx.fillStyle = '#080D1B';
      ctx.font = 'bold 12px Manrope, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${mass} kg`, anchorX, massY);

      // Displacement wave plot on the right side
      const hist = simRef.current.history;
      if (hist.length > 1 && w > 420) {
        const gx = w * 0.58;
        const gw = w * 0.36;
        const gy = anchorY + restLenPx;
        ctx.strokeStyle = 'rgba(148,163,184,0.25)';
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + gw, gy);
        ctx.stroke();

        ctx.strokeStyle = '#A78BFA';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < hist.length; i++) {
          const px = gx + (i / 140) * gw;
          const py = gy + hist[i] * 55;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, stiffness, mass, damping, gravityOn, theme]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const h = rect.height;
    const anchorY = 48;
    const restLenPx = h * 0.36;
    const pxPerM = 95;
    const y = e.clientY - rect.top;
    const newX = Math.max(-1.0, Math.min(1.5, (y - (anchorY + restLenPx)) / pxPerM));
    simRef.current.x = newX;
    simRef.current.v = 0;
  };

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden">
      <div className="flex-1 relative min-h-[340px]">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            simRef.current.dragging = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            handlePointer(e);
          }}
          onPointerMove={(e) => {
            if (simRef.current.dragging) handlePointer(e);
          }}
          onPointerUp={(e) => {
            simRef.current.dragging = false;
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // ignore
            }
          }}
          className="w-full h-full block cursor-ns-resize"
        />
        <div className="absolute top-3 left-3 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs pointer-events-none">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Elastik kuch (F)</div>
            <div className="font-mono font-bold tabular-nums text-[#FB923C]">
              {telemetry.force.toFixed(1)} N
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Siljish (x)</div>
            <div className="font-mono font-bold tabular-nums text-[#38BDF8]">
              {telemetry.displacement.toFixed(2)} m
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Tezlik (v)</div>
            <div className="font-mono font-bold tabular-nums text-[#34D399]">
              {telemetry.velocity.toFixed(2)} m/s
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Energiya (E)</div>
            <div className="font-mono font-bold tabular-nums text-[#A78BFA]">
              {telemetry.energy.toFixed(2)} J
            </div>
          </div>
        </div>
      </div>

      <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-4 sm:p-5 overflow-y-auto space-y-4 shrink-0">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Prujina simulyatori</h2>
          <div className="mt-2 p-3 rounded-xl bg-slate-50 dark:bg-[#151F35] border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-mono text-sm font-bold text-[#FB923C]">F = -k · x</div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Guk qonuni: Yukni pastga tortib cho‘zing yoki yuqoriga siqing va qo‘yib yuboring.
              Elastiklik kuchi har doim siljishga qarama-qarshi yo‘nalgan bo‘ladi.
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span>Prujina bikirligi (k)</span>
              <span className="font-mono text-[#FB923C]">{stiffness} N/m</span>
            </div>
            <input type="range" min={10} max={120} step={2} value={stiffness} onChange={(e) => setStiffness(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Yuk massasi (m)</span>
              <span className="font-mono text-[#38BDF8]">{mass.toFixed(1)} kg</span>
            </div>
            <input type="range" min={0.5} max={10} step={0.5} value={mass} onChange={(e) => setMass(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>So‘nish (ishqalanish)</span>
              <span className="font-mono">{damping.toFixed(2)}</span>
            </div>
            <input type="range" min={0} max={1.5} step={0.05} value={damping} onChange={(e) => setDamping(Number(e.target.value))} className="w-full" />
          </div>

          <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-[#151F35] cursor-pointer">
            <span className="font-semibold">Gravitatsiya ta’siri (mg)</span>
            <input type="checkbox" checked={gravityOn} onChange={(e) => setGravityOn(e.target.checked)} className="h-4 w-4 accent-[#38BDF8]" />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setRunning((r) => !r)}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#FB923C] text-[#080D1B] text-sm font-bold"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            {running ? 'Pauza' : 'Boshlash'}
          </button>
          <button
            onClick={resetSpring}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            Qayta
          </button>
        </div>
      </aside>
    </div>
  );
}
