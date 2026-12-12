import { Play, Pause, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLabStore } from '../../store/useLabStore';

export function PendulumSimulator() {
  const { theme } = useLabStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [length, setLength] = useState(2.0); // meters
  const [mass, setMass] = useState(3.0); // kg
  const [startAngle, setStartAngle] = useState(35); // degrees
  const [gravity, setGravity] = useState(9.81); // m/s^2
  const [damping, setDamping] = useState(0.02);
  const [compareSecond, setCompareSecond] = useState(true);
  const [length2, setLength2] = useState(1.2);
  const [running, setRunning] = useState(true);

  const stateRef = useRef({
    theta1: (35 * Math.PI) / 180,
    omega1: 0,
    theta2: (35 * Math.PI) / 180,
    omega2: 0,
    trail1: [] as Array<{ x: number; y: number }>,
    trail2: [] as Array<{ x: number; y: number }>,
  });

  const [readout, setReadout] = useState({
    angleDeg: 35,
    velocity: 0,
  });

  const resetPendulums = () => {
    const rad = (startAngle * Math.PI) / 180;
    stateRef.current = {
      theta1: rad,
      omega1: 0,
      theta2: rad,
      omega2: 0,
      trail1: [],
      trail2: [],
    };
    setReadout({ angleDeg: startAngle, velocity: 0 });
  };

  useEffect(() => {
    resetPendulums();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startAngle, length, length2]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const rk4Step = (theta: number, omega: number, L: number, g: number, damp: number, dt: number) => {
      const accel = (th: number, om: number) => -(g / Math.max(0.2, L)) * Math.sin(th) - damp * om;

      const k1_th = omega;
      const k1_om = accel(theta, omega);

      const k2_th = omega + 0.5 * dt * k1_om;
      const k2_om = accel(theta + 0.5 * dt * k1_th, k2_th);

      const k3_th = omega + 0.5 * dt * k2_om;
      const k3_om = accel(theta + 0.5 * dt * k2_th, k3_th);

      const k4_th = omega + dt * k3_om;
      const k4_om = accel(theta + dt * k3_th, k4_th);

      return {
        theta: theta + (dt / 6) * (k1_th + 2 * k2_th + 2 * k3_th + k4_th),
        omega: omega + (dt / 6) * (k1_om + 2 * k2_om + 2 * k3_om + k4_om),
      };
    };

    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;

      const s = stateRef.current;
      if (running) {
        const sub = 4;
        const hDt = dt / sub;
        for (let i = 0; i < sub; i++) {
          const r1 = rk4Step(s.theta1, s.omega1, length, gravity, damping, hDt);
          s.theta1 = r1.theta;
          s.omega1 = r1.omega;
          if (compareSecond) {
            const r2 = rk4Step(s.theta2, s.omega2, length2, gravity, damping, hDt);
            s.theta2 = r2.theta;
            s.omega2 = r2.omega;
          }
        }
        setReadout({
          angleDeg: (s.theta1 * 180) / Math.PI,
          velocity: Math.abs(s.omega1 * length),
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

      const pivotX = w / 2;
      const pivotY = 58;
      const pxPerM = Math.min(115, (h - 120) / 3.4);

      // Reference vertical plumb line
      ctx.strokeStyle = theme === 'dark' ? 'rgba(148,163,184,0.2)' : 'rgba(15,23,42,0.15)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(pivotX, pivotY + length * pxPerM + 30);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pivot bar
      ctx.fillStyle = '#475569';
      ctx.fillRect(pivotX - 60, pivotY - 8, 120, 8);

      const s = stateRef.current;

      // Second comparison pendulum
      if (compareSecond) {
        const len2Px = length2 * pxPerM;
        const bx2 = pivotX + Math.sin(s.theta2) * len2Px;
        const by2 = pivotY + Math.cos(s.theta2) * len2Px;
        s.trail2.push({ x: bx2, y: by2 });
        if (s.trail2.length > 45) s.trail2.shift();

        if (s.trail2.length > 1) {
          ctx.strokeStyle = 'rgba(167, 139, 250, 0.38)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(s.trail2[0].x, s.trail2[0].y);
          for (const pt of s.trail2) ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
        }

        ctx.strokeStyle = '#A78BFA';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bx2, by2);
        ctx.stroke();

        ctx.fillStyle = '#A78BFA';
        ctx.beginPath();
        ctx.arc(bx2, by2, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Primary pendulum
      const len1Px = length * pxPerM;
      const bx1 = pivotX + Math.sin(s.theta1) * len1Px;
      const by1 = pivotY + Math.cos(s.theta1) * len1Px;
      s.trail1.push({ x: bx1, y: by1 });
      if (s.trail1.length > 55) s.trail1.shift();

      if (s.trail1.length > 1) {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(s.trail1[0].x, s.trail1[0].y);
        for (const pt of s.trail1) ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bx1, by1);
      ctx.stroke();

      const bobRadius = 14 + Math.min(14, mass * 1.1);
      ctx.save();
      ctx.shadowColor = '#34D399';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#34D399';
      ctx.beginPath();
      ctx.arc(bx1, by1, bobRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#080D1B';
      ctx.font = 'bold 11px Manrope, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${mass}kg`, bx1, by1);

      ctx.restore();
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, length, length2, mass, gravity, damping, compareSecond, theme]);

  const period = gravity > 0.05 ? 2 * Math.PI * Math.sqrt(length / gravity) : Infinity;
  const freq = Number.isFinite(period) ? 1 / period : 0;

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden">
      <div className="flex-1 relative min-h-[340px]">
        <canvas ref={canvasRef} className="w-full h-full block" />
        <div className="absolute top-3 left-3 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Davr (T)</div>
            <div className="font-mono font-bold tabular-nums text-[#34D399]">
              {Number.isFinite(period) ? `${period.toFixed(2)} s` : '∞'}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Chastota (f)</div>
            <div className="font-mono font-bold tabular-nums text-[#38BDF8]">
              {freq.toFixed(2)} Hz
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Og‘ish burchagi</div>
            <div className="font-mono font-bold tabular-nums text-[#A78BFA]">
              {readout.angleDeg.toFixed(1)}°
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Joriy tezlik</div>
            <div className="font-mono font-bold tabular-nums text-[#FB923C]">
              {readout.velocity.toFixed(2)} m/s
            </div>
          </div>
        </div>
      </div>

      <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-4 sm:p-5 overflow-y-auto space-y-4 shrink-0">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Mayatnik simulyatori</h2>
          <div className="mt-2 p-3 rounded-xl bg-slate-50 dark:bg-[#151F35] border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-mono text-sm font-bold text-[#34D399]">T = 2π√(L/g)</div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Mayatnikning bir marta to‘liq borib-kelish vaqti (T) faqat ip uzunligi (L) va
              gravitatsiyaga (g) bog‘liq. Yuk massasi davrni o‘zgartirmaydi!
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span>Ip uzunligi (L₁)</span>
              <span className="font-mono text-[#34D399]">{length.toFixed(2)} m</span>
            </div>
            <input type="range" min={0.4} max={3.2} step={0.1} value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Yuk massasi (m)</span>
              <span className="font-mono">{mass.toFixed(1)} kg</span>
            </div>
            <input type="range" min={0.5} max={12} step={0.5} value={mass} onChange={(e) => setMass(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Boshlang‘ich burchak</span>
              <span className="font-mono">{startAngle}°</span>
            </div>
            <input type="range" min={5} max={85} step={1} value={startAngle} onChange={(e) => setStartAngle(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Gravitatsiya (g)</span>
              <span className="font-mono text-[#38BDF8]">{gravity.toFixed(2)} m/s²</span>
            </div>
            <input type="range" min={1} max={25} step={0.1} value={gravity} onChange={(e) => setGravity(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>So‘nish (havo qarshiligi)</span>
              <span className="font-mono">{damping.toFixed(2)}</span>
            </div>
            <input type="range" min={0} max={0.35} step={0.01} value={damping} onChange={(e) => setDamping(Number(e.target.value))} className="w-full" />
          </div>

          <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-[#151F35] cursor-pointer">
            <span className="font-semibold">2-mayatnik bilan taqqoslash</span>
            <input type="checkbox" checked={compareSecond} onChange={(e) => setCompareSecond(e.target.checked)} className="h-4 w-4 accent-[#A78BFA]" />
          </label>

          {compareSecond && (
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#A78BFA]">2-ip uzunligi (L₂)</span>
                <span className="font-mono text-[#A78BFA]">{length2.toFixed(2)} m</span>
              </div>
              <input type="range" min={0.4} max={3.2} step={0.1} value={length2} onChange={(e) => setLength2(Number(e.target.value))} className="w-full" />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setRunning((r) => !r)}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#34D399] text-[#080D1B] text-sm font-bold"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            {running ? 'To‘xtatish' : 'Boshlash'}
          </button>
          <button
            onClick={resetPendulums}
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
