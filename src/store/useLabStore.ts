import { create } from 'zustand';
import {
  AppSection,
  CreativeSubMode,
  LabSettings,
  PhysicsMetrics,
  SelectedObjectInfo,
  SimulationMode,
  ToolType,
} from '../types/physics';

interface LabState {
  section: AppSection;
  simMode: SimulationMode;
  creativeSubMode: CreativeSubMode;
  theme: 'dark' | 'light';
  activeTool: ToolType;
  isRunning: boolean;
  speedMultiplier: number;
  gravity: number; // m/s^2
  selectedIds: string[];
  selectedInfo: SelectedObjectInfo | null;
  metrics: PhysicsMetrics;
  activePresetId: string | null;
  activeExplanation: string | null;
  settingsOpen: boolean;
  tutorialStep: number | null; // null when closed, 0..3 when active
  isFullscreen: boolean;
  toastMessage: string | null;
  settings: LabSettings;
  canUndo: boolean;
  canRedo: boolean;

  // Actions
  setSection: (section: AppSection) => void;
  setSimMode: (mode: SimulationMode) => void;
  setCreativeSubMode: (sub: CreativeSubMode) => void;
  toggleTheme: () => void;
  setActiveTool: (tool: ToolType) => void;
  setIsRunning: (running: boolean) => void;
  toggleRunning: () => void;
  setSpeedMultiplier: (speed: number) => void;
  setGravity: (g: number) => void;
  setSelectedIds: (ids: string[]) => void;
  setSelectedInfo: (info: SelectedObjectInfo | null) => void;
  setMetrics: (metrics: PhysicsMetrics) => void;
  setActivePreset: (id: string | null, explanation?: string | null) => void;
  setSettingsOpen: (open: boolean) => void;
  setTutorialStep: (step: number | null) => void;
  setIsFullscreen: (fs: boolean) => void;
  showToast: (msg: string) => void;
  updateSettings: (partial: Partial<LabSettings>) => void;
  setUndoRedoFlags: (canUndo: boolean, canRedo: boolean) => void;
}

const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 768;

export const useLabStore = create<LabState>((set) => ({
  section: 'home',
  simMode: 'sandbox',
  creativeSubMode: 'orbital3d',
  theme: 'dark',
  activeTool: 'ball',
  isRunning: true,
  speedMultiplier: 1,
  gravity: 9.81,
  selectedIds: [],
  selectedInfo: null,
  metrics: {
    fps: 60,
    objectCount: 0,
    simTime: 0,
    kineticEnergy: 0,
    potentialEnergy: 0,
    totalMomentum: 0,
    gravity: 9.81,
  },
  activePresetId: null,
  activeExplanation: null,
  settingsOpen: false,
  tutorialStep: null,
  isFullscreen: false,
  toastMessage: null,
  canUndo: false,
  canRedo: false,
  settings: {
    showVectors: true,
    showGrid: true,
    showTrails: true,
    airResistance: false,
    soundEnabled: false,
    showTelemetry: true,
    maxObjects: isMobileViewport ? 100 : 250,
  },

  setSection: (section) => set({ section }),
  setSimMode: (simMode) => set({ simMode }),
  setCreativeSubMode: (creativeSubMode) => set({ creativeSubMode }),
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      return { theme: next };
    }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setIsRunning: (isRunning) => set({ isRunning }),
  toggleRunning: () => set((state) => ({ isRunning: !state.isRunning })),
  setSpeedMultiplier: (speedMultiplier) => set({ speedMultiplier }),
  setGravity: (gravity) => set({ gravity }),
  setSelectedIds: (selectedIds) => set({ selectedIds }),
  setSelectedInfo: (selectedInfo) => set({ selectedInfo }),
  setMetrics: (metrics) => set({ metrics }),
  setActivePreset: (activePresetId, activeExplanation = null) =>
    set({ activePresetId, activeExplanation }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setTutorialStep: (tutorialStep) => set({ tutorialStep }),
  setIsFullscreen: (isFullscreen) => set({ isFullscreen }),
  showToast: (toastMessage) => {
    set({ toastMessage });
    setTimeout(() => {
      set((s) => (s.toastMessage === toastMessage ? { toastMessage: null } : s));
    }, 3200);
  },
  updateSettings: (partial) =>
    set((state) => ({ settings: { ...state.settings, ...partial } })),
  setUndoRedoFlags: (canUndo, canRedo) => set({ canUndo, canRedo }),
}));
