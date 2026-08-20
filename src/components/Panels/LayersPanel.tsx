import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { BlendMode, Layer } from '../../types';
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  Copy,
  Plus,
  Type,
  Layers,
  ArrowUp,
  ArrowDown,
  Merge,
} from 'lucide-react';

const BLEND_MODES: { label: string; value: BlendMode }[] = [
  { label: 'Normal', value: 'normal' },
  { label: 'Multiply', value: 'multiply' },
  { label: 'Screen', value: 'screen' },
  { label: 'Overlay', value: 'overlay' },
  { label: 'Darken', value: 'darken' },
  { label: 'Lighten', value: 'lighten' },
  { label: 'Color Dodge', value: 'color-dodge' },
  { label: 'Color Burn', value: 'color-burn' },
  { label: 'Hard Light', value: 'hard-light' },
  { label: 'Soft Light', value: 'soft-light' },
  { label: 'Difference', value: 'difference' },
  { label: 'Exclusion', value: 'exclusion' },
  { label: 'Hue', value: 'hue' },
  { label: 'Saturation', value: 'saturation' },
  { label: 'Color', value: 'color' },
  { label: 'Luminosity', value: 'luminosity' },
];

export const LayersPanel: React.FC = () => {
  const {
    layers,
    activeLayerId,
    setActiveLayerId,
    addLayer,
    removeLayer,
    duplicateLayer,
    reorderLayers,
    mergeDownLayer,
    toggleLayerVisibility,
    toggleLayerLock,
    updateLayer,
  } = useEditorStore();

  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const activeLayer = layers.find((l) => l.id === activeLayerId);

  // In Photoshop standard, the top of the stack is visually at the top of the list
  const reversedLayers = [...layers].reverse();

  const handleStartRename = (layer: Layer) => {
    setEditingLayerId(layer.id);
    setEditingName(layer.name);
  };

  const handleFinishRename = (id: string) => {
    if (editingName.trim()) {
      updateLayer(id, { name: editingName.trim() }, true, 'Rename Layer');
    }
    setEditingLayerId(null);
  };

  const handleMoveUp = (id: string) => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx < layers.length - 1) {
      reorderLayers(idx, idx + 1);
    }
  };

  const handleMoveDown = (id: string) => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx > 0) {
      reorderLayers(idx, idx - 1);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-[#e0e0e0] select-none text-xs">
      {/* Top Controls: Blend Mode & Opacity */}
      <div className="p-2.5 border-b border-[#333333] flex flex-col gap-2 bg-[#252525]">
        <div className="flex items-center gap-2">
          <label className="text-[11px] text-[#999999] w-14 shrink-0">Blend:</label>
          <select
            disabled={!activeLayer}
            value={activeLayer?.blendMode || 'normal'}
            onChange={(e) => {
              if (activeLayer) {
                updateLayer(activeLayer.id, { blendMode: e.target.value as BlendMode }, true, 'Change Blend Mode');
              }
            }}
            className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs text-[#e0e0e0] focus:outline-hidden focus:border-[#0078d4] disabled:opacity-40"
          >
            {BLEND_MODES.map((bm) => (
              <option key={bm.value} value={bm.value}>
                {bm.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[11px] text-[#999999] w-14 shrink-0">Opacity:</label>
          <input
            type="range"
            min="0"
            max="100"
            disabled={!activeLayer}
            value={activeLayer?.opacity ?? 100}
            onChange={(e) => {
              if (activeLayer) {
                updateLayer(activeLayer.id, { opacity: Number(e.target.value) });
              }
            }}
            className="w-full accent-[#0078d4] h-1 bg-[#333333] rounded cursor-pointer disabled:opacity-40"
          />
          <span className="w-8 text-right font-mono text-[#e0e0e0]">
            {activeLayer?.opacity ?? 100}%
          </span>
        </div>
      </div>

      {/* Layer Stack List */}
      <div className="flex-1 overflow-y-auto flex flex-col divide-y divide-[#2a2a2a]">
        {reversedLayers.map((layer, revIdx) => {
          const originalIdx = layers.length - 1 - revIdx;
          const isActive = layer.id === activeLayerId;

          return (
            <div
              key={layer.id}
              onClick={() => setActiveLayerId(layer.id)}
              className={`flex items-center justify-between px-2.5 py-2 transition group cursor-pointer ${
                isActive
                  ? 'bg-[#333333] border-l-2 border-l-[#0078d4] text-white shadow-xs'
                  : 'bg-[#1e1e1e] hover:bg-[#252525] text-[#cccccc]'
              }`}
            >
              {/* Left: Visibility Eye */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLayerVisibility(layer.id);
                }}
                className="p-1 text-[#999999] hover:text-white rounded transition"
                title={layer.visible ? 'Hide Layer' : 'Show Layer'}
              >
                {layer.visible ? (
                  <Eye className="w-3.5 h-3.5 text-[#cccccc]" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-[#555555]" />
                )}
              </button>

              {/* Thumbnail / Type Icon */}
              <div className="w-8 h-8 rounded-xs bg-[#181818] border border-[#333333] flex items-center justify-center shrink-0 overflow-hidden mx-1.5 shadow-inner">
                {layer.type === 'text' ? (
                  <Type className="w-4 h-4 text-[#0078d4]" />
                ) : layer.canvas ? (
                  <div
                    className="w-full h-full bg-cover bg-center"
                    style={{
                      backgroundImage: `url(${layer.canvas.toDataURL()})`,
                      backgroundColor: '#181818',
                    }}
                  />
                ) : (
                  <Layers className="w-4 h-4 text-[#666666]" />
                )}
              </div>

              {/* Middle: Layer Name (with inline rename on double click) */}
              <div className="flex-1 min-w-0 pr-2">
                {editingLayerId === layer.id ? (
                  <input
                    type="text"
                    autoFocus
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={() => handleFinishRename(layer.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleFinishRename(layer.id);
                      if (e.key === 'Escape') setEditingLayerId(null);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full bg-[#2a2a2a] border border-[#0078d4] rounded px-1.5 py-0.5 text-xs text-white"
                  />
                ) : (
                  <div
                    onDoubleClick={() => handleStartRename(layer)}
                    className="truncate font-medium cursor-text text-[12px]"
                    title="Double-click to rename"
                  >
                    {layer.name}
                  </div>
                )}
                <div className="text-[10px] text-[#888888] flex items-center gap-1">
                  <span>{layer.type}</span>
                  {layer.blendMode !== 'normal' && (
                    <span className="text-[#0078d4]">• {layer.blendMode}</span>
                  )}
                </div>
              </div>

              {/* Right: Reorder & Lock */}
              <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMoveUp(layer.id);
                  }}
                  disabled={originalIdx === layers.length - 1}
                  className="p-0.5 text-[#999999] hover:text-white disabled:opacity-20"
                  title="Move Up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMoveDown(layer.id);
                  }}
                  disabled={originalIdx === 0}
                  className="p-0.5 text-[#999999] hover:text-white disabled:opacity-20"
                  title="Move Down"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLayerLock(layer.id);
                  }}
                  className="p-0.5 text-[#999999] hover:text-white"
                  title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                >
                  {layer.locked ? (
                    <Lock className="w-3 h-3 text-amber-400" />
                  ) : (
                    <Unlock className="w-3 h-3 text-[#555555] hover:text-[#999999]" />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Actions Bar */}
      <div className="p-2 border-t border-[#333333] bg-[#252525] flex items-center justify-between">
        <div className="flex items-center gap-1">
          {/* New Raster Layer */}
          <button
            onClick={() => addLayer('raster')}
            className="p-1.5 text-[#999999] hover:text-white hover:bg-[#333333] rounded transition"
            title="New Raster Layer (Ctrl+Shift+N)"
          >
            <Plus className="w-4 h-4 text-[#0078d4]" />
          </button>

          {/* New Text Layer */}
          <button
            onClick={() => addLayer('text')}
            className="p-1.5 text-[#999999] hover:text-white hover:bg-[#333333] rounded transition"
            title="New Text Layer"
          >
            <Type className="w-4 h-4 text-[#0078d4]" />
          </button>

          {/* Duplicate Layer */}
          <button
            disabled={!activeLayerId}
            onClick={() => activeLayerId && duplicateLayer(activeLayerId)}
            className="p-1.5 text-[#999999] hover:text-white hover:bg-[#333333] rounded transition disabled:opacity-25"
            title="Duplicate Layer (Ctrl+J)"
          >
            <Copy className="w-4 h-4" />
          </button>

          {/* Merge Down */}
          <button
            disabled={!activeLayerId || layers.findIndex((l) => l.id === activeLayerId) === 0}
            onClick={() => activeLayerId && mergeDownLayer(activeLayerId)}
            className="p-1.5 text-[#999999] hover:text-white hover:bg-[#333333] rounded transition disabled:opacity-25"
            title="Merge Down (Ctrl+E)"
          >
            <Merge className="w-4 h-4" />
          </button>
        </div>

        {/* Delete Layer */}
        <button
          disabled={!activeLayerId || layers.length <= 1}
          onClick={() => activeLayerId && removeLayer(activeLayerId)}
          className="p-1.5 text-[#999999] hover:text-red-400 hover:bg-[#333333] rounded transition disabled:opacity-25"
          title="Delete Layer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
