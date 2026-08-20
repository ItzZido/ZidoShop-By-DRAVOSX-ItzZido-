import React, { useState, useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { BrushPreset } from '../../types';
import {
  loadSavedPresets,
  saveCustomPreset,
  deleteCustomPreset,
  DEFAULT_BRUSH_PRESETS,
} from '../../engine/BrushPresets';
import {
  Paintbrush,
  Plus,
  Trash2,
  Sliders,
  Check,
  Search,
  FolderOpen,
} from 'lucide-react';

const CATEGORIES = ['All', 'General', 'Dry Media', 'Wet Media', 'Ink & Calligraphy', 'Special FX', 'Custom'] as const;

export const BrushPresetsPanel: React.FC = () => {
  const { toolSettings, setToolSettings, setActiveRightTab } = useEditorStore();
  const [presets, setPresets] = useState<BrushPreset[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activePresetId, setActivePresetId] = useState<string>('preset_soft_round');
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [newPresetName, setNewPresetName] = useState<string>('');

  useEffect(() => {
    setPresets(loadSavedPresets());
  }, []);

  const applyPreset = (preset: BrushPreset) => {
    setActivePresetId(preset.id);
    setToolSettings({
      brushSize: preset.brushTip.size,
      brushHardness: preset.brushTip.hardness,
      brushOpacity: preset.opacity,
      brushFlow: preset.flow,
      brushBlendMode: preset.blendMode,
      brushSmoothing: preset.smoothing,
      brushSmoothingFactor: preset.smoothingFactor,
      airbrushMode: preset.airbrush,
      brushTip: { ...preset.brushTip },
      shapeDynamics: { ...preset.shapeDynamics },
      scattering: { ...preset.scattering },
      dualBrush: { ...preset.dualBrush },
      colorDynamics: { ...preset.colorDynamics },
      transfer: { ...preset.transfer },
      noise: preset.noise,
      wetEdges: preset.wetEdges,
    });
  };

  const handleSaveCurrentAsPreset = () => {
    if (!newPresetName.trim()) return;
    const newPreset: BrushPreset = {
      id: `custom_${Date.now()}`,
      name: newPresetName.trim(),
      nameAr: newPresetName.trim(),
      category: 'Custom',
      brushTip: { ...toolSettings.brushTip },
      shapeDynamics: { ...toolSettings.shapeDynamics },
      scattering: { ...toolSettings.scattering },
      dualBrush: { ...toolSettings.dualBrush },
      colorDynamics: { ...toolSettings.colorDynamics },
      transfer: { ...toolSettings.transfer },
      noise: toolSettings.noise,
      wetEdges: toolSettings.wetEdges,
      airbrush: toolSettings.airbrushMode,
      smoothing: toolSettings.brushSmoothing,
      smoothingFactor: toolSettings.brushSmoothingFactor,
      blendMode: toolSettings.brushBlendMode,
      opacity: toolSettings.brushOpacity,
      flow: toolSettings.brushFlow,
    };

    saveCustomPreset(newPreset);
    setPresets(loadSavedPresets());
    setActivePresetId(newPreset.id);
    setNewPresetName('');
    setIsCreatingNew(false);
  };

  const handleDeletePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteCustomPreset(id);
    setPresets(loadSavedPresets());
  };

  const filteredPresets = presets.filter((p) => {
    const matchesCat = activeCategory === 'All' || p.category === activeCategory;
    const matchesSearch =
      searchQuery === '' ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.nameAr.includes(searchQuery);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-[#e0e0e0] select-none text-xs">
      {/* Header */}
      <div className="p-3 border-b border-[#333333] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Paintbrush className="w-4 h-4 text-[#0078d4]" />
          <span className="font-semibold text-sm">Brush Presets</span>
        </div>
        <button
          onClick={() => setActiveRightTab('brush-settings')}
          className="flex items-center gap-1 px-2 py-1 bg-[#2a2a2a] hover:bg-[#333333] border border-[#444444] rounded text-[11px] text-[#e0e0e0] font-medium transition"
        >
          <Sliders className="w-3.5 h-3.5 text-[#0078d4]" />
          <span>Edit Dynamics</span>
        </button>
      </div>

      {/* Search & Actions Bar */}
      <div className="p-2.5 border-b border-[#333333] space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-[#777777]" />
          <input
            type="text"
            placeholder="Search brush presets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#181818] border border-[#333333] rounded pl-8 pr-2 py-1 text-xs text-[#e0e0e0] placeholder-[#666666] focus:outline-hidden focus:border-[#0078d4]"
          />
        </div>

        {/* Category Pills */}
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-2 py-0.5 rounded text-[10px] whitespace-nowrap transition ${
                activeCategory === cat
                  ? 'bg-[#0078d4] text-white font-medium'
                  : 'bg-[#282828] text-[#999999] hover:text-[#e0e0e0]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* New Preset Creation Prompt */}
      {isCreatingNew && (
        <div className="p-2.5 bg-[#252525] border-b border-[#333333] space-y-2">
          <span className="font-semibold text-xs text-white">Save Current Brush as Preset</span>
          <div className="flex gap-1.5">
            <input
              type="text"
              placeholder="Preset Name..."
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              className="flex-1 bg-[#181818] border border-[#444444] rounded px-2 py-1 text-xs text-white focus:outline-hidden focus:border-[#0078d4]"
              autoFocus
            />
            <button
              onClick={handleSaveCurrentAsPreset}
              className="px-2.5 py-1 bg-[#0078d4] hover:bg-[#006cb8] text-white rounded font-medium text-xs transition"
            >
              Save
            </button>
            <button
              onClick={() => setIsCreatingNew(false)}
              className="px-2 py-1 bg-[#333333] hover:bg-[#444444] text-[#cccccc] rounded text-xs transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Presets List */}
      <div className="flex-1 p-2 overflow-y-auto space-y-1.5">
        {filteredPresets.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <div
              key={preset.id}
              onClick={() => applyPreset(preset)}
              className={`p-2 rounded border cursor-pointer flex items-center justify-between group transition ${
                isActive
                  ? 'bg-[#0078d4]/15 border-[#0078d4] text-white shadow-xs'
                  : 'bg-[#252525] border-[#333333] text-[#cccccc] hover:bg-[#2c2c2c] hover:border-[#444444]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Visual Icon Badge */}
                <div
                  className={`w-8 h-8 rounded flex items-center justify-center font-bold text-xs shrink-0 ${
                    isActive ? 'bg-[#0078d4] text-white' : 'bg-[#181818] text-[#888888]'
                  }`}
                >
                  {preset.brushTip.size}
                </div>

                <div className="min-w-0">
                  <div className="font-medium text-xs truncate flex items-center gap-1.5">
                    <span>{preset.name}</span>
                    {isActive && <Check className="w-3 h-3 text-[#0078d4]" />}
                  </div>
                  <div className="text-[10px] text-[#888888] truncate flex items-center gap-1">
                    <span>{preset.nameAr}</span>
                    <span>•</span>
                    <span className="capitalize">{preset.brushTip.tipType}</span>
                  </div>
                </div>
              </div>

              {/* Custom Preset Actions */}
              {preset.category === 'Custom' && (
                <button
                  onClick={(e) => handleDeletePreset(preset.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-[#888888] hover:text-red-400 rounded transition"
                  title="Delete Custom Preset"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}

        {filteredPresets.length === 0 && (
          <div className="text-center py-8 text-[#777777]">
            <FolderOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p>No presets found</p>
          </div>
        )}
      </div>

      {/* Footer Add Button */}
      <div className="p-2 border-t border-[#333333] bg-[#181818] shrink-0">
        <button
          onClick={() => setIsCreatingNew(true)}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-[#252525] hover:bg-[#333333] border border-[#444444] rounded text-white font-medium text-xs transition"
        >
          <Plus className="w-3.5 h-3.5 text-[#0078d4]" />
          <span>New Brush Preset</span>
        </button>
      </div>
    </div>
  );
};
