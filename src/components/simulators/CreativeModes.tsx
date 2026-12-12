import Matter from 'matter-js';
import { RotateCcw, Sparkles, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLabStore } from '../../store/useLabStore';
import { CreativeSubMode } from '../../types/physics';
import { Orbital3DScene } from './Orbital3DScene';

const SUBMODES: Array<{ id: CreativeSubMode; label: string; approx?: boolean }> = [
  { id: 'orbital3d', label: '3D Gravitatsiya' },
  { id: 'domino', label: 'Domino zanjiri' },
  { id: 'zerog', label: 'Vaznsizlik' },
  { id: 'magnet', label: 'Magnit tajribasi', approx: true },
  { id: 'particles', label: 'Zarrachalar maydoni', approx: true },
];

export function CreativeModes() {
  const { creativeSubMode, setCreativeSubMode, theme } = useLabStore();

  return (
    <div className="flex flex-col h-full w-full overflow-hidden">
      {/* Submode selector */}
      <div className="flex items-center gap-2 overflow-x-auto px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B]">
        {SUBMODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setCreativeSubMode(m.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              creativeSubMode === m.id
                ? 'bg-[#A78BFA] text-[#080D1B]'
                : 'bg-slate-100 dark:bg-[#151F35] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {m.label}
            {m.approx ? ' (~)' : ''}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 relative">
        {creativeSubMode === 'orbital3d' && <Orbital3DScene />}
        {creativeSubMode === 'domino' && <DominoAndZeroGPlayground mode="domino" theme={theme} />}
        {creativeSubMode === 'zerog' && <DominoAndZeroGPlayground mode="zerog" theme={theme} />}
        {creativeSubMode === 'magnet' && <MagnetPlayground theme={theme} />}
        {creativeSubMode === 'particles' && <ParticlePlayground theme={theme} />}
      </div>
    </div>
  );
}

function DominoAndZeroGPlayground({ mode, theme }: { mode: 'domino' | 'zerog'; theme: 'dark' | 'light' }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const triggerRef = useRef<(() => void) | null>(null);
  const resetRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = Matter.Engine.create({ positionIterations: 8, velocityIterations: 6 });
    engine.gravity.y = mode === 'zerog' ? 0 : 9.81 * 0.05;
    engineRef.current = engine;

    const setup = () => {
      Matter.World.clear(engine.world, false);
      const w = canvas.clientWidth || 760;
      const h = canvas.clientHeight || 480;
      const t = 60;
      const walls = [
        Matter.Bodies.rectangle(w / 2, h + t / 2 - 4, w + t * 2, t, { isStatic: true, restitution: 0.9 }),
        Matter.Bodies.rectangle(w / 2, -t / 2, w + t * 2, t, { isStatic: true, restitution: 0.9 }),
        Matter.Bodies.rectangle(-t / 2, h / 2, t, h + t * 2, { isStatic: true, restitution: 0.9 }),
        Matter.Bodies.rectangle(w + t / 2, h / 2, t, h + t * 2, { isStatic: true, restitution: 0.9 }),
      ];
      Matter.Composite.add(engine.world, walls);

      if (mode === 'domino') {
        const count = Math.min(13, Math.floor((w - 180) / 42));
        const startX = (w - (count - 1) * 42) / 2;
        for (let i = 0; i < count; i++) {
          const dom = Matter.Bodies.rectangle(startX + i * 42, h - 60, 14, 108, {
            friction: 0.5,
            restitution: 0.15,
            density: 0.003,
            label: 'domino',
          });
          Matter.Composite.add(engine.world, dom);
        }
        triggerRef.current = () => {
          const pusher = Matter.Bodies.circle(startX - 80, h - 115, 18, {
            restitution: 0.6,
            density: 0.005,
            label: 'ball',
          });
          Matter.Body.setVelocity(pusher, { x: 8, y: 0 });
          Matter.Composite.add(engine.world, pusher);
        };
      } else {
        for (let i = 0; i < 14; i++) {
          const b =
            i % 2 === 0
              ? Matter.Bodies.circle(100 + ((i * 80) % (w - 200)), 80 + ((i * 55) % (h - 160)), 20, {
                  restitution: 0.98,
                  frictionAir: 0,
                  friction: 0,
                  label: 'zerog',
                })
              : Matter.Bodies.rectangle(100 + ((i * 80) % (w - 200)), 80 + ((i * 55) % (h - 160)), 36, 36, {
                  restitution: 0.98,
                  frictionAir: 0,
                  friction: 0,
                  label: 'zerog',
                });
          Matter.Body.setVelocity(b, { x: (Math.random() - 0.5) * 5, y: (Math.random() - 0.5) * 5 });
          Matter.Composite.add(engine.world, b);
        }
        triggerRef.current = () => {
          for (const b of Matter.Composite.allBodies(engine.world)) {
            if (!b.isStatic) {
              Matter.Body.applyForce(b, b.position, {
                x: (Math.random() - 0.5) * 0.04,
                y: (Math.random() - 0.5) * 0.04,
              });
            }
          }
        };
      }
    };

    setup();
    resetRef.current = setup;

    let raf = 0;
    const tick = () => {
      Matter.Engine.update(engine, 1000 / 60);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.fillStyle = theme === 'dark' ? '#080D1B' : '#F8FAFC';
        ctx.fillRect(0, 0, cw, ch);

        const colors = ['#38BDF8', '#A78BFA', '#34D399', '#FB923C', '#F472B6'];
        let idx = 0;
        for (const b of Matter.Composite.allBodies(engine.world)) {
          if (b.isStatic) continue;
          ctx.fillStyle = colors[idx++ % colors.length];
          ctx.beginPath();
          ctx.moveTo(b.vertices[0].x, b.vertices[0].y);
          for (let i = 1; i < b.vertices.length; i++) ctx.lineTo(b.vertices[i].x, b.vertices[i].y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    };
  }, [mode, theme]);

  return (
    <div className="relative w-full h-full min-h-[380px]">
      <canvas
        ref={canvasRef}
        onClick={(e) => {
          const engine = engineRef.current;
          if (!engine) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          if (mode === 'domino') {
            Matter.Composite.add(
              engine.world,
              Matter.Bodies.rectangle(x, y, 14, 108, { friction: 0.5, restitution: 0.15, density: 0.003 })
            );
          } else {
            const ball = Matter.Bodies.circle(x, y, 20, { restitution: 0.98, frictionAir: 0 });
            Matter.Body.setVelocity(ball, { x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 6 });
            Matter.Composite.add(engine.world, ball);
          }
        }}
        className="w-full h-full block cursor-pointer"
      />
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 text-xs">
          <span className="font-bold text-slate-900 dark:text-white">
            {mode === 'domino' ? 'Domino zanjiri' : 'Vaznsizlik maydoni (g = 0 m/s²)'}
          </span>
          <span className="text-slate-500 dark:text-slate-400 ml-2">
            · Yangi element qo‘shish uchun bosing
          </span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => triggerRef.current?.()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FB923C] text-[#080D1B] text-xs font-bold"
          >
            <Zap className="w-3.5 h-3.5" />
            {mode === 'domino' ? 'Zanjirni boshlash' : 'Turtki berish'}
          </button>
          <button
            onClick={() => resetRef.current?.()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Qayta
          </button>
        </div>
      </div>
    </div>
  );
}

function MagnetPlayground({ theme }: { theme: 'dark' | 'light' }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [polarity, setPolarity] = useState<'attract' | 'repel'>('attract');
  const polesRef = useRef([
    { x: 260, y: 240, sign: 1, dragging: false },
    { x: 520, y: 240, sign: -1, dragging: false },
  ]);
  const ballsRef = useRef(
    Array.from({ length: 14 }, (_, i) => ({
      x: 160 + (i % 7) * 75,
      y: 120 + Math.floor(i / 7) * 210,
      vx: 0,
      vy: 0,
      charge: i % 2 === 0 ? 1 : -1,
    }))
  );

  useEffect(() => {
    polesRef.current[1].sign = polarity === 'attract' ? -1 : 1;
  }, [polarity]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;

      for (const b of ballsRef.current) {
        for (const p of polesRef.current) {
          const dx = p.x - b.x;
          const dy = p.y - b.y;
          const distSq = Math.max(900, dx * dx + dy * dy);
          const dist = Math.sqrt(distSq);
          // Simplified inverse-square magnetic pole attraction/repulsion
          const force = (p.sign * 14000) / distSq;
          b.vx += (dx / dist) * force * 0.016;
          b.vy += (dy / dist) * force * 0.016;
        }
        b.vx *= 0.985;
        b.vy *= 0.985;
        b.x += b.vx;
        b.y += b.vy;

        if (b.x < 14) { b.x = 14; b.vx *= -0.7; }
        if (b.x > cw - 14) { b.x = cw - 14; b.vx *= -0.7; }
        if (b.y < 14) { b.y = 14; b.vy *= -0.7; }
        if (b.y > ch - 14) { b.y = ch - 14; b.vy *= -0.7; }
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.fillStyle = theme === 'dark' ? '#080D1B' : '#F8FAFC';
        ctx.fillRect(0, 0, cw, ch);

        for (const p of polesRef.current) {
          ctx.strokeStyle = p.sign > 0 ? 'rgba(244,63,94,0.2)' : 'rgba(56,189,248,0.2)';
          ctx.setLineDash([4, 4]);
          for (const r of [60, 110, 165]) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.setLineDash([]);
          ctx.fillStyle = p.sign > 0 ? '#F43F5E' : '#38BDF8';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 14px Manrope, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.sign > 0 ? 'N' : 'S', p.x, p.y);
        }

        for (const b of ballsRef.current) {
          ctx.fillStyle = '#94A3B8';
          ctx.beginPath();
          ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [theme]);

  return (
    <div className="relative w-full h-full min-h-[380px]">
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          for (const p of polesRef.current) {
            if (Math.hypot(x - p.x, y - p.y) < 34) p.dragging = true;
          }
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          for (const p of polesRef.current) {
            if (p.dragging) { p.x = x; p.y = y; }
          }
        }}
        onPointerUp={() => {
          for (const p of polesRef.current) p.dragging = false;
        }}
        className="w-full h-full block cursor-grab"
      />
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 text-xs">
          <span className="font-bold text-slate-900 dark:text-white">Magnit tajribasi</span>
          <span className="text-amber-500 ml-2 font-medium">(Soddalashtirilgan tortish/itarish modeli)</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5 bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setPolarity('attract')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              polarity === 'attract' ? 'bg-[#38BDF8] text-[#080D1B]' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            N va S (Tortishish)
          </button>
          <button
            onClick={() => setPolarity('repel')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              polarity === 'repel' ? 'bg-[#F43F5E] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            N va N (Itarishish)
          </button>
        </div>
      </div>
    </div>
  );
}

function ParticlePlayground({ theme }: { theme: 'dark' | 'light' }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [forceMode, setForceMode] = useState<'attract' | 'repel' | 'vortex'>('attract');
  const [gravityY, setGravityY] = useState(0);
  const count = typeof window !== 'undefined' && window.innerWidth < 768 ? 600 : 1200;

  const pointerRef = useRef({ x: 350, y: 220, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cw = canvas.clientWidth || 760;
    const ch = canvas.clientHeight || 480;

    const px = new Float32Array(count);
    const py = new Float32Array(count);
    const vx = new Float32Array(count);
    const vy = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      px[i] = Math.random() * cw;
      py[i] = Math.random() * ch;
      vx[i] = (Math.random() - 0.5) * 1.5;
      vy[i] = (Math.random() - 0.5) * 1.5;
    }

    let raf = 0;
    const tick = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const ptr = pointerRef.current;

      for (let i = 0; i < count; i++) {
        if (ptr.active) {
          const dx = ptr.x - px[i];
          const dy = ptr.y - py[i];
          const distSq = Math.max(120, dx * dx + dy * dy);
          const dist = Math.sqrt(distSq);
          if (forceMode === 'attract') {
            vx[i] += (dx / dist) * 0.65;
            vy[i] += (dy / dist) * 0.65;
          } else if (forceMode === 'repel') {
            vx[i] -= (dx / dist) * 1.1;
            vy[i] -= (dy / dist) * 1.1;
          } else {
            vx[i] += (-dy / dist) * 0.8 + (dx / dist) * 0.2;
            vy[i] += (dx / dist) * 0.8 + (dy / dist) * 0.2;
          }
        }
        vy[i] += gravityY * 0.04;
        vx[i] *= 0.985;
        vy[i] *= 0.985;
        px[i] += vx[i];
        py[i] += vy[i];

        if (px[i] < 0) { px[i] = 0; vx[i] *= -0.8; }
        else if (px[i] > w) { px[i] = w; vx[i] *= -0.8; }
        if (py[i] < 0) { py[i] = 0; vy[i] *= -0.8; }
        else if (py[i] > h) { py[i] = h; vy[i] *= -0.8; }
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.fillStyle = theme === 'dark' ? '#080D1B' : '#F8FAFC';
        ctx.fillRect(0, 0, w, h);

        const palette = ['#38BDF8', '#A78BFA', '#34D399', '#FB923C', '#F472B6'];
        for (let c = 0; c < palette.length; c++) {
          ctx.fillStyle = palette[c];
          ctx.beginPath();
          for (let i = c; i < count; i += palette.length) {
            ctx.rect(px[i], py[i], 2.4, 2.4);
          }
          ctx.fill();
        }
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [count, forceMode, gravityY, theme]);

  return (
    <div className="relative w-full h-full min-h-[380px]">
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current.x = e.clientX - rect.left;
          pointerRef.current.y = e.clientY - rect.top;
        }}
        onPointerUp={() => {
          pointerRef.current.active = false;
        }}
        className="w-full h-full block cursor-crosshair"
      />
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span className="font-bold">{count} ta zarracha</span>
          <span className="text-slate-500 dark:text-slate-400">· Maydonda bosib turing (soddalashtirilgan maydon)</span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl text-xs">
          {[
            { id: 'attract', label: 'Tortish' },
            { id: 'repel', label: 'Itarish' },
            { id: 'vortex', label: 'Girdob' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setForceMode(m.id as 'attract' | 'repel' | 'vortex')}
              className={`px-2.5 py-1 rounded-lg font-semibold ${
                forceMode === m.id ? 'bg-[#38BDF8] text-[#080D1B]' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {m.label}
            </button>
          ))}
          <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700">
            <span>g:</span>
            <input
              type="range"
              min={-5}
              max={10}
              step={1}
              value={gravityY}
              onChange={(e) => setGravityY(Number(e.target.value))}
              className="w-20"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
