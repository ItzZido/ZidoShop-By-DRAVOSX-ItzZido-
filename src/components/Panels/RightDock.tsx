import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { LayersPanel } from './LayersPanel';
import { PropertiesPanel } from './PropertiesPanel';
import { HistoryPanel } from './HistoryPanel';
import { NavigatorPanel } from './NavigatorPanel';
import { ColorSwatchesPanel } from './ColorSwatchesPanel';
import { BrushSettingsPanel } from './BrushSettingsPanel';
import { BrushPresetsPanel } from './BrushPresetsPanel';
import {
  Layers,
  Sliders,
  History,
  Compass,
  Palette,
  Paintbrush,
  Sparkles,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';

export const RightDock: React.FC = () => {
  const { ui, setActiveRightTab } = useEditorStore();
  const activeRightTab = ui.activeRightTab;
  const [isCollapsed, setIsCollapsed] = useState(false);

  const tabs = [
    { id: 'layers', label: 'Layers', icon: Layers },
    { id: 'brush-settings', label: 'Brushes', icon: Paintbrush },
    { id: 'brush-presets', label: 'Presets', icon: Sparkles },
    { id: 'properties', label: 'Properties', icon: Sliders },
    { id: 'colors', label: 'Colors', icon: Palette },
    { id: 'history', label: 'History', icon: History },
    { id: 'navigator', label: 'Navigator', icon: Compass },
  ];

  if (isCollapsed) {
    return (
      <div className="w-10 bg-[#1e1e1e] border-l border-[#333333] flex flex-col items-center py-2 shrink-0 select-none">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-1.5 text-[#999999] hover:text-white rounded hover:bg-[#2a2a2a] mb-2"
          title="Expand Right Panel"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex flex-col gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setActiveRightTab(t.id as any);
                  setIsCollapsed(false);
                }}
                className={`p-2 rounded text-[#999999] hover:text-white hover:bg-[#2a2a2a] ${
                  activeRightTab === t.id ? 'text-[#0078d4] bg-[#2a2a2a]' : ''
                }`}
                title={t.label}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <aside className="w-80 bg-[#1e1e1e] border-l border-[#333333] flex flex-col shrink-0 select-none z-20">
      {/* Top Tab Bar */}
      <div className="h-8 bg-[#252525] border-b border-[#333333] flex items-center justify-between px-1.5 text-xs">
        <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeRightTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveRightTab(tab.id as any)}
                className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium whitespace-nowrap transition ${
                  isActive
                    ? 'bg-[#333333] text-white shadow-xs'
                    : 'text-[#999999] hover:text-[#e0e0e0] hover:bg-[#2e2e2e]'
                }`}
              >
                <Icon className={`w-3 h-3 ${isActive ? 'text-[#0078d4]' : 'text-[#888888]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Collapse toggle button */}
        <button
          onClick={() => setIsCollapsed(true)}
          className="p-1 text-[#888888] hover:text-white rounded hover:bg-[#333333] ml-1 shrink-0"
          title="Collapse Panel"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Active Panel View */}
      <div className="flex-1 overflow-hidden bg-[#1e1e1e]">
        {activeRightTab === 'layers' && <LayersPanel />}
        {activeRightTab === 'brush-settings' && <BrushSettingsPanel />}
        {activeRightTab === 'brush-presets' && <BrushPresetsPanel />}
        {activeRightTab === 'properties' && <PropertiesPanel />}
        {activeRightTab === 'colors' && <ColorSwatchesPanel />}
        {activeRightTab === 'history' && <HistoryPanel />}
        {activeRightTab === 'navigator' && <NavigatorPanel />}
      </div>
    </aside>
  );
};
