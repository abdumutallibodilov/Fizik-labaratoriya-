export type AppSection = 'home' | 'simulations' | 'experiments' | 'lessons' | 'about';

export type SimulationMode =
  | 'sandbox'
  | 'gravity'
  | 'collisions'
  | 'balls'
  | 'pendulum'
  | 'spring'
  | 'projectile'
  | 'creative';

export type CreativeSubMode = 'orbital3d' | 'domino' | 'zerog' | 'magnet' | 'particles';

export type ToolboxCategory = 'basic' | 'mechanical' | 'special';

export type ToolType =
  | 'select'
  | 'ball'
  | 'square'
  | 'rectangle'
  | 'triangle'
  | 'wall'
  | 'platform'
  | 'heavy'
  | 'light'
  | 'spring'
  | 'rope'
  | 'pendulum'
  | 'ramp'
  | 'magnet'
  | 'wind'
  | 'explosion'
  | 'thruster'
  | 'obstacle';

export interface SimObjectSnapshot {
  id: string;
  label: string;
  kind: Exclude<ToolType, 'select' | 'explosion'>;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  angle: number;
  isStatic: boolean;
  mass: number;
  density: number;
  restitution: number;
  friction: number;
  frictionAir: number;
  vx: number;
  vy: number;
  angularVelocity: number;
  color: string;
  magnetStrength?: number; // +N or -S
  windForceX?: number;
  windForceY?: number;
  thrustForce?: number;
  spinSpeed?: number;
  movingPlatformRange?: number;
  ropeLength?: number;
  springStiffness?: number;
}

export interface SelectedObjectInfo {
  id: string;
  label: string;
  kind: string;
  x: number; // meters
  y: number; // meters (height from bottom)
  vx: number; // m/s
  vy: number; // m/s
  speed: number; // m/s
  mass: number; // kg
  restitution: number;
  friction: number;
  frictionAir: number;
  angleDeg: number;
  radiusM: number;
  widthM: number;
  heightM: number;
  isStatic: boolean;
  color: string;
  magnetStrength: number;
  windForceX: number;
  thrustForce: number;
}

export interface PhysicsMetrics {
  fps: number;
  objectCount: number;
  simTime: number;
  kineticEnergy: number; // Joules
  potentialEnergy: number; // Joules
  totalMomentum: number; // kg*m/s
  gravity: number; // m/s^2
}

export interface PresetExperiment {
  id: string;
  title: string;
  category: string;
  description: string;
  explanation: string;
  targetMode: SimulationMode;
  creativeSubMode?: CreativeSubMode;
  gravity: number;
  airResistance: boolean;
  accentColor: string;
  previewType:
    | 'freefall'
    | 'collision'
    | 'pendulum'
    | 'spring'
    | 'gravity'
    | 'ramp'
    | 'domino'
    | 'pyramid'
    | 'elastic'
    | 'rocket'
    | 'orbital'
    | 'energy';
}

export interface PhysicsLesson {
  id: string;
  title: string;
  category: string;
  formula: string;
  summary: string;
  symbols: Array<{ symbol: string; meaning: string }>;
  example: string;
  targetMode: SimulationMode;
  presetId?: string;
}

export interface LabSettings {
  showVectors: boolean;
  showGrid: boolean;
  showTrails: boolean;
  airResistance: boolean;
  soundEnabled: boolean;
  showTelemetry: boolean;
  maxObjects: number;
}
