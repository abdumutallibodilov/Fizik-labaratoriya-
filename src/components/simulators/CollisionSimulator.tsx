import { Play, Pause, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLabStore } from '../../store/useLabStore';
import { playCollisionSound } from '../../engine/soundEffects';

type CollisionPreset = 'ball-ball' | 'ball-wall' | 'squares' | 'multi';

interface SimBody {
  id: number;
  shape: 'circle' | 'square';
  x: number; // meters
  y: number; // meters
  vx: number; // m/s
  vy: number; // m/s
  mass: number; // kg
  radius: number; // meters
  color: string;
  initialVx: number;
  initialVy: number;
  afterVx: number | null;
  afterVy: number | null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function CollisionSimulator() {
  const { theme, settings } = useLabStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [preset, setPreset] = useState<CollisionPreset>('ball-ball');
  const [elasticMode, setElasticMode] = useState<'elastic' | 'inelastic'>('elastic');
  const [mass1, setMass1] = useState(4);
  const [mass2, setMass2] = useState(2);
  const [vel1, setVel1] = useState(5);
  const [vel2, setVel2] = useState(-3);
  const [angle1, setAngle1] = useState(0);
  const [restitution, setRestitution] = useState(1.0);
  const [friction, setFriction] = useState(0.0);
  const [running, setRunning] = useState(false);

  const bodiesRef = useRef<SimBody[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const [stats, setStats] = useState({
    impactForce: 0,
    totalMomentum: 0,
    kineticEnergy: 0,
    beforeV1: 5,
    beforeV2: -3,
    afterV1: null as number | null,
    afterV2: null as number | null,
  });

  const buildScene = (autoStart = false) => {
    const e = elasticMode === 'elastic' ? restitution : Math.min(0.2, restitution);
    const rad = (angle1 * Math.PI) / 180;
    const vx1 = Math.cos(rad) * vel1;
    const vy1 = Math.sin(rad) * vel1;

    let list: SimBody[] = [];
    if (preset === 'ball-ball') {
      list = [
        { id: 1, shape: 'circle', x: 3.2, y: 4.5, vx: vx1, vy: vy1, mass: mass1, radius: 0.45, color: '#38BDF8', initialVx: vx1, initialVy: vy1, afterVx: null, afterVy: null },
        { id: 2, shape: 'circle', x: 9.8, y: 4.5, vx: vel2, vy: 0, mass: mass2, radius: 0.4, color: '#FB923C', initialVx: vel2, initialVy: 0, afterVx: null, afterVy: null },
      ];
    } else if (preset === 'ball-wall') {
      list = [
        { id: 1, shape: 'circle', x: 3.5, y: 4.5, vx: Math.max(1.5, Math.abs(vel1)), vy: vy1, mass: mass1, radius: 0.5, color: '#38BDF8', initialVx: Math.max(1.5, Math.abs(vel1)), initialVy: vy1, afterVx: null, afterVy: null },
      ];
    } else if (preset === 'squares') {
      list = [
        { id: 1, shape: 'square', x: 3.2, y: 4.5, vx: vx1, vy: vy1, mass: mass1, radius: 0.45, color: '#A78BFA', initialVx: vx1, initialVy: vy1, afterVx: null, afterVy: null },
        { id: 2, shape: 'square', x: 9.5, y: 4.5, vx: vel2, vy: 0, mass: mass2, radius: 0.45, color: '#34D399', initialVx: vel2, initialVy: 0, afterVx: null, afterVy: null },
      ];
    } else {
      list = [
        { id: 1, shape: 'circle', x: 2.5, y: 4.5, vx: Math.max(3, Math.abs(vel1)), vy: 0, mass: mass1, radius: 0.42, color: '#38BDF8', initialVx: Math.max(3, Math.abs(vel1)), initialVy: 0, afterVx: null, afterVy: null },
        { id: 2, shape: 'circle', x: 7.4, y: 4.5, vx: 0, vy: 0, mass: mass2, radius: 0.38, color: '#34D399', initialVx: 0, initialVy: 0, afterVx: null, afterVy: null },
        { id: 3, shape: 'circle', x: 8.6, y: 3.8, vx: 0, vy: 0, mass: mass2, radius: 0.38, color: '#FB923C', initialVx: 0, initialVy: 0, afterVx: null, afterVy: null },
        { id: 4, shape: 'circle', x: 8.6, y: 5.2, vx: 0, vy: 0, mass: mass2, radius: 0.38, color: '#F472B6', initialVx: 0, initialVy: 0, afterVx: null, afterVy: null },
      ];
    }

    bodiesRef.current = list;
    particlesRef.current = [];
    const p = list.reduce((acc, b) => acc + b.mass * Math.hypot(b.vx, b.vy), 0);
    const ke = list.reduce((acc, b) => acc + 0.5 * b.mass * (b.vx * b.vx + b.vy * b.vy), 0);
    setStats({
      impactForce: 0,
      totalMomentum: p,
      kineticEnergy: ke,
      beforeV1: Math.hypot(vx1, vy1),
      beforeV2: Math.abs(vel2),
      afterV1: null,
      afterV2: null,
    });
    setRunning(autoStart);
    void e;
  };

  useEffect(() => {
    buildScene(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, elasticMode, mass1, mass2, vel1, vel2, angle1, restitution]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const pxPerM = 55;

    const step = (now: number) => {
      const dt = Math.min(0.025, (now - last) / 1000);
      last = now;

      const canvas = canvasRef.current;
      const wM = (canvas?.clientWidth || 720) / pxPerM;
      const hM = (canvas?.clientHeight || 480) / pxPerM;

      if (running) {
        const list = bodiesRef.current;
        const e = elasticMode === 'elastic' ? restitution : 0.05;
        let lastImpactForce = 0;

        // Move bodies & surface friction deceleration
        for (const b of list) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          if (friction > 0) {
            const damp = Math.max(0, 1 - friction * dt * 1.4);
            b.vx *= damp;
            b.vy *= damp;
          }

          // Wall collisions
          if (b.x - b.radius < 0.2) {
            b.x = 0.2 + b.radius;
            const oldVx = b.vx;
            b.vx = Math.abs(b.vx) * e;
            lastImpactForce = Math.max(lastImpactForce, (b.mass * Math.abs(b.vx - oldVx)) / 0.02);
            b.afterVx = b.vx;
            b.afterVy = b.vy;
            spawnSparks(b.x - b.radius, b.y, b.color);
            playCollisionSound(0.6, settings.soundEnabled);
          } else if (b.x + b.radius > wM - 0.2) {
            b.x = wM - 0.2 - b.radius;
            const oldVx = b.vx;
            b.vx = -Math.abs(b.vx) * e;
            lastImpactForce = Math.max(lastImpactForce, (b.mass * Math.abs(b.vx - oldVx)) / 0.02);
            b.afterVx = b.vx;
            b.afterVy = b.vy;
            spawnSparks(b.x + b.radius, b.y, b.color);
            playCollisionSound(0.6, settings.soundEnabled);
          }

          if (b.y - b.radius < 0.2) {
            b.y = 0.2 + b.radius;
            b.vy = Math.abs(b.vy) * e;
          } else if (b.y + b.radius > hM - 0.2) {
            b.y = hM - 0.2 - b.radius;
            b.vy = -Math.abs(b.vy) * e;
          }
        }

        // Pairwise body collisions (exact 2D impulse resolution)
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const a = list[i];
            const b = list[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            const minDist = a.radius + b.radius;
            if (dist < minDist && dist > 0.0001) {
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = minDist - dist;
              const totalMass = a.mass + b.mass;
              a.x -= nx * overlap * (b.mass / totalMass);
              a.y -= ny * overlap * (b.mass / totalMass);
              b.x += nx * overlap * (a.mass / totalMass);
              b.y += ny * overlap * (a.mass / totalMass);

              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const velAlongNormal = rvx * nx + rvy * ny;

              if (velAlongNormal < 0) {
                const jImpulse = (-(1 + e) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
                const ix = jImpulse * nx;
                const iy = jImpulse * ny;
                a.vx -= ix / a.mass;
                a.vy -= iy / a.mass;
                b.vx += ix / b.mass;
                b.vy += iy / b.mass;

                a.afterVx = a.vx;
                a.afterVy = a.vy;
                b.afterVx = b.vx;
                b.afterVy = b.vy;

                lastImpactForce = Math.max(lastImpactForce, Math.abs(jImpulse) / 0.018);
                spawnSparks((a.x + b.x) / 2, (a.y + b.y) / 2, '#38BDF8');
                playCollisionSound(Math.min(1, Math.abs(velAlongNormal) / 10), settings.soundEnabled);
              }
            }
          }
        }

        const px = list.reduce((s, b) => s + b.mass * b.vx, 0);
        const py = list.reduce((s, b) => s + b.mass * b.vy, 0);
        const ke = list.reduce((s, b) => s + 0.5 * b.mass * (b.vx * b.vx + b.vy * b.vy), 0);
        setStats((prev) => ({
          ...prev,
          impactForce: lastImpactForce > 0 ? lastImpactForce : prev.impactForce,
          totalMomentum: Math.hypot(px, py),
          kineticEnergy: ke,
          afterV1: list[0]?.afterVx !== null ? Math.hypot(list[0].vx, list[0].vy) : prev.afterV1,
          afterV2: list[1]?.afterVx !== null ? Math.hypot(list[1].vx, list[1].vy) : prev.afterV2,
        }));
      }

      draw(dt);
      raf = requestAnimationFrame(step);
    };

    const spawnSparks = (xM: number, yM: number, color: string) => {
      for (let k = 0; k < 12; k++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.5 + Math.random() * 4;
        particlesRef.current.push({
          x: xM * pxPerM,
          y: yM * pxPerM,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          color,
        });
      }
    };

    const draw = (dt: number) => {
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

      // Grid
      ctx.strokeStyle = theme === 'dark' ? 'rgba(56,189,248,0.06)' : 'rgba(15,23,42,0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += pxPerM) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += pxPerM) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Arena border
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, w - 20, h - 20);

      // Bodies
      for (const b of bodiesRef.current) {
        const cx = b.x * pxPerM;
        const cy = b.y * pxPerM;
        const rPx = b.radius * pxPerM;

        ctx.save();
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = b.color;
        if (b.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(cx - rPx, cy - rPx, rPx * 2, rPx * 2);
        }
        ctx.restore();

        ctx.fillStyle = '#080D1B';
        ctx.font = 'bold 11px Manrope, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${b.mass} kg`, cx, cy);

        // Velocity vector
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 0.15) {
          const ex = cx + b.vx * 14;
          const ey = cy + b.vy * 14;
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }

      // Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life -= dt * 2.5;
        if (p.life <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [running, elasticMode, restitution, friction, theme, settings.soundEnabled]);

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden">
      <div className="flex-1 relative min-h-[340px]">
        <canvas ref={canvasRef} className="w-full h-full block" />
        <div className="absolute top-4 left-4 right-4 flex flex-wrap gap-2 pointer-events-none">
          <div className="pointer-events-auto grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Urilish kuchi (taxm.)</div>
              <div className="font-mono font-bold tabular-nums text-[#FB923C]">
                {stats.impactForce.toFixed(0)} N
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Jami impuls</div>
              <div className="font-mono font-bold tabular-nums text-[#38BDF8]">
                {stats.totalMomentum.toFixed(2)} kg·m/s
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Kinetik energiya</div>
              <div className="font-mono font-bold tabular-nums text-[#34D399]">
                {stats.kineticEnergy.toFixed(2)} J
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Keyingi tezlik (v₁ / v₂)</div>
              <div className="font-mono font-bold tabular-nums text-[#A78BFA]">
                {stats.afterV1 !== null ? stats.afterV1.toFixed(2) : '—'} /{' '}
                {stats.afterV2 !== null ? stats.afterV2.toFixed(2) : '—'} m/s
              </div>
            </div>
          </div>
        </div>
      </div>

      <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-4 sm:p-5 overflow-y-auto space-y-4 shrink-0">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            To‘qnashuvlar laboratoriyasi
          </h2>
        </div>

        {/* Elastic vs Inelastic Mode */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-[#151F35] p-1 rounded-xl">
            <button
              onClick={() => {
                setElasticMode('elastic');
                setRestitution(1.0);
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors ${
                elasticMode === 'elastic'
                  ? 'bg-[#38BDF8] text-[#080D1B]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Elastik to‘qnashuv
            </button>
            <button
              onClick={() => {
                setElasticMode('inelastic');
                setRestitution(0.05);
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors ${
                elasticMode === 'inelastic'
                  ? 'bg-[#FB923C] text-[#080D1B]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Noelastik to‘qnashuv
            </button>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            {elasticMode === 'elastic'
              ? 'Elastik to‘qnashuvda ham impuls, ham kinetik energiya saqlanadi (jismlar sakrab ajraladi).'
              : 'Noelastik to‘qnashuvda impuls saqlanadi, ammo kinetik energiyaning bir qismi issiqlik va deformatsiyaga sarflanadi.'}
          </p>
        </div>

        {/* Scenario presets */}
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'ball-ball', label: 'Shar–shar' },
            { id: 'ball-wall', label: 'Shar–devor' },
            { id: 'squares', label: 'Kvadratlar' },
            { id: 'multi', label: 'Ko‘p jismli' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setPreset(item.id as CollisionPreset)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                preset === item.id
                  ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8]'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#38BDF8]">Massa 1</span>
                <span className="font-mono">{mass1} kg</span>
              </div>
              <input type="range" min={1} max={20} step={0.5} value={mass1} onChange={(e) => setMass1(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#FB923C]">Massa 2</span>
                <span className="font-mono">{mass2} kg</span>
              </div>
              <input type="range" min={1} max={20} step={0.5} value={mass2} onChange={(e) => setMass2(Number(e.target.value))} className="w-full" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between mb-1">
                <span>1-tezlik (v₁)</span>
                <span className="font-mono">{vel1} m/s</span>
              </div>
              <input type="range" min={-10} max={12} step={0.5} value={vel1} onChange={(e) => setVel1(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span>2-tezlik (v₂)</span>
                <span className="font-mono">{vel2} m/s</span>
              </div>
              <input type="range" min={-12} max={10} step={0.5} value={vel2} onChange={(e) => setVel2(Number(e.target.value))} className="w-full" />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>1-jism yo‘nalish burchagi</span>
              <span className="font-mono">{angle1}°</span>
            </div>
            <input type="range" min={-45} max={45} step={1} value={angle1} onChange={(e) => setAngle1(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Elastiklik koeffitsienti (e)</span>
              <span className="font-mono text-[#34D399]">{restitution.toFixed(2)}</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={restitution} onChange={(e) => setRestitution(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Sirt ishqalanishi (μ)</span>
              <span className="font-mono">{friction.toFixed(2)}</span>
            </div>
            <input type="range" min={0} max={0.5} step={0.02} value={friction} onChange={(e) => setFriction(Number(e.target.value))} className="w-full" />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={() => setRunning((r) => !r)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#38BDF8] text-[#080D1B] text-sm font-bold hover:bg-[#38BDF8]/90"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            {running ? 'Pauza' : 'Boshlash'}
          </button>
          <button
            onClick={() => buildScene(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <RotateCcw className="w-4 h-4" />
            Qayta
          </button>
        </div>
      </aside>
    </div>
  );
}
