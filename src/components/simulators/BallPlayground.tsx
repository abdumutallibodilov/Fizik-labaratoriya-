import Matter from 'matter-js';
import { Flame, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLabStore } from '../../store/useLabStore';

const COLORS = ['#38BDF8', '#A78BFA', '#34D399', '#FB923C', '#F472B6', '#FACC15'];

export function BallPlayground() {
  const { theme, settings, showToast } = useLabStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const ballsRef = useRef<Array<{ body: Matter.Body; radius: number; color: string }>>([]);
  const spinnersRef = useRef<Matter.Body[]>([]);
  const moversRef = useRef<Array<{ body: Matter.Body; baseX: number }>>([]);

  const [ballSize, setBallSize] = useState(18);
  const [ballMass, setBallMass] = useState(2);
  const [bounce, setBounce] = useState(0.88);
  const [friction, setFriction] = useState(0.04);
  const [gravity, setGravity] = useState(9.81);
  const [cannonAngle, setCannonAngle] = useState(-35);
  const [cannonPower, setCannonPower] = useState(14);
  const [ballCount, setBallCount] = useState(0);

  const maxBalls = settings.maxObjects;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = Matter.Engine.create({ positionIterations: 6, velocityIterations: 4 });
    engineRef.current = engine;

    const buildArena = (w: number, h: number) => {
      Matter.World.clear(engine.world, false);
      ballsRef.current = [];
      spinnersRef.current = [];
      moversRef.current = [];

      const wallOpts: Matter.IChamferableBodyDefinition = { isStatic: true, restitution: 0.95, friction: 0.05 };
      const t = 60;
      const floor = Matter.Bodies.rectangle(w / 2, h + t / 2 - 4, w + t * 2, t, wallOpts);
      const ceil = Matter.Bodies.rectangle(w / 2, -t / 2, w + t * 2, t, wallOpts);
      const left = Matter.Bodies.rectangle(-t / 2, h / 2, t, h + t * 2, wallOpts);
      const right = Matter.Bodies.rectangle(w + t / 2, h / 2, t, h + t * 2, wallOpts);

      // Slopes, moving platform, rotating obstacle
      const slopeL = Matter.Bodies.rectangle(w * 0.24, h * 0.42, 220, 14, { isStatic: true, angle: 0.28, restitution: 0.8 });
      const slopeR = Matter.Bodies.rectangle(w * 0.76, h * 0.54, 220, 14, { isStatic: true, angle: -0.32, restitution: 0.8 });
      const mover = Matter.Bodies.rectangle(w * 0.5, h * 0.72, 160, 16, { isStatic: true, restitution: 0.95 });
      const spinner = Matter.Bodies.rectangle(w * 0.5, h * 0.34, 150, 14, { isStatic: true, restitution: 0.85 });

      moversRef.current = [{ body: mover, baseX: w * 0.5 }];
      spinnersRef.current = [spinner];

      Matter.Composite.add(engine.world, [floor, ceil, left, right, slopeL, slopeR, mover, spinner]);
      setBallCount(0);
    };

    const w = canvas.clientWidth || 760;
    const h = canvas.clientHeight || 520;
    buildArena(w, h);

    // Spawn starter balls
    for (let i = 0; i < 18; i++) {
      spawnBallAt(w * 0.25 + (i % 6) * 45, 70 + Math.floor(i / 6) * 42, 16, 0.88, 0.04);
    }

    let raf = 0;
    let simTime = 0;
    const tick = () => {
      simTime += 1 / 60;
      engine.gravity.y = gravity * 0.05;

      for (const s of spinnersRef.current) {
        Matter.Body.setAngle(s, s.angle + 0.035);
      }
      for (const m of moversRef.current) {
        Matter.Body.setPosition(m.body, {
          x: m.baseX + Math.sin(simTime * 1.8) * 110,
          y: m.body.position.y,
        });
      }

      Matter.Engine.update(engine, 1000 / 60);
      render(canvas);
      raf = requestAnimationFrame(tick);
    };

    const render = (c: HTMLCanvasElement) => {
      const cw = c.clientWidth;
      const ch = c.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.floor(cw * dpr) || c.height !== Math.floor(ch * dpr)) {
        c.width = Math.floor(cw * dpr);
        c.height = Math.floor(ch * dpr);
      }
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = theme === 'dark' ? '#080D1B' : '#F8FAFC';
      ctx.fillRect(0, 0, cw, ch);

      // Obstacles
      const allStatic = Matter.Composite.allBodies(engine.world).filter((b) => b.isStatic);
      ctx.fillStyle = theme === 'dark' ? '#1E293B' : '#CBD5E1';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.2;
      for (const b of allStatic) {
        ctx.beginPath();
        ctx.moveTo(b.vertices[0].x, b.vertices[0].y);
        for (let i = 1; i < b.vertices.length; i++) ctx.lineTo(b.vertices[i].x, b.vertices[i].y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Cannon launcher visual at bottom-left
      const lx = 52;
      const ly = ch - 46;
      const rad = (cannonAngle * Math.PI) / 180;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rad);
      ctx.fillStyle = '#FB923C';
      ctx.fillRect(0, -10, 44, 20);
      ctx.restore();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(lx, ly, 16, 0, Math.PI * 2);
      ctx.fill();

      // Balls
      for (const item of ballsRef.current) {
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(item.body.position.x, item.body.position.y, item.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync gravity & existing ball bounce/friction dynamically
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.gravity.y = gravity * 0.05;
    }
    for (const b of ballsRef.current) {
      b.body.restitution = bounce;
      b.body.friction = friction;
    }
  }, [gravity, bounce, friction]);

  const spawnBallAt = (x: number, y: number, r: number, rest: number, fric: number, vx = 0, vy = 0) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (ballsRef.current.length >= maxBalls) {
      showToast(`Ishlash tezligini saqlash uchun limit: ${maxBalls} ta shar`);
      return;
    }
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    const body = Matter.Bodies.circle(x, y, r, {
      restitution: rest,
      friction: fric,
      frictionAir: 0.001,
      density: (ballMass / 2) * 0.0025,
    });
    if (vx !== 0 || vy !== 0) {
      Matter.Body.setVelocity(body, { x: vx, y: vy });
    }
    Matter.Composite.add(engine.world, body);
    ballsRef.current.push({ body, radius: r, color });
    setBallCount(ballsRef.current.length);
  };

  const shootCannon = (burst = 1) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ch = canvas.clientHeight || 520;
    const rad = (cannonAngle * Math.PI) / 180;
    for (let i = 0; i < burst; i++) {
      const jitter = (Math.random() - 0.5) * 0.08;
      spawnBallAt(
        52 + Math.cos(rad) * 46,
        ch - 46 + Math.sin(rad) * 46,
        ballSize,
        bounce,
        friction,
        Math.cos(rad + jitter) * cannonPower,
        Math.sin(rad + jitter) * cannonPower
      );
    }
  };

  const applyPreset = (type: string) => {
    const canvas = canvasRef.current;
    const cw = canvas?.clientWidth || 760;
    if (type === 'colorful') {
      for (let i = 0; i < 25; i++) {
        spawnBallAt(80 + Math.random() * (cw - 160), 40 + Math.random() * 120, 12 + Math.random() * 12, bounce, friction);
      }
    } else if (type === 'large') {
      setBallSize(32);
      for (let i = 0; i < 8; i++) spawnBallAt(120 + i * 70, 80, 32, 0.85, friction);
    } else if (type === 'small') {
      setBallSize(9);
      for (let i = 0; i < 40; i++) spawnBallAt(90 + Math.random() * (cw - 180), 40 + Math.random() * 90, 9, 0.9, friction);
    } else if (type === 'low-g') {
      setGravity(1.6);
    } else if (type === 'high-g') {
      setGravity(22);
    } else if (type === 'infinite') {
      setBounce(1.0);
      setFriction(0);
    }
  };

  const clearBalls = () => {
    const engine = engineRef.current;
    if (!engine) return;
    for (const item of ballsRef.current) {
      Matter.Composite.remove(engine.world, item.body);
    }
    ballsRef.current = [];
    setBallCount(0);
  };

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden">
      <div className="flex-1 relative min-h-[340px]">
        <canvas
          ref={canvasRef}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            spawnBallAt(e.clientX - rect.left, e.clientY - rect.top, ballSize, bounce, friction);
          }}
          className="w-full h-full block cursor-crosshair"
        />
        <div className="absolute top-3 left-3 px-3.5 py-2 rounded-xl bg-white/90 dark:bg-[#10182B]/90 border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-3">
          <span className="font-mono font-bold tabular-nums text-[#38BDF8]">
            Sharlar: {ballCount} / {maxBalls}
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-600 dark:text-slate-300">
            Shar yaratish uchun maydonga bosing
          </span>
        </div>
      </div>

      <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-4 sm:p-5 overflow-y-auto space-y-4 shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Sharlar maydoni</h2>
          <button
            onClick={clearBalls}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-rose-500 hover:bg-rose-500/10"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Tozalash
          </button>
        </div>

        {/* Presets */}
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'colorful', label: 'Rangli sharlar' },
            { id: 'large', label: 'Katta sharlar' },
            { id: 'small', label: 'Kichik sharlar' },
            { id: 'low-g', label: 'Past gravitatsiya' },
            { id: 'high-g', label: 'Yuqori gravitatsiya' },
            { id: 'infinite', label: 'Cheksiz sakrash' },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => applyPreset(p.id)}
              className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#151F35] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#38BDF8]"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Cannon controls */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#151F35] space-y-2.5">
          <div className="text-xs font-bold text-slate-800 dark:text-white">To‘p otuvchi qurilma</div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Otish burchagi</span>
              <span className="font-mono">{Math.abs(cannonAngle)}°</span>
            </div>
            <input type="range" min={-80} max={-5} value={cannonAngle} onChange={(e) => setCannonAngle(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Otish kuchi</span>
              <span className="font-mono">{cannonPower} m/s</span>
            </div>
            <input type="range" min={4} max={24} value={cannonPower} onChange={(e) => setCannonPower(Number(e.target.value))} className="w-full" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => shootCannon(1)}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#FB923C] text-[#080D1B] text-xs font-bold"
            >
              <Flame className="w-3.5 h-3.5" />
              Otish (1 ta)
            </button>
            <button
              onClick={() => shootCannon(10)}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#38BDF8] text-[#080D1B] text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Seriya (10 ta)
            </button>
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span>Shar o‘lchami (radius)</span>
              <span className="font-mono">{ballSize} px</span>
            </div>
            <input type="range" min={6} max={42} value={ballSize} onChange={(e) => setBallSize(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Shar massasi</span>
              <span className="font-mono">{ballMass} kg</span>
            </div>
            <input type="range" min={0.5} max={15} step={0.5} value={ballMass} onChange={(e) => setBallMass(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Sakrash kuchi (elastiklik)</span>
              <span className="font-mono text-[#34D399]">{bounce.toFixed(2)}</span>
            </div>
            <input type="range" min={0.1} max={1.0} step={0.02} value={bounce} onChange={(e) => setBounce(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Ishqalanish</span>
              <span className="font-mono">{friction.toFixed(2)}</span>
            </div>
            <input type="range" min={0} max={0.5} step={0.02} value={friction} onChange={(e) => setFriction(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>Gravitatsiya</span>
              <span className="font-mono text-[#38BDF8]">{gravity.toFixed(1)} m/s²</span>
            </div>
            <input type="range" min={0} max={25} step={0.5} value={gravity} onChange={(e) => setGravity(Number(e.target.value))} className="w-full" />
          </div>
        </div>

        <button
          onClick={() => {
            setGravity(9.81);
            setBounce(0.88);
            setFriction(0.04);
            clearBalls();
            applyPreset('colorful');
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Maydonni qayta tiklash
        </button>
      </aside>
    </div>
  );
}
