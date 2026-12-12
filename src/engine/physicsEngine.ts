import Matter from 'matter-js';
import { PhysicsMetrics, SelectedObjectInfo, ToolType } from '../types/physics';
import { playCollisionSound } from './soundEffects';

export const PX_PER_METER = 50;

export interface BodyMeta {
  id: string;
  label: string;
  kind: Exclude<ToolType, 'select' | 'explosion'>;
  color: string;
  radius?: number;
  width?: number;
  height?: number;
  magnetStrength?: number;
  windForceX?: number;
  windForceY?: number;
  thrustForce?: number;
  spinSpeed?: number;
  baseX?: number;
  baseY?: number;
  movingRange?: number;
  trail: Array<{ x: number; y: number }>;
  prevVx: number;
  prevVy: number;
  ax: number;
  ay: number;
}

interface SpringLink {
  id: string;
  constraint: Matter.Constraint;
  color: string;
  kind: 'spring' | 'rope' | 'pendulum';
}

interface ImpactParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
}

interface SerializedConstraint {
  bodyAId: string | null;
  bodyBId: string | null;
  pointA: { x: number; y: number };
  pointB: { x: number; y: number };
  length: number;
  stiffness: number;
  damping: number;
  color: string;
  kind: 'spring' | 'rope' | 'pendulum';
}

interface SerializedBody {
  meta: Omit<BodyMeta, 'trail' | 'prevVx' | 'prevVy' | 'ax' | 'ay'>;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angularVelocity: number;
  isStatic: boolean;
  density: number;
  restitution: number;
  friction: number;
  frictionAir: number;
  isSensor?: boolean;
}

interface WorldSnapshot {
  bodies: SerializedBody[];
  constraints: SerializedConstraint[];
}

export interface EngineCallbacks {
  onMetrics: (metrics: PhysicsMetrics) => void;
  onSelectionChange: (ids: string[], info: SelectedObjectInfo | null) => void;
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void;
  onNotice: (msg: string) => void;
}

const ACCENT_PALETTE = ['#38BDF8', '#A78BFA', '#34D399', '#FB923C', '#F472B6'];
let uidCounter = 1;
const nextId = (prefix = 'obj') => `${prefix}_${uidCounter++}`;

export class PhysicsSandboxEngine {
  private engine: Matter.Engine;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private width = 900;
  private height = 600;
  private dpr = 1;

  private bodiesMeta = new Map<number, BodyMeta>();
  private links: SpringLink[] = [];
  private boundaries: Matter.Body[] = [];
  private particles: ImpactParticle[] = [];
  private shockwaves: ShockwaveRing[] = [];

  private selectedBodyIds = new Set<string>();
  private activeTool: ToolType = 'ball';
  private isRunning = true;
  private speedMultiplier = 1;
  private gravityMs2 = 9.81;
  private theme: 'dark' | 'light' = 'dark';

  private showVectors = true;
  private showGrid = true;
  private showTrails = true;
  private airResistance = false;
  private soundEnabled = false;
  private maxObjects = 220;

  private simTime = 0;
  private rafId = 0;
  private lastFrameTime = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private metricsTimer = 0;

  // Interaction state
  private pointerMode: 'none' | 'dragBody' | 'marquee' | 'placeDrag' | 'resize' | 'rotate' = 'none';
  private draggedBody: Matter.Body | null = null;
  private dragOffset = { x: 0, y: 0 };
  private dragLastPos = { x: 0, y: 0 };
  private dragVel = { x: 0, y: 0 };
  private marqueeStart = { x: 0, y: 0 };
  private marqueeEnd = { x: 0, y: 0 };
  private placeStart = { x: 0, y: 0 };
  private placeCurrent = { x: 0, y: 0 };

  // Undo/Redo
  private undoStack: WorldSnapshot[] = [];
  private redoStack: WorldSnapshot[] = [];
  private lastPresetAction: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D konteksti yaratilmadi');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    this.engine = Matter.Engine.create({
      positionIterations: 8,
      velocityIterations: 6,
    });
    this.updateEngineGravity();
    this.setupCollisions();
    this.resize(canvas.clientWidth || 900, canvas.clientHeight || 600);
    this.bindEvents();
    this.pushUndoSnapshot();
    this.startLoop();
  }

  private setupCollisions() {
    Matter.Events.on(this.engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        const { bodyA, bodyB } = pair;
        if (bodyA.isSensor || bodyB.isSensor) continue;
        const relVx = bodyA.velocity.x - bodyB.velocity.x;
        const relVy = bodyA.velocity.y - bodyB.velocity.y;
        const relSpeed = Math.hypot(relVx, relVy);
        if (relSpeed > 1.8) {
          const contact = pair.collision.supports[0] || bodyA.position;
          const intensity = Math.min(relSpeed / 18, 1);
          this.spawnImpactParticles(contact.x, contact.y, Math.round(4 + intensity * 8), '#38BDF8');
          playCollisionSound(intensity, this.soundEnabled);
        }
      }
    });
  }

  private spawnImpactParticles(x: number, y: number, count: number, color: string) {
    if (this.particles.length > 180) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 4.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        color,
        size: 1.5 + Math.random() * 2.5,
      });
    }
  }

  public resize(w: number, h: number) {
    if (w < 10 || h < 10) return;
    this.width = w;
    this.height = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.rebuildBoundaries();
  }

  private rebuildBoundaries() {
    if (this.boundaries.length > 0) {
      Matter.Composite.remove(this.engine.world, this.boundaries);
    }
    const t = 80;
    const opts: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      restitution: 0.6,
      friction: 0.4,
      label: '__wall__',
    };
    const floor = Matter.Bodies.rectangle(this.width / 2, this.height + t / 2 - 4, this.width + t * 2, t, opts);
    const ceiling = Matter.Bodies.rectangle(this.width / 2, -t / 2, this.width + t * 2, t, opts);
    const left = Matter.Bodies.rectangle(-t / 2, this.height / 2, t, this.height + t * 2, opts);
    const right = Matter.Bodies.rectangle(this.width + t / 2, this.height / 2, t, this.height + t * 2, opts);
    this.boundaries = [floor, ceiling, left, right];
    Matter.Composite.add(this.engine.world, this.boundaries);
  }

  public setTheme(theme: 'dark' | 'light') {
    this.theme = theme;
  }

  public setTool(tool: ToolType) {
    this.activeTool = tool;
  }

  public setRunning(running: boolean) {
    this.isRunning = running;
  }

  public setSpeedMultiplier(speed: number) {
    this.speedMultiplier = speed;
  }

  public setGravity(g: number) {
    this.gravityMs2 = g;
    this.updateEngineGravity();
  }

  private updateEngineGravity() {
    // Matter.js default gravity.scale is 0.001 (per ms^2 approx at 60Hz).
    // With step dt = 1000/60 = 16.667ms: dv = g_matter * scale * dt^2.
    // Desired SI dv = g_si * (1/60) * PX_PER_METER px/frame -> in Matter velocity (px/tick):
    // dv_px = g_si * PX_PER_METER / 3600. Since dt^2 * 0.001 = 277.78 * 0.001 = 0.27778,
    // g_y = (g_si * PX_PER_METER / 3600) / 0.27778 = g_si * 0.05
    this.engine.gravity.x = 0;
    this.engine.gravity.y = this.gravityMs2 * 0.05;
    this.engine.gravity.scale = 0.001;
  }

  public updateSettings(opts: {
    showVectors: boolean;
    showGrid: boolean;
    showTrails: boolean;
    airResistance: boolean;
    soundEnabled: boolean;
    maxObjects: number;
  }) {
    this.showVectors = opts.showVectors;
    this.showGrid = opts.showGrid;
    this.showTrails = opts.showTrails;
    this.airResistance = opts.airResistance;
    this.soundEnabled = opts.soundEnabled;
    this.maxObjects = opts.maxObjects;

    // Update air resistance on existing dynamic bodies if changed
    for (const body of this.getUserBodies()) {
      if (!body.isStatic) {
        const meta = this.bodiesMeta.get(body.id);
        if (meta && meta.kind !== 'light') {
          body.frictionAir = opts.airResistance ? 0.024 : 0.0015;
        }
      }
    }
  }

  private getUserBodies(): Matter.Body[] {
    return Matter.Composite.allBodies(this.engine.world).filter((b) => b.label !== '__wall__');
  }

  private getBodyByMetaId(metaId: string): Matter.Body | undefined {
    for (const b of this.getUserBodies()) {
      const m = this.bodiesMeta.get(b.id);
      if (m?.id === metaId) return b;
    }
    return undefined;
  }

  public clearAll(saveHistory = true) {
    if (saveHistory) this.pushUndoSnapshot();
    const userBodies = this.getUserBodies();
    Matter.Composite.remove(this.engine.world, userBodies);
    for (const link of this.links) {
      Matter.Composite.remove(this.engine.world, link.constraint);
    }
    this.bodiesMeta.clear();
    this.links = [];
    this.particles = [];
    this.shockwaves = [];
    this.selectedBodyIds.clear();
    this.simTime = 0;
    this.emitSelection();
    this.emitMetrics();
  }

  public resetSimulation() {
    if (this.lastPresetAction) {
      this.lastPresetAction();
      this.callbacks.onNotice('Tajriba boshlang‘ich holatiga qaytarildi');
    } else if (this.undoStack.length > 0) {
      this.restoreSnapshot(this.undoStack[0]);
      this.simTime = 0;
      this.callbacks.onNotice('Maydon boshlang‘ich holatiga qaytarildi');
    } else {
      this.clearAll(false);
    }
  }

  public deleteSelected() {
    if (this.selectedBodyIds.size === 0) return;
    this.pushUndoSnapshot();
    const toRemove: Matter.Body[] = [];
    for (const b of this.getUserBodies()) {
      const meta = this.bodiesMeta.get(b.id);
      if (meta && this.selectedBodyIds.has(meta.id)) {
        toRemove.push(b);
      }
    }
    for (const b of toRemove) {
      this.links = this.links.filter((l) => {
        if (l.constraint.bodyA === b || l.constraint.bodyB === b) {
          Matter.Composite.remove(this.engine.world, l.constraint);
          return false;
        }
        return true;
      });
      this.bodiesMeta.delete(b.id);
      Matter.Composite.remove(this.engine.world, b);
    }
    this.selectedBodyIds.clear();
    this.emitSelection();
  }

  public duplicateSelected() {
    if (this.selectedBodyIds.size === 0) return;
    const firstId = Array.from(this.selectedBodyIds)[0];
    const body = this.getBodyByMetaId(firstId);
    const meta = body ? this.bodiesMeta.get(body.id) : undefined;
    if (!body || !meta) return;
    this.spawnObject(meta.kind, body.position.x + 36, body.position.y - 24, {
      color: meta.color,
      radius: meta.radius,
      width: meta.width,
      height: meta.height,
      angle: body.angle,
      restitution: body.restitution,
      friction: body.friction,
      isStatic: body.isStatic,
    });
  }

  public updateSelectedProperty(
    patch: Partial<{
      mass: number;
      restitution: number;
      friction: number;
      frictionAir: number;
      vx: number;
      vy: number;
      angleDeg: number;
      scale: number;
      isStatic: boolean;
      color: string;
      magnetStrength: number;
      windForceX: number;
      thrustForce: number;
    }>
  ) {
    if (this.selectedBodyIds.size === 0) return;
    for (const id of this.selectedBodyIds) {
      const body = this.getBodyByMetaId(id);
      const meta = body ? this.bodiesMeta.get(body.id) : undefined;
      if (!body || !meta) continue;

      if (patch.isStatic !== undefined && patch.isStatic !== body.isStatic) {
        Matter.Body.setStatic(body, patch.isStatic);
      }
      if (patch.mass !== undefined && !body.isStatic && patch.mass > 0.05) {
        Matter.Body.setMass(body, patch.mass);
      }
      if (patch.restitution !== undefined) {
        body.restitution = Math.max(0, Math.min(1.1, patch.restitution));
      }
      if (patch.friction !== undefined) {
        body.friction = Math.max(0, Math.min(1, patch.friction));
      }
      if (patch.frictionAir !== undefined) {
        body.frictionAir = Math.max(0, Math.min(0.2, patch.frictionAir));
      }
      if (patch.vx !== undefined || patch.vy !== undefined) {
        const curVxM = (body.velocity.x * 60) / PX_PER_METER;
        const curVyM = -(body.velocity.y * 60) / PX_PER_METER;
        const nx = ((patch.vx ?? curVxM) * PX_PER_METER) / 60;
        const ny = -((patch.vy ?? curVyM) * PX_PER_METER) / 60;
        Matter.Body.setVelocity(body, { x: nx, y: ny });
      }
      if (patch.angleDeg !== undefined) {
        Matter.Body.setAngle(body, (patch.angleDeg * Math.PI) / 180);
      }
      if (patch.scale !== undefined && patch.scale > 0.2 && patch.scale < 4) {
        Matter.Body.scale(body, patch.scale, patch.scale);
        if (meta.radius) meta.radius *= patch.scale;
        if (meta.width) meta.width *= patch.scale;
        if (meta.height) meta.height *= patch.scale;
      }
      if (patch.color !== undefined) {
        meta.color = patch.color;
      }
      if (patch.magnetStrength !== undefined) {
        meta.magnetStrength = patch.magnetStrength;
      }
      if (patch.windForceX !== undefined) {
        meta.windForceX = patch.windForceX;
      }
      if (patch.thrustForce !== undefined) {
        meta.thrustForce = patch.thrustForce;
      }
    }
    this.emitSelection();
  }

  public spawnObject(
    kind: Exclude<ToolType, 'select' | 'explosion'>,
    x: number,
    y: number,
    custom?: {
      color?: string;
      radius?: number;
      width?: number;
      height?: number;
      angle?: number;
      vx?: number;
      vy?: number;
      restitution?: number;
      friction?: number;
      density?: number;
      isStatic?: boolean;
      magnetStrength?: number;
      windForceX?: number;
      windForceY?: number;
      thrustForce?: number;
      spinSpeed?: number;
      movingRange?: number;
      length?: number;
      stiffness?: number;
    },
    skipUndo = false
  ): Matter.Body | null {
    const userCount = this.getUserBodies().length;
    if (userCount >= this.maxObjects) {
      this.callbacks.onNotice(`Maksimal jismlar soni (${this.maxObjects}) ga yetdi!`);
      return null;
    }

    if (!skipUndo) {
      this.pushUndoSnapshot();
    }

    const color = custom?.color || ACCENT_PALETTE[Math.floor(Math.random() * ACCENT_PALETTE.length)];
    const defaultAir = this.airResistance ? 0.024 : 0.0015;
    let body: Matter.Body;
    let meta: BodyMeta;
    const metaId = nextId(kind);

    if (kind === 'ball') {
      const r = custom?.radius ?? 24;
      body = Matter.Bodies.circle(x, y, r, {
        restitution: custom?.restitution ?? 0.78,
        friction: custom?.friction ?? 0.08,
        frictionAir: defaultAir,
        density: custom?.density ?? 0.0025,
        isStatic: custom?.isStatic ?? false,
      });
      meta = { id: metaId, label: 'Dumaloq shar', kind, color, radius: r, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
    } else if (kind === 'heavy') {
      const r = custom?.radius ?? 30;
      body = Matter.Bodies.circle(x, y, r, {
        restitution: custom?.restitution ?? 0.35,
        friction: custom?.friction ?? 0.3,
        frictionAir: defaultAir * 0.5,
        density: custom?.density ?? 0.015,
        isStatic: custom?.isStatic ?? false,
      });
      meta = { id: metaId, label: 'Og‘ir jism', kind, color: custom?.color || '#94A3B8', radius: r, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
    } else if (kind === 'light') {
      const r = custom?.radius ?? 22;
      body = Matter.Bodies.circle(x, y, r, {
        restitution: custom?.restitution ?? 0.85,
        friction: custom?.friction ?? 0.05,
        frictionAir: 0.035,
        density: custom?.density ?? 0.0004,
        isStatic: custom?.isStatic ?? false,
      });
      meta = { id: metaId, label: 'Yengil jism', kind, color: custom?.color || '#34D399', radius: r, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
    } else if (kind === 'square') {
      const s = custom?.width ?? 46;
      body = Matter.Bodies.rectangle(x, y, s, s, {
        restitution: custom?.restitution ?? 0.45,
        friction: custom?.friction ?? 0.35,
        frictionAir: defaultAir,
        density: custom?.density ?? 0.0028,
        isStatic: custom?.isStatic ?? false,
      });
      meta = { id: metaId, label: 'Kvadrat', kind, color, width: s, height: s, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
    } else if (kind === 'rectangle') {
      const w = custom?.width ?? 90;
      const h = custom?.height ?? 34;
      body = Matter.Bodies.rectangle(x, y, w, h, {
        restitution: custom?.restitution ?? 0.35,
        friction: custom?.friction ?? 0.4,
        frictionAir: defaultAir,
        density: custom?.density ?? 0.0025,
        isStatic: custom?.isStatic ?? false,
      });
      meta = { id: metaId, label: 'To‘rtburchak', kind, color, width: w, height: h, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
    } else if (kind === 'triangle') {
      const r = custom?.radius ?? 30;
      body = Matter.Bodies.polygon(x, y, 3, r, {
        restitution: custom?.restitution ?? 0.45,
        friction: custom?.friction ?? 0.35,
        frictionAir: defaultAir,
        density: custom?.density ?? 0.0025,
        isStatic: custom?.isStatic ?? false,
      });
      meta = { id: metaId, label: 'Uchburchak', kind, color, radius: r, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
    } else if (kind === 'wall') {
      const w = custom?.width ?? 24;
      const h = custom?.height ?? 160;
      body = Matter.Bodies.rectangle(x, y, w, h, {
        isStatic: true,
        restitution: custom?.restitution ?? 0.8,
        friction: custom?.friction ?? 0.3,
      });
      meta = { id: metaId, label: 'Devor', kind, color: custom?.color || '#475569', width: w, height: h, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
    } else if (kind === 'platform') {
      const w = custom?.width ?? 180;
      const h = custom?.height ?? 20;
      body = Matter.Bodies.rectangle(x, y, w, h, {
        isStatic: true,
        restitution: custom?.restitution ?? 0.5,
        friction: custom?.friction ?? 0.25,
      });
      meta = {
        id: metaId,
        label: 'Platforma',
        kind,
        color: custom?.color || '#38BDF8',
        width: w,
        height: h,
        baseX: x,
        baseY: y,
        movingRange: custom?.movingRange ?? 0,
        trail: [],
        prevVx: 0,
        prevVy: 0,
        ax: 0,
        ay: 0,
      };
    } else if (kind === 'ramp') {
      const w = custom?.width ?? 240;
      const h = custom?.height ?? 18;
      body = Matter.Bodies.rectangle(x, y, w, h, {
        isStatic: true,
        angle: custom?.angle ?? 0.32,
        restitution: custom?.restitution ?? 0.3,
        friction: custom?.friction ?? 0.15,
      });
      meta = { id: metaId, label: 'Qiya tekislik', kind, color: custom?.color || '#F472B6', width: w, height: h, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
    } else if (kind === 'obstacle') {
      const w = custom?.width ?? 130;
      const h = custom?.height ?? 18;
      body = Matter.Bodies.rectangle(x, y, w, h, {
        isStatic: true,
        restitution: custom?.restitution ?? 0.7,
        friction: 0.2,
      });
      meta = {
        id: metaId,
        label: 'Aylanuvchi to‘siq',
        kind,
        color: custom?.color || '#FB923C',
        width: w,
        height: h,
        spinSpeed: custom?.spinSpeed ?? 0.04,
        trail: [],
        prevVx: 0,
        prevVy: 0,
        ax: 0,
        ay: 0,
      };
    } else if (kind === 'magnet') {
      const r = custom?.radius ?? 24;
      body = Matter.Bodies.circle(x, y, r, {
        isStatic: custom?.isStatic ?? true,
        restitution: 0.5,
        friction: 0.3,
      });
      meta = {
        id: metaId,
        label: 'Magnit (Soddalashtirilgan)',
        kind,
        color: custom?.color || '#F43F5E',
        radius: r,
        magnetStrength: custom?.magnetStrength ?? 1.2,
        trail: [],
        prevVx: 0,
        prevVy: 0,
        ax: 0,
        ay: 0,
      };
    } else if (kind === 'wind') {
      const w = custom?.width ?? 140;
      const h = custom?.height ?? 100;
      body = Matter.Bodies.rectangle(x, y, w, h, {
        isStatic: true,
        isSensor: true,
      });
      meta = {
        id: metaId,
        label: 'Shamol zonasi',
        kind,
        color: '#38BDF8',
        width: w,
        height: h,
        windForceX: custom?.windForceX ?? 0.004,
        windForceY: custom?.windForceY ?? -0.001,
        trail: [],
        prevVx: 0,
        prevVy: 0,
        ax: 0,
        ay: 0,
      };
    } else if (kind === 'thruster') {
      const w = custom?.width ?? 36;
      const h = custom?.height ?? 56;
      body = Matter.Bodies.rectangle(x, y, w, h, {
        restitution: 0.3,
        friction: 0.3,
        frictionAir: 0.005,
        density: 0.002,
      });
      meta = {
        id: metaId,
        label: 'Harakatlantiruvchi kuch',
        kind,
        color: custom?.color || '#38BDF8',
        width: w,
        height: h,
        thrustForce: custom?.thrustForce ?? 0.0065,
        trail: [],
        prevVx: 0,
        prevVy: 0,
        ax: 0,
        ay: 0,
      };
    } else if (kind === 'spring') {
      const len = custom?.length ?? 110;
      const r = custom?.radius ?? 22;
      body = Matter.Bodies.circle(x, y + len, r, {
        restitution: 0.5,
        friction: 0.1,
        frictionAir: 0.003,
        density: 0.003,
      });
      meta = { id: metaId, label: 'Prujinali yuk', kind, color: custom?.color || '#FB923C', radius: r, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
      const constraint = Matter.Constraint.create({
        pointA: { x, y },
        bodyB: body,
        length: len,
        stiffness: custom?.stiffness ?? 0.04,
        damping: 0.015,
      });
      this.links.push({ id: nextId('spr'), constraint, color: '#FB923C', kind: 'spring' });
      Matter.Composite.add(this.engine.world, constraint);
    } else if (kind === 'rope' || kind === 'pendulum') {
      const len = custom?.length ?? 140;
      const r = custom?.radius ?? 22;
      const startX = kind === 'pendulum' ? x + Math.sin(0.55) * len : x;
      const startY = kind === 'pendulum' ? y + Math.cos(0.55) * len : y + len;
      body = Matter.Bodies.circle(startX, startY, r, {
        restitution: 0.7,
        friction: 0.05,
        frictionAir: 0.0008,
        density: 0.004,
      });
      meta = {
        id: metaId,
        label: kind === 'pendulum' ? 'Mayatnik' : 'Arqonli jism',
        kind,
        color: custom?.color || '#34D399',
        radius: r,
        trail: [],
        prevVx: 0,
        prevVy: 0,
        ax: 0,
        ay: 0,
      };
      const constraint = Matter.Constraint.create({
        pointA: { x, y },
        bodyB: body,
        length: len,
        stiffness: 0.98,
        damping: 0.001,
      });
      this.links.push({ id: nextId('rope'), constraint, color: '#A78BFA', kind });
      Matter.Composite.add(this.engine.world, constraint);
    } else {
      body = Matter.Bodies.circle(x, y, 22, { restitution: 0.7 });
      meta = { id: metaId, label: 'Jism', kind: 'ball', color, radius: 22, trail: [], prevVx: 0, prevVy: 0, ax: 0, ay: 0 };
    }

    if (custom?.angle !== undefined) {
      Matter.Body.setAngle(body, custom.angle);
    }
    if (custom?.vx !== undefined || custom?.vy !== undefined) {
      Matter.Body.setVelocity(body, {
        x: ((custom.vx ?? 0) * PX_PER_METER) / 60,
        y: -((custom.vy ?? 0) * PX_PER_METER) / 60,
      });
    }

    this.bodiesMeta.set(body.id, meta);
    Matter.Composite.add(this.engine.world, body);
    this.selectedBodyIds.clear();
    this.selectedBodyIds.add(meta.id);
    this.emitSelection();
    return body;
  }

  public triggerExplosion(x: number, y: number, power = 0.14, radius = 260) {
    this.shockwaves.push({
      x,
      y,
      radius: 10,
      maxRadius: radius,
      life: 1,
      color: '#FB923C',
    });
    this.spawnImpactParticles(x, y, 22, '#FB923C');
    playCollisionSound(0.9, this.soundEnabled);

    for (const body of this.getUserBodies()) {
      if (body.isStatic) continue;
      const dx = body.position.x - x;
      const dy = body.position.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < radius) {
        const falloff = 1 - dist / radius;
        const mag = power * falloff * body.mass * 0.25;
        Matter.Body.applyForce(body, body.position, {
          x: (dx / dist) * mag,
          y: (dy / dist) * mag - 0.004 * body.mass,
        });
      }
    }
  }

  public loadPresetScene(presetId: string) {
    this.lastPresetAction = () => this.applyPresetInternal(presetId);
    this.applyPresetInternal(presetId);
  }

  private applyPresetInternal(presetId: string) {
    this.clearAll(false);
    const w = this.width;
    const h = this.height;
    const cx = w / 2;

    if (presetId === 'inclined-plane') {
      this.setGravity(9.81);
      this.spawnObject('ramp', cx - 60, h * 0.56, { width: 360, height: 20, angle: 0.34, friction: 0.04, color: '#F472B6' }, true);
      this.spawnObject('square', cx - 190, h * 0.56 - 95, { width: 44, friction: 0.03, restitution: 0.2, color: '#38BDF8' }, true);
      this.spawnObject('ball', cx - 135, h * 0.56 - 85, { radius: 22, friction: 0.08, restitution: 0.4, color: '#34D399' }, true);
      this.spawnObject('wall', w - 60, h - 90, { width: 24, height: 180 }, true);
    } else if (presetId === 'domino-chain') {
      this.setGravity(9.81);
      const count = Math.min(11, Math.floor((w - 220) / 48));
      const startX = cx - ((count - 1) * 46) / 2;
      for (let i = 0; i < count; i++) {
        this.spawnObject(
          'rectangle',
          startX + i * 46,
          h - 65,
          {
            width: 16,
            height: 110,
            friction: 0.45,
            restitution: 0.15,
            color: ACCENT_PALETTE[i % ACCENT_PALETTE.length],
          },
          true
        );
      }
      // Trigger ball
      this.spawnObject('ball', startX - 95, h - 130, { radius: 20, vx: 3.4, vy: 0, color: '#FB923C' }, true);
    } else if (presetId === 'ball-pyramid') {
      this.setGravity(9.81);
      const rows = 4;
      const r = 20;
      const baseY = h - 30;
      for (let row = 0; row < rows; row++) {
        const itemsInRow = rows - row;
        for (let col = 0; col < itemsInRow; col++) {
          const bx = cx + 90 + (col - (itemsInRow - 1) / 2) * (r * 2.15);
          const by = baseY - row * (r * 1.85);
          this.spawnObject(
            'ball',
            bx,
            by,
            { radius: r, restitution: 0.82, friction: 0.05, color: ACCENT_PALETTE[(row + col) % ACCENT_PALETTE.length] },
            true
          );
        }
      }
      this.spawnObject('heavy', cx - 220, h - 120, { radius: 30, vx: 9.5, vy: 0.5, restitution: 0.85, color: '#38BDF8' }, true);
    } else if (presetId === 'elastic-collision') {
      this.setGravity(9.81);
      const yAnchor = 90;
      const len = Math.min(230, h * 0.45);
      const r = 22;
      for (let i = 0; i < 5; i++) {
        const ax = cx + (i - 2) * (r * 2 + 1);
        const body = Matter.Bodies.circle(
          i === 0 ? ax - len * 0.72 : ax,
          i === 0 ? yAnchor + len * 0.68 : yAnchor + len,
          r,
          {
            restitution: 1.0,
            friction: 0,
            frictionAir: 0,
            inertia: Infinity,
            density: 0.005,
          }
        );
        const meta: BodyMeta = {
          id: nextId('cradle'),
          label: `Shar ${i + 1}`,
          kind: 'pendulum',
          color: ACCENT_PALETTE[i % ACCENT_PALETTE.length],
          radius: r,
          trail: [],
          prevVx: 0,
          prevVy: 0,
          ax: 0,
          ay: 0,
        };
        this.bodiesMeta.set(body.id, meta);
        const constraint = Matter.Constraint.create({
          pointA: { x: ax, y: yAnchor },
          bodyB: body,
          length: len,
          stiffness: 1,
          damping: 0,
        });
        this.links.push({ id: nextId('cr'), constraint, color: '#94A3B8', kind: 'pendulum' });
        Matter.Composite.add(this.engine.world, [body, constraint]);
      }
    } else if (presetId === 'rocket-motion') {
      this.setGravity(9.81);
      this.spawnObject('thruster', cx, h - 50, { thrustForce: 0.0085, color: '#38BDF8' }, true);
      this.spawnObject('platform', cx - 160, h * 0.45, { width: 140, height: 18 }, true);
      this.spawnObject('platform', cx + 160, h * 0.35, { width: 140, height: 18 }, true);
    } else if (presetId === 'energy-exchange') {
      this.setGravity(9.81);
      this.spawnObject('ramp', cx - 150, h * 0.52, { width: 280, height: 18, angle: 0.48, friction: 0.002, color: '#38BDF8' }, true);
      this.spawnObject('ramp', cx + 150, h * 0.52, { width: 280, height: 18, angle: -0.48, friction: 0.002, color: '#34D399' }, true);
      this.spawnObject('platform', cx, h * 0.72, { width: 120, height: 18, friction: 0.002, color: '#A78BFA' }, true);
      this.spawnObject('ball', cx - 245, h * 0.52 - 90, { radius: 22, friction: 0.001, restitution: 0.75, color: '#FB923C' }, true);
    } else if (presetId === 'zerog') {
      this.setGravity(0);
      for (let i = 0; i < 8; i++) {
        this.spawnObject(
          i % 2 === 0 ? 'ball' : 'square',
          140 + (i * 85) % (w - 280),
          120 + ((i * 73) % (h - 240)),
          {
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            restitution: 0.96,
            friction: 0,
            color: ACCENT_PALETTE[i % ACCENT_PALETTE.length],
          },
          true
        );
      }
    } else if (presetId === 'magnet') {
      this.setGravity(0);
      this.spawnObject('magnet', cx - 140, h / 2, { magnetStrength: 1.8, isStatic: true, color: '#F43F5E' }, true);
      this.spawnObject('magnet', cx + 140, h / 2, { magnetStrength: -1.8, isStatic: true, color: '#38BDF8' }, true);
      for (let i = 0; i < 6; i++) {
        this.spawnObject(
          'heavy',
          cx + (Math.random() - 0.5) * 260,
          h / 2 + (Math.random() - 0.5) * 200,
          { radius: 14, color: '#A78BFA', restitution: 0.8 },
          true
        );
      }
    } else {
      // Default sandbox demo
      this.setGravity(9.81);
      this.spawnObject('platform', cx, h * 0.65, { width: 240, height: 18, color: '#38BDF8' }, true);
      this.spawnObject('ball', cx - 50, 120, { radius: 26, color: '#FB923C' }, true);
      this.spawnObject('square', cx + 50, 150, { width: 46, color: '#A78BFA' }, true);
    }

    this.undoStack = [this.captureSnapshot()];
    this.redoStack = [];
    this.callbacks.onHistoryChange(false, false);
    this.emitMetrics();
  }

  private captureSnapshot(): WorldSnapshot {
    const bodies: SerializedBody[] = [];
    for (const b of this.getUserBodies()) {
      const meta = this.bodiesMeta.get(b.id);
      if (!meta) continue;
      bodies.push({
        meta: {
          id: meta.id,
          label: meta.label,
          kind: meta.kind,
          color: meta.color,
          radius: meta.radius,
          width: meta.width,
          height: meta.height,
          magnetStrength: meta.magnetStrength,
          windForceX: meta.windForceX,
          windForceY: meta.windForceY,
          thrustForce: meta.thrustForce,
          spinSpeed: meta.spinSpeed,
          baseX: meta.baseX,
          baseY: meta.baseY,
          movingRange: meta.movingRange,
        },
        x: b.position.x,
        y: b.position.y,
        vx: b.velocity.x,
        vy: b.velocity.y,
        angle: b.angle,
        angularVelocity: b.angularVelocity,
        isStatic: b.isStatic,
        density: b.density,
        restitution: b.restitution,
        friction: b.friction,
        frictionAir: b.frictionAir,
        isSensor: b.isSensor,
      });
    }

    const constraints: SerializedConstraint[] = this.links.map((l) => ({
      bodyAId: l.constraint.bodyA ? this.bodiesMeta.get(l.constraint.bodyA.id)?.id || null : null,
      bodyBId: l.constraint.bodyB ? this.bodiesMeta.get(l.constraint.bodyB.id)?.id || null : null,
      pointA: { ...l.constraint.pointA },
      pointB: { ...l.constraint.pointB },
      length: l.constraint.length,
      stiffness: l.constraint.stiffness,
      damping: l.constraint.damping,
      color: l.color,
      kind: l.kind,
    }));

    return { bodies, constraints };
  }

  private restoreSnapshot(snap: WorldSnapshot) {
    this.clearAll(false);
    const idMap = new Map<string, Matter.Body>();

    for (const item of snap.bodies) {
      const m = item.meta;
      let body: Matter.Body;
      if (m.radius && (m.kind === 'ball' || m.kind === 'heavy' || m.kind === 'light' || m.kind === 'magnet' || m.kind === 'spring' || m.kind === 'rope' || m.kind === 'pendulum')) {
        body = Matter.Bodies.circle(item.x, item.y, m.radius, {
          isStatic: item.isStatic,
          restitution: item.restitution,
          friction: item.friction,
          frictionAir: item.frictionAir,
          density: item.density,
          isSensor: item.isSensor,
        });
      } else if (m.kind === 'triangle' && m.radius) {
        body = Matter.Bodies.polygon(item.x, item.y, 3, m.radius, {
          isStatic: item.isStatic,
          restitution: item.restitution,
          friction: item.friction,
          frictionAir: item.frictionAir,
          density: item.density,
        });
      } else {
        body = Matter.Bodies.rectangle(item.x, item.y, m.width || 50, m.height || 50, {
          isStatic: item.isStatic,
          restitution: item.restitution,
          friction: item.friction,
          frictionAir: item.frictionAir,
          density: item.density,
          isSensor: item.isSensor,
        });
      }

      Matter.Body.setAngle(body, item.angle);
      Matter.Body.setVelocity(body, { x: item.vx, y: item.vy });
      Matter.Body.setAngularVelocity(body, item.angularVelocity);

      this.bodiesMeta.set(body.id, {
        ...m,
        trail: [],
        prevVx: item.vx,
        prevVy: item.vy,
        ax: 0,
        ay: 0,
      });
      idMap.set(m.id, body);
      Matter.Composite.add(this.engine.world, body);
    }

    for (const c of snap.constraints) {
      const bodyA = c.bodyAId ? idMap.get(c.bodyAId) : undefined;
      const bodyB = c.bodyBId ? idMap.get(c.bodyBId) : undefined;
      const constraint = Matter.Constraint.create({
        bodyA,
        bodyB,
        pointA: c.pointA,
        pointB: c.pointB,
        length: c.length,
        stiffness: c.stiffness,
        damping: c.damping,
      });
      this.links.push({ id: nextId('lnk'), constraint, color: c.color, kind: c.kind });
      Matter.Composite.add(this.engine.world, constraint);
    }
    this.emitSelection();
    this.emitMetrics();
  }

  private pushUndoSnapshot() {
    this.undoStack.push(this.captureSnapshot());
    if (this.undoStack.length > 25) this.undoStack.shift();
    this.redoStack = [];
    this.callbacks.onHistoryChange(this.undoStack.length > 1, false);
  }

  public undo() {
    if (this.undoStack.length <= 1) return;
    const current = this.captureSnapshot();
    this.redoStack.push(current);
    const prev = this.undoStack.pop()!;
    this.restoreSnapshot(prev);
    this.callbacks.onHistoryChange(this.undoStack.length > 1, this.redoStack.length > 0);
  }

  public redo() {
    if (this.redoStack.length === 0) return;
    this.undoStack.push(this.captureSnapshot());
    const next = this.redoStack.pop()!;
    this.restoreSnapshot(next);
    this.callbacks.onHistoryChange(this.undoStack.length > 1, this.redoStack.length > 0);
  }

  private getPointerPos(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private handlePointerDown = (e: PointerEvent) => {
    const pos = this.getPointerPos(e);
    this.canvas.setPointerCapture(e.pointerId);

    // Check resize / rotate handles on single selected body
    if (this.selectedBodyIds.size === 1) {
      const selId = Array.from(this.selectedBodyIds)[0];
      const selBody = this.getBodyByMetaId(selId);
      if (selBody) {
        const handlePos = this.getHandlePositions(selBody);
        if (Math.hypot(pos.x - handlePos.resize.x, pos.y - handlePos.resize.y) < 13) {
          this.pushUndoSnapshot();
          this.pointerMode = 'resize';
          this.draggedBody = selBody;
          return;
        }
        if (Math.hypot(pos.x - handlePos.rotate.x, pos.y - handlePos.rotate.y) < 13) {
          this.pushUndoSnapshot();
          this.pointerMode = 'rotate';
          this.draggedBody = selBody;
          return;
        }
      }
    }

    if (this.activeTool === 'explosion') {
      this.triggerExplosion(pos.x, pos.y);
      return;
    }

    const hitBodies = Matter.Query.point(this.getUserBodies(), pos);
    const hitBody = hitBodies[0];

    if (this.activeTool === 'select' || hitBody) {
      if (hitBody) {
        const meta = this.bodiesMeta.get(hitBody.id);
        if (meta) {
          if (e.shiftKey) {
            if (this.selectedBodyIds.has(meta.id)) {
              this.selectedBodyIds.delete(meta.id);
            } else {
              this.selectedBodyIds.add(meta.id);
            }
          } else if (!this.selectedBodyIds.has(meta.id)) {
            this.selectedBodyIds.clear();
            this.selectedBodyIds.add(meta.id);
          }
          this.pushUndoSnapshot();
          this.pointerMode = 'dragBody';
          this.draggedBody = hitBody;
          this.dragOffset = { x: hitBody.position.x - pos.x, y: hitBody.position.y - pos.y };
          this.dragLastPos = { x: pos.x, y: pos.y };
          this.dragVel = { x: 0, y: 0 };
          this.emitSelection();
        }
      } else {
        if (!e.shiftKey) {
          this.selectedBodyIds.clear();
          this.emitSelection();
        }
        this.pointerMode = 'marquee';
        this.marqueeStart = pos;
        this.marqueeEnd = pos;
      }
      return;
    }

    // Place new object at clicked/dragged position
    this.pointerMode = 'placeDrag';
    this.placeStart = pos;
    this.placeCurrent = pos;
  };

  private handlePointerMove = (e: PointerEvent) => {
    const pos = this.getPointerPos(e);

    if (this.pointerMode === 'dragBody' && this.draggedBody) {
      const targetX = pos.x + this.dragOffset.x;
      const targetY = pos.y + this.dragOffset.y;
      this.dragVel = {
        x: (pos.x - this.dragLastPos.x) * 0.45,
        y: (pos.y - this.dragLastPos.y) * 0.45,
      };
      this.dragLastPos = pos;
      Matter.Body.setPosition(this.draggedBody, { x: targetX, y: targetY });
      if (!this.draggedBody.isStatic) {
        Matter.Body.setVelocity(this.draggedBody, { x: 0, y: 0 });
      }
      const meta = this.bodiesMeta.get(this.draggedBody.id);
      if (meta && meta.kind === 'platform') {
        meta.baseX = targetX;
        meta.baseY = targetY;
      }
      this.emitSelection();
    } else if (this.pointerMode === 'resize' && this.draggedBody) {
      const dx = pos.x - this.draggedBody.position.x;
      const dy = pos.y - this.draggedBody.position.y;
      const dist = Math.max(16, Math.hypot(dx, dy));
      const meta = this.bodiesMeta.get(this.draggedBody.id);
      if (meta) {
        const currentR = meta.radius || Math.max(meta.width || 40, meta.height || 40) / 2;
        const factor = Math.max(0.88, Math.min(1.12, dist / currentR));
        if (Math.abs(factor - 1) > 0.015) {
          Matter.Body.scale(this.draggedBody, factor, factor);
          if (meta.radius) meta.radius *= factor;
          if (meta.width) meta.width *= factor;
          if (meta.height) meta.height *= factor;
          this.emitSelection();
        }
      }
    } else if (this.pointerMode === 'rotate' && this.draggedBody) {
      const ang = Math.atan2(pos.y - this.draggedBody.position.y, pos.x - this.draggedBody.position.x);
      Matter.Body.setAngle(this.draggedBody, ang + Math.PI / 2);
      this.emitSelection();
    } else if (this.pointerMode === 'marquee') {
      this.marqueeEnd = pos;
    } else if (this.pointerMode === 'placeDrag') {
      this.placeCurrent = pos;
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (this.pointerMode === 'dragBody' && this.draggedBody && !this.draggedBody.isStatic && this.isRunning) {
      Matter.Body.setVelocity(this.draggedBody, {
        x: Math.max(-18, Math.min(18, this.dragVel.x)),
        y: Math.max(-18, Math.min(18, this.dragVel.y)),
      });
    } else if (this.pointerMode === 'marquee') {
      const minX = Math.min(this.marqueeStart.x, this.marqueeEnd.x);
      const maxX = Math.max(this.marqueeStart.x, this.marqueeEnd.x);
      const minY = Math.min(this.marqueeStart.y, this.marqueeEnd.y);
      const maxY = Math.max(this.marqueeStart.y, this.marqueeEnd.y);
      if (maxX - minX > 6 || maxY - minY > 6) {
        for (const b of this.getUserBodies()) {
          if (b.position.x >= minX && b.position.x <= maxX && b.position.y >= minY && b.position.y <= maxY) {
            const m = this.bodiesMeta.get(b.id);
            if (m) this.selectedBodyIds.add(m.id);
          }
        }
        this.emitSelection();
      }
    } else if (this.pointerMode === 'placeDrag' && this.activeTool !== 'select' && this.activeTool !== 'explosion') {
      const dx = this.placeCurrent.x - this.placeStart.x;
      const dy = this.placeCurrent.y - this.placeStart.y;
      const dragDist = Math.hypot(dx, dy);

      if (dragDist > 20 && (this.activeTool === 'ball' || this.activeTool === 'heavy' || this.activeTool === 'light')) {
        // Launch with velocity opposite to drag (slingshot) or along drag
        this.spawnObject(this.activeTool, this.placeStart.x, this.placeStart.y, {
          vx: (dx / PX_PER_METER) * 3.5,
          vy: -(dy / PX_PER_METER) * 3.5,
        });
      } else {
        this.spawnObject(this.activeTool, this.placeStart.x, this.placeStart.y);
      }
    }

    this.pointerMode = 'none';
    this.draggedBody = null;
  };

  private bindEvents() {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  public destroy() {
    cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    Matter.World.clear(this.engine.world, false);
    Matter.Engine.clear(this.engine);
  }

  private getHandlePositions(body: Matter.Body) {
    const meta = this.bodiesMeta.get(body.id);
    const extent = (meta?.radius || Math.max(meta?.width || 40, meta?.height || 40) / 2) + 14;
    return {
      resize: { x: body.position.x + extent, y: body.position.y },
      rotate: { x: body.position.x, y: body.position.y - extent },
    };
  }

  private applySpecialForces(dtSec: number) {
    const bodies = this.getUserBodies();
    const magnets = bodies.filter((b) => this.bodiesMeta.get(b.id)?.kind === 'magnet');
    const windZones = bodies.filter((b) => this.bodiesMeta.get(b.id)?.kind === 'wind');

    for (const body of bodies) {
      const meta = this.bodiesMeta.get(body.id);
      if (!meta) continue;

      // Rotating obstacle
      if (meta.kind === 'obstacle' && meta.spinSpeed) {
        Matter.Body.setAngle(body, body.angle + meta.spinSpeed * this.speedMultiplier);
      }

      // Moving platform
      if (meta.kind === 'platform' && meta.movingRange && meta.movingRange > 0 && meta.baseX !== undefined) {
        const nextX = meta.baseX + Math.sin(this.simTime * 1.6) * meta.movingRange;
        Matter.Body.setPosition(body, { x: nextX, y: body.position.y });
      }

      if (body.isStatic) continue;

      // Thruster force along body local UP vector
      if (meta.kind === 'thruster' && meta.thrustForce) {
        const fx = Math.sin(body.angle) * meta.thrustForce * body.mass;
        const fy = -Math.cos(body.angle) * meta.thrustForce * body.mass;
        Matter.Body.applyForce(body, body.position, { x: fx, y: fy });
        if (Math.random() < 0.65) {
          const tailX = body.position.x - Math.sin(body.angle) * 28;
          const tailY = body.position.y + Math.cos(body.angle) * 28;
          this.particles.push({
            x: tailX + (Math.random() - 0.5) * 8,
            y: tailY + (Math.random() - 0.5) * 8,
            vx: -Math.sin(body.angle) * 2.5 + (Math.random() - 0.5),
            vy: Math.cos(body.angle) * 2.5 + (Math.random() - 0.5),
            life: 0,
            maxLife: 0.25,
            color: '#FB923C',
            size: 3.5,
          });
        }
      }

      // Simplified magnetic attraction/repulsion
      if (magnets.length > 0 && meta.kind !== 'magnet') {
        for (const mag of magnets) {
          const magMeta = this.bodiesMeta.get(mag.id);
          if (!magMeta) continue;
          const dx = mag.position.x - body.position.x;
          const dy = mag.position.y - body.position.y;
          const distSq = Math.max(900, dx * dx + dy * dy);
          const dist = Math.sqrt(distSq);
          if (dist < 320) {
            const strength = (magMeta.magnetStrength ?? 1.2) * 0.45;
            const forceMag = (strength * body.mass) / (distSq * 0.012);
            Matter.Body.applyForce(body, body.position, {
              x: (dx / dist) * forceMag,
              y: (dy / dist) * forceMag,
            });
          }
        }
      }

      // Wind zones
      for (const wz of windZones) {
        const wMeta = this.bodiesMeta.get(wz.id);
        if (!wMeta) continue;
        if (Matter.Bounds.overlaps(body.bounds, wz.bounds)) {
          Matter.Body.applyForce(body, body.position, {
            x: (wMeta.windForceX ?? 0.004) * body.mass,
            y: (wMeta.windForceY ?? 0) * body.mass,
          });
        }
      }

      // Track acceleration & trails
      const curVxMs = (body.velocity.x * 60) / PX_PER_METER;
      const curVyMs = -(body.velocity.y * 60) / PX_PER_METER;
      if (dtSec > 0.0001) {
        meta.ax = (curVxMs - meta.prevVx) / dtSec;
        meta.ay = (curVyMs - meta.prevVy) / dtSec;
      }
      meta.prevVx = curVxMs;
      meta.prevVy = curVyMs;

      if (this.showTrails && Math.hypot(curVxMs, curVyMs) > 0.2) {
        meta.trail.push({ x: body.position.x, y: body.position.y });
        if (meta.trail.length > 26) meta.trail.shift();
      } else if (!this.showTrails && meta.trail.length > 0) {
        meta.trail = [];
      }
    }
  }

  private stepPhysics(realDt: number) {
    if (!this.isRunning) return;
    const clampedDt = Math.min(realDt, 0.05);
    const totalSimDt = clampedDt * this.speedMultiplier;
    const subSteps = this.speedMultiplier >= 2 ? 4 : 2;
    const subDtMs = (totalSimDt * 1000) / subSteps;

    for (let i = 0; i < subSteps; i++) {
      this.applySpecialForces(subDtMs / 1000);
      Matter.Engine.update(this.engine, subDtMs);
    }
    this.simTime += totalSimDt;
  }

  private emitSelection() {
    const ids = Array.from(this.selectedBodyIds);
    if (ids.length === 0) {
      this.callbacks.onSelectionChange([], null);
      return;
    }
    const body = this.getBodyByMetaId(ids[0]);
    const meta = body ? this.bodiesMeta.get(body.id) : undefined;
    if (!body || !meta) {
      this.callbacks.onSelectionChange(ids, null);
      return;
    }
    const vx = (body.velocity.x * 60) / PX_PER_METER;
    const vy = -(body.velocity.y * 60) / PX_PER_METER;
    this.callbacks.onSelectionChange(ids, {
      id: meta.id,
      label: meta.label,
      kind: meta.kind,
      x: body.position.x / PX_PER_METER,
      y: Math.max(0, (this.height - body.position.y) / PX_PER_METER),
      vx,
      vy,
      speed: Math.hypot(vx, vy),
      mass: body.isStatic ? 0 : body.mass,
      restitution: body.restitution,
      friction: body.friction,
      frictionAir: body.frictionAir,
      angleDeg: ((body.angle * 180) / Math.PI) % 360,
      radiusM: (meta.radius || 0) / PX_PER_METER,
      widthM: (meta.width || 0) / PX_PER_METER,
      heightM: (meta.height || 0) / PX_PER_METER,
      isStatic: body.isStatic,
      color: meta.color,
      magnetStrength: meta.magnetStrength ?? 1.2,
      windForceX: meta.windForceX ?? 0.004,
      thrustForce: meta.thrustForce ?? 0.0065,
    });
  }

  private emitMetrics() {
    const bodies = this.getUserBodies();
    let ke = 0;
    let pe = 0;
    let px = 0;
    let py = 0;

    for (const b of bodies) {
      if (b.isStatic || b.isSensor) continue;
      const vx = (b.velocity.x * 60) / PX_PER_METER;
      const vy = -(b.velocity.y * 60) / PX_PER_METER;
      const v2 = vx * vx + vy * vy;
      const hMeters = Math.max(0, (this.height - b.position.y) / PX_PER_METER);
      ke += 0.5 * b.mass * v2;
      pe += b.mass * this.gravityMs2 * hMeters;
      px += b.mass * vx;
      py += b.mass * vy;
    }

    this.callbacks.onMetrics({
      fps: Math.round(this.currentFps),
      objectCount: bodies.length,
      simTime: this.simTime,
      kineticEnergy: ke,
      potentialEnergy: pe,
      totalMomentum: Math.hypot(px, py),
      gravity: this.gravityMs2,
    });
  }

  private render(dt: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Background
    ctx.fillStyle = this.theme === 'dark' ? '#080D1B' : '#F8FAFC';
    ctx.fillRect(0, 0, this.width, this.height);

    // Laboratory 1m grid
    if (this.showGrid) {
      ctx.strokeStyle = this.theme === 'dark' ? 'rgba(56, 189, 248, 0.065)' : 'rgba(15, 23, 42, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= this.width; x += PX_PER_METER) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
      }
      for (let y = this.height; y >= 0; y -= PX_PER_METER) {
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
      }
      ctx.stroke();
    }

    // Draw links (springs, ropes, pendulums)
    for (const link of this.links) {
      const pA = link.constraint.bodyA
        ? Matter.Vector.add(link.constraint.bodyA.position, link.constraint.pointA)
        : link.constraint.pointA;
      const pB = link.constraint.bodyB
        ? Matter.Vector.add(link.constraint.bodyB.position, link.constraint.pointB)
        : link.constraint.pointB;

      // Anchor dot
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(pA.x, pA.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      if (link.kind === 'spring') {
        this.drawSpringCoil(ctx, pA.x, pA.y, pB.x, pB.y, link.color);
      } else {
        ctx.strokeStyle = link.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();
      }
    }

    // Draw trails
    if (this.showTrails) {
      for (const body of this.getUserBodies()) {
        const meta = this.bodiesMeta.get(body.id);
        if (!meta || meta.trail.length < 2) continue;
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.moveTo(meta.trail[0].x, meta.trail[0].y);
        for (let i = 1; i < meta.trail.length; i++) {
          ctx.lineTo(meta.trail[i].x, meta.trail[i].y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // Draw bodies
    for (const body of this.getUserBodies()) {
      const meta = this.bodiesMeta.get(body.id);
      if (!meta) continue;
      const isSelected = this.selectedBodyIds.has(meta.id);

      // Magnet field rings
      if (meta.kind === 'magnet') {
        ctx.save();
        ctx.strokeStyle = (meta.magnetStrength ?? 1) >= 0 ? 'rgba(244, 63, 94, 0.2)' : 'rgba(56, 189, 248, 0.2)';
        ctx.setLineDash([4, 4]);
        for (const r of [60, 110, 160]) {
          ctx.beginPath();
          ctx.arc(body.position.x, body.position.y, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Wind zone
      if (meta.kind === 'wind') {
        ctx.save();
        ctx.translate(body.position.x, body.position.y);
        ctx.rotate(body.angle);
        const w = meta.width || 140;
        const h = meta.height || 100;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.setLineDash([6, 4]);
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeRect(-w / 2, -h / 2, w, h);
        ctx.setLineDash([]);
        // Wind arrows
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.5;
        for (let row = -1; row <= 1; row++) {
          const yy = row * 22;
          ctx.beginPath();
          ctx.moveTo(-w * 0.25, yy);
          ctx.lineTo(w * 0.25, yy);
          ctx.lineTo(w * 0.18, yy - 5);
          ctx.moveTo(w * 0.25, yy);
          ctx.lineTo(w * 0.18, yy + 5);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      ctx.save();
      if (isSelected) {
        ctx.shadowColor = meta.color;
        ctx.shadowBlur = 16;
      }

      ctx.fillStyle = meta.color;
      ctx.strokeStyle = isSelected ? '#FFFFFF' : this.theme === 'dark' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.22)';
      ctx.lineWidth = isSelected ? 2.4 : 1.2;

      if (meta.radius && (meta.kind === 'ball' || meta.kind === 'heavy' || meta.kind === 'light' || meta.kind === 'magnet' || meta.kind === 'spring' || meta.kind === 'rope' || meta.kind === 'pendulum')) {
        ctx.beginPath();
        ctx.arc(body.position.x, body.position.y, meta.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Orientation radius line so rotation is visible
        ctx.beginPath();
        ctx.moveTo(body.position.x, body.position.y);
        ctx.lineTo(
          body.position.x + Math.cos(body.angle) * meta.radius * 0.82,
          body.position.y + Math.sin(body.angle) * meta.radius * 0.82
        );
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (meta.kind === 'magnet') {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 12px Manrope, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText((meta.magnetStrength ?? 1) >= 0 ? 'N' : 'S', body.position.x, body.position.y);
        }
      } else {
        ctx.beginPath();
        const verts = body.vertices;
        ctx.moveTo(verts[0].x, verts[0].y);
        for (let i = 1; i < verts.length; i++) {
          ctx.lineTo(verts[i].x, verts[i].y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (meta.kind === 'thruster') {
          ctx.save();
          ctx.translate(body.position.x, body.position.y);
          ctx.rotate(body.angle);
          ctx.fillStyle = '#080D1B';
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(8, 6);
          ctx.lineTo(-8, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();

      // Velocity & acceleration vectors
      if (this.showVectors && !body.isStatic) {
        const vxMs = (body.velocity.x * 60) / PX_PER_METER;
        const vyMs = (body.velocity.y * 60) / PX_PER_METER;
        const speed = Math.hypot(vxMs, vyMs);
        if (speed > 0.25) {
          this.drawArrow(
            ctx,
            body.position.x,
            body.position.y,
            body.position.x + vxMs * 10,
            body.position.y + vyMs * 10,
            '#34D399'
          );
        }
      }

      // Selection handles
      if (isSelected && this.selectedBodyIds.size === 1) {
        const hPos = this.getHandlePositions(body);
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(hPos.resize.x, hPos.resize.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#A78BFA';
        ctx.beginPath();
        ctx.arc(hPos.rotate.x, hPos.rotate.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Impact particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      ctx.globalAlpha = 1 - p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Explosion shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt * 2.2;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      s.radius = (1 - s.life) * s.maxRadius;
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = s.life * 0.8;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Marquee selection box
    if (this.pointerMode === 'marquee') {
      ctx.strokeStyle = '#38BDF8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1.5;
      const x = Math.min(this.marqueeStart.x, this.marqueeEnd.x);
      const y = Math.min(this.marqueeStart.y, this.marqueeEnd.y);
      const w = Math.abs(this.marqueeEnd.x - this.marqueeStart.x);
      const h = Math.abs(this.marqueeEnd.y - this.marqueeStart.y);
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    }

    // Launch slingshot guide when dragging to spawn
    if (this.pointerMode === 'placeDrag') {
      const dist = Math.hypot(this.placeCurrent.x - this.placeStart.x, this.placeCurrent.y - this.placeStart.y);
      if (dist > 14) {
        this.drawArrow(ctx, this.placeStart.x, this.placeStart.y, this.placeCurrent.x, this.placeCurrent.y, '#FB923C');
      }
    }

    ctx.restore();
  }

  private drawSpringCoil(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    const coils = 10;
    const amp = 8;

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < coils; i++) {
      const t = i / coils;
      const offset = (i % 2 === 0 ? 1 : -1) * amp;
      ctx.lineTo(x1 + dx * t + nx * offset, y1 + dy * t + ny * offset);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  private drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 4) return;
    const angle = Math.atan2(dy, dx);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const head = 7;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  }

  private startLoop() {
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0.001, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      this.fpsAccum += dt;
      this.fpsFrames += 1;
      if (this.fpsAccum >= 0.4) {
        this.currentFps = this.fpsFrames / this.fpsAccum;
        this.fpsAccum = 0;
        this.fpsFrames = 0;
      }

      this.stepPhysics(dt);
      this.render(dt);

      this.metricsTimer += dt;
      if (this.metricsTimer >= 0.1) {
        this.metricsTimer = 0;
        this.emitMetrics();
        if (this.selectedBodyIds.size > 0 && this.isRunning) {
          this.emitSelection();
        }
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
