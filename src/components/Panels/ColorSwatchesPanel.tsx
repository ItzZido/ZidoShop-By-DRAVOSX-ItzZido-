import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { Palette } from 'lucide-react';

const PRESET_SWATCHES = [
  '#000000', '#ffffff', '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
  '#0078d4', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
  '#f43f5e', '#78716c', '#64748b', '#334155', '#1e293b', '#0f172a',
];

export const ColorSwatchesPanel: React.FC = () => {
  const { toolSettings, setToolSettings } = useEditorStore();

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-[#e0e0e0] select-none text-xs p-3 gap-3">
      <div className="flex items-center gap-1.5 font-medium text-[#e0e0e0] border-b border-[#333333] pb-1.5">
        <Palette className="w-3.5 h-3.5 text-[#0078d4]" />
        <span>Color Swatches</span>
      </div>

      {/* Hex & Color Picker */}
      <div className="flex items-center gap-3 bg-[#252525] p-2.5 rounded border border-[#333333]">
        <input
          type="color"
          value={toolSettings.foregroundColor}
          onChange={(e) => setToolSettings({ foregroundColor: e.target.value })}
          className="w-8 h-8 rounded border border-[#444444] cursor-pointer bg-transparent shrink-0"
        />
        <div className="flex flex-col flex-1">
          <span className="text-[10px] text-[#999999]">Foreground Hex</span>
          <input
            type="text"
            value={toolSettings.foregroundColor.toUpperCase()}
            onChange={(e) => setToolSettings({ foregroundColor: e.target.value })}
            className="bg-[#2a2a2a] border border-[#333333] rounded px-2 py-0.5 text-xs font-mono text-[#e0e0e0]"
          />
        </div>
      </div>

      {/* Preset Swatches Palette */}
      <div>
        <label className="text-[10px] text-[#999999] block mb-2 font-medium">Standard Palette</label>
        <div className="grid grid-cols-6 gap-1.5">
          {PRESET_SWATCHES.map((color) => (
            <button
              key={color}
              onClick={() => setToolSettings({ foregroundColor: color })}
              className="w-full aspect-square rounded-xs border border-[#333333] hover:scale-110 hover:border-white transition shadow-xs"
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
