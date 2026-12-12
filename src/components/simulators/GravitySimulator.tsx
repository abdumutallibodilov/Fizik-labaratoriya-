import { Play, Pause, RotateCcw, ArrowDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLabStore } from '../../store/useLabStore';

const PLANET_PRESETS = [
  { id: 'earth', name: 'Yer', g: 9.81, color: '#38BDF8' },
  { id: 'moon', name: 'Oy', g: 1.62, color: '#94A3B8' },
  { id: 'mars', name: 'Mars', g: 3.71, color: '#FB923C' },
  { id: 'jupiter', name: 'Yupiter', g: 24.79, color: '#F472B6' },
  { id: 'zero', name: 'Vaznsizlik', g: 0, color: '#A78BFA' },
];

interface DropBody {
  label: string;
  mass: number;
  radius: number;
  y: number; // height in meters from ground
  vy: number; // m/s (positive downward)
  ay: number; // m/s^2
  landedTime: number | null;
  color: string;
}

export function GravitySimulator() {
  const { theme } = useLabStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [gravity, setGravity] = useState(9.81);
  const [dropHeight, setDropHeight] = useState(10); // meters
  const [mass1, setMass1] = useState(2); // kg
  const [mass2, setMass2] = useState(15); // kg
  const [airResistance, setAirResistance] = useState(false);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const bodiesRef = useRef<[DropBody, DropBody]>([
    { label: 'Yengil shar', mass: 2, radius: 18, y: 10, vy: 0, ay: 9.81, landedTime: null, color: '#38BDF8' },
    { label: 'Og‘ir shar', mass: 15, radius: 24, y: 10, vy: 0, ay: 9.81, landedTime: null, color: '#FB923C' },
  ]);

  const [telemetry, setTelemetry] = useState<[DropBody, DropBody]>(bodiesRef.current);

  const resetBodies = (startImmediately = false) => {
    const b1: DropBody = {
      label: '1-jism',
      mass: mass1,
      radius: 17,
      y: dropHeight,
      vy: 0,
      ay: gravity,
      landedTime: null,
      color: '#38BDF8',
    };
    const b2: DropBody = {
      label: '2-jism',
      mass: mass2,
      radius: 24,
      y: dropHeight,
      vy: 0,
      ay: gravity,
      landedTime: null,
      color: '#FB923C',
    };
    bodiesRef.current = [b1, b2];
    setTelemetry([{ ...b1 }, { ...b2 }]);
    setElapsed(0);
    setRunning(startImmediately);
  };

  useEffect(() => {
    if (!running && elapsed === 0) {
      resetBodies(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropHeight, mass1, mass2, gravity]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let simT = elapsed;

    const step = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;

      if (running) {
        simT += dt;
        const nextBodies = bodiesRef.current;
        let allLanded = true;

        for (let i = 0; i < 2; i++) {
          const b = nextBodies[i];
          if (b.y <= 0 && b.vy >= 0) {
            b.y = 0;
            b.vy = 0;
            b.ay = 0;
            if (b.landedTime === null) b.landedTime = simT;
            continue;
          }
          allLanded = false;
          // Aerodynamic drag approximation: F_d = 0.5 * rho * Cd * A * v^2
          // Lighter body with relatively larger surface-to-mass ratio slows down more when airResistance is ON
          const area = Math.PI * Math.pow(b.radius / 100, 2); // m^2 scaled
          const dragAccel = airResistance
            ? (0.5 * 1.225 * 0.47 * area * 8 * b.vy * Math.abs(b.vy)) / b.mass
            : 0;
          b.ay = Math.max(0, gravity - dragAccel);
          b.vy += b.ay * dt;
          b.y = Math.max(0, b.y - b.vy * dt);
          if (b.y === 0 && b.landedTime === null) {
            b.landedTime = simT;
          }
        }

        setElapsed(simT);
        setTelemetry([{ ...nextBodies[0] }, { ...nextBodies[1] }]);
        if (allLanded && gravity > 0) {
          setRunning(false);
        }
      }

      drawCanvas();
      raf = requestAnimationFrame(step);
    };

    const drawCanvas = () => {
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

      const groundY = h - 42;
      const topY = 48;
      const scalePxPerM = (groundY - topY) / Math.max(dropHeight, 2);

      // Height ruler markers
      ctx.strokeStyle = theme === 'dark' ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.1)';
      ctx.fillStyle = theme === 'dark' ? '#64748B' : '#64748B';
      ctx.font = '11px JetBrains Mono, monospace';
      for (let m = 0; m <= dropHeight; m += Math.max(1, Math.round(dropHeight / 5))) {
        const yy = groundY - m * scalePxPerM;
        ctx.beginPath();
        ctx.moveTo(48, yy);
        ctx.lineTo(w - 24, yy);
        ctx.stroke();
        ctx.fillText(`${m} m`, 10, yy + 4);
      }

      // Ground
      ctx.fillStyle = theme === 'dark' ? '#151F35' : '#E2E8F0';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      // Two falling bodies
      const xs = [w * 0.36, w * 0.66];
      bodiesRef.current.forEach((b, idx) => {
        const cx = xs[idx];
        const cy = groundY - b.y * scalePxPerM - b.radius;

        // Subtle glow
        ctx.save();
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(cx, cy, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Mass label inside ball
        ctx.fillStyle = '#080D1B';
        ctx.font = 'bold 11px Manrope, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${b.mass}kg`, cx, cy);

        // Velocity vector (green)
        if (b.vy > 0.15) {
          const vLen = Math.min(85, b.vy * 5);
          drawVector(ctx, cx - b.radius - 12, cy, cx - b.radius - 12, cy + vLen, '#34D399', `v=${b.vy.toFixed(1)}`);
        }
        // Acceleration vector (purple)
        if (b.ay > 0.05) {
          const aLen = Math.min(70, b.ay * 3);
          drawVector(ctx, cx + b.radius + 12, cy, cx + b.radius + 12, cy + aLen, '#A78BFA', `a=${b.ay.toFixed(1)}`);
        }
      });

      ctx.restore();
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [running, gravity, airResistance, dropHeight, theme, elapsed]);

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden">
      {/* Left Canvas Stage */}
      <div className="flex-1 relative min-h-[360px] flex flex-col">
        <canvas ref={canvasRef} className="w-full flex-1 block" />

        {/* Top vector legend */}
        <div className="absolute top-3 left-14 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-4 px-3.5 py-2 rounded-xl bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-mono text-[#34D399]">↓ Tezlik vektori (v)</span>
            <span className="font-mono text-[#A78BFA]">↓ Tezlanish vektori (a)</span>
            <span className="font-mono text-slate-600 dark:text-slate-300">
              Vaqt: {elapsed.toFixed(2)} s
            </span>
          </div>
        </div>
      </div>

      {/* Right Control & Live Telemetry Deck */}
      <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-4 sm:p-5 overflow-y-auto space-y-5 shrink-0">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Gravitatsiya simulyatori
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
            Gravitatsiya — jismlarning bir-birini tortish kuchi. Yer yuzasida erkin tushish
            tezlanishi taxminan 9.81 m/s² ga teng.
          </p>
        </div>

        {/* Planet Presets */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Sayyoralar bo‘yicha tezlanish (g)
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-1.5">
            {PLANET_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setGravity(p.g);
                  resetBodies(false);
                }}
                className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                  Math.abs(gravity - p.g) < 0.05
                    ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#151F35] text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="text-xs font-bold">{p.name}</div>
                <div className="text-[11px] font-mono tabular-nums" style={{ color: p.color }}>
                  {p.g} m/s²
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Gravity */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Maxsus gravitatsiya (m/s²)
            </span>
            <input
              type="number"
              min={0}
              max={50}
              step={0.1}
              value={gravity}
              onChange={(e) => setGravity(Math.max(0, Math.min(50, Number(e.target.value))))}
              className="w-20 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151F35] text-right font-mono text-xs text-[#38BDF8]"
            />
          </div>
          <input
            type="range"
            min={0}
            max={30}
            step={0.1}
            value={Math.min(30, gravity)}
            onChange={(e) => setGravity(Number(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Height & Masses */}
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-600 dark:text-slate-300">Tushish balandligi</span>
              <span className="font-mono tabular-nums text-[#38BDF8]">{dropHeight} m</span>
            </div>
            <input
              type="range"
              min={2}
              max={25}
              step={1}
              value={dropHeight}
              onChange={(e) => setDropHeight(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#38BDF8]">1-jism massasi</span>
                <span className="font-mono tabular-nums">{mass1} kg</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={30}
                step={0.5}
                value={mass1}
                onChange={(e) => setMass1(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#FB923C]">2-jism massasi</span>
                <span className="font-mono tabular-nums">{mass2} kg</span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                step={1}
                value={mass2}
                onChange={(e) => setMass2(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </div>

        {/* Air resistance toggle & explanation */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#151F35] space-y-2">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Havo qarshiligi
            </span>
            <input
              type="checkbox"
              checked={airResistance}
              onChange={(e) => setAirResistance(e.target.checked)}
              className="h-4 w-4 accent-[#38BDF8]"
            />
          </label>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            {airResistance
              ? 'Havo qarshiligi YOQILGAN: Yengil jismga havoning qarshiligi tezroq ta’sir qiladi va u og‘ir jismdan kechroq yerga tushadi.'
              : 'Havo qarshiligi O‘CHIRILGAN (Vakuum): Massasi turlicha bo‘lsa ham, ikkala jism bir xil tezlanish bilan aynan bir vaqtda yerga tushadi.'}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (telemetry[0].y === 0 && telemetry[1].y === 0) {
                resetBodies(true);
              } else {
                setRunning((v) => !v);
              }
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#38BDF8] text-[#080D1B] text-sm font-bold hover:bg-[#38BDF8]/90"
          >
            {running ? (
              <>
                <Pause className="w-4 h-4" />
                Pauza
              </>
            ) : (
              <>
                <ArrowDown className="w-4 h-4" />
                {elapsed > 0 && telemetry[0].y > 0 ? 'Davom ettirish' : 'Tashlash'}
              </>
            )}
          </button>

          <button
            onClick={() => resetBodies(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#151F35]"
          >
            <RotateCcw className="w-4 h-4" />
            Qayta
          </button>
        </div>

        {/* Live Telemetry Table */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {telemetry.map((b, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D1B]/60 space-y-1"
            >
              <div className="font-bold" style={{ color: b.color }}>
                {idx + 1}-jism ({b.mass} kg)
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Tezlik:</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {b.vy.toFixed(2)} m/s
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Tezlanish:</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {b.ay.toFixed(2)} m/s²
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Balandlik:</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {b.y.toFixed(2)} m
                </span>
              </div>
              {b.landedTime !== null && (
                <div className="text-[11px] font-mono text-[#34D399] pt-0.5">
                  Tushish vaqti: {b.landedTime.toFixed(2)} s
                </div>
              )}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

function drawVector(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  label: string
) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2 + 5);
  ctx.lineTo(x2 - 4, y2 - 3);
  ctx.lineTo(x2 + 4, y2 - 3);
  ctx.closePath();
  ctx.fill();

  ctx.font = '10px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x2, y2 + 15);
}
