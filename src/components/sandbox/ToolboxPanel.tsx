import {
  Circle,
  Square,
  RectangleHorizontal,
  Triangle,
  Shield,
  Minus,
  Anchor,
  Compass,
  Wind,
  Magnet,
  Zap,
  Rocket,
  RotateCw,
  MousePointer,
  Scale,
  Feather,
  ChevronLeft,
  ChevronRight,
  GitCommitHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import { useLabStore } from '../../store/useLabStore';
import { ToolType } from '../../types/physics';

interface ToolDef {
  id: ToolType;
  label: string;
  hint: string;
  icon: typeof Circle;
  approx?: boolean;
}

const TOOL_GROUPS: Array<{ title: string; items: ToolDef[] }> = [
  {
    title: 'Boshqaruv',
    items: [
      { id: 'select', label: 'Tanlash', hint: 'Jismni ushlab ko‘chirish yoki o‘lchamini o‘zgartirish', icon: MousePointer },
    ],
  },
  {
    title: 'Asosiy jismlar',
    items: [
      { id: 'ball', label: 'Shar', hint: 'Elastik dumaloq shar (tortib otsangiz tezlik beradi)', icon: Circle },
      { id: 'square', label: 'Kvadrat', hint: 'Qattiq kvadrat jism', icon: Square },
      { id: 'rectangle', label: 'To‘rtburchak', hint: 'To‘g‘ri to‘rtburchak blok', icon: RectangleHorizontal },
      { id: 'triangle', label: 'Uchburchak', hint: 'Uchburchak prizma shakli', icon: Triangle },
      { id: 'devor_alias' as unknown as ToolType, label: 'Devor', hint: 'Qo‘zg‘almas vertikal devor', icon: Shield },
    ],
  },
  {
    title: 'Mexanik elementlar',
    items: [
      { id: 'spring', label: 'Prujina', hint: 'Yuk osilgan elastik prujina', icon: GitCommitHorizontal },
      { id: 'rope', label: 'Arqon', hint: 'Arqon bilan bog‘langan jism', icon: Anchor },
      { id: 'pendulum', label: 'Mayatnik', hint: 'Tebranuvchi matematik mayatnik', icon: Compass },
      { id: 'platform', label: 'Platforma', hint: 'Gorizontal tayanch platformasi', icon: Minus },
      { id: 'ramp', label: 'Qiya tekislik', hint: 'Sirpanish va dumalash uchun qiya sirt', icon: Triangle },
      { id: 'heavy', label: 'Og‘ir jism', hint: 'Yuqori zichlikdagi og‘ir shar', icon: Scale },
      { id: 'light', label: 'Yengil jism', hint: 'Past zichlikdagi yengil shar', icon: Feather },
    ],
  },
  {
    title: 'Maxsus elementlar',
    items: [
      { id: 'magnet', label: 'Magnit', hint: 'Soddalashtirilgan magnit tortish/itarish modeli', icon: Magnet, approx: true },
      { id: 'wind', label: 'Shamol', hint: 'Aerodinamik oqim zonasi (soddalashtirilgan)', icon: Wind, approx: true },
      { id: 'explosion', label: 'Portlash impulsi', hint: 'Bosilgan nuqtadan radial zarba to‘lqini', icon: Zap },
      { id: 'thruster', label: 'Harakatlantiruvchi kuch', hint: 'Reaktiv tortish kuchiga ega jism', icon: Rocket },
      { id: 'obstacle', label: 'To‘siq', hint: 'Aylanuvchi mexanik to‘siq', icon: RotateCw },
    ],
  },
];

// Normalize devor_alias to 'wall'
TOOL_GROUPS[1].items[4].id = 'wall';

interface ToolboxPanelProps {
  onQuickSpawn: (tool: ToolType) => void;
}

export function ToolboxPanel({ onQuickSpawn }: ToolboxPanelProps) {
  const { activeTool, setActiveTool } = useLabStore();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      {/* Desktop & Tablet Left Vertical Toolbox */}
      <aside
        className={`hidden md:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-14' : 'w-60'
        }`}
        aria-label="Fizika asboblar paneli"
      >
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-200 dark:border-slate-800">
          {!collapsed && (
            <span className="text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
              Jismlar va kuchlar
            </span>
          )}
          <button
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Panelni yoyish' : 'Panelni yig‘ish'}
            className="w-7 h-7 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#151F35] hover:text-slate-900 dark:hover:text-white ml-auto"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-4">
          {TOOL_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {!collapsed && (
                <div className="px-2 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTool === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTool(item.id)}
                    onDoubleClick={() => onQuickSpawn(item.id)}
                    title={`${item.hint}${item.approx ? ' (Taqribiy model)' : ''}`}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] ring-1 ring-[#38BDF8]/40'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F35]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && (
                      <span className="truncate flex-1">{item.label}</span>
                    )}
                    {!collapsed && item.approx && (
                      <span className="text-[10px] font-mono text-amber-500 shrink-0">~</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {!collapsed && (
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            Maydonga joylashtirish uchun vositani tanlab bo‘sh joyga bosing yoki ikki marta bosing.
          </div>
        )}
      </aside>

      {/* Mobile Horizontal Compact Toolbar */}
      <div className="md:hidden flex items-center gap-1.5 overflow-x-auto px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B]">
        {TOOL_GROUPS.flatMap((g) => g.items).map((item) => {
          const Icon = item.icon;
          const isActive = activeTool === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTool(item.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] ${
                isActive
                  ? 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] ring-1 ring-[#38BDF8]/40'
                  : 'bg-slate-100 dark:bg-[#151F35] text-slate-700 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
