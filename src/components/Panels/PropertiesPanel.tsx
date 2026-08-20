import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { Layers, Type, Sliders } from 'lucide-react';

export const PropertiesPanel: React.FC = () => {
  const {
    document: doc,
    layers,
    activeLayerId,
    updateLayer,
  } = useEditorStore();

  const activeLayer = layers.find((l) => l.id === activeLayerId);

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-[#e0e0e0] select-none text-xs p-3 overflow-y-auto gap-3">
      {/* Document Overview Card */}
      <div className="bg-[#252525] border border-[#333333] rounded p-3 flex flex-col gap-2 shadow-xs">
        <div className="flex items-center gap-1.5 font-medium text-[#e0e0e0] text-xs border-b border-[#333333] pb-1.5">
          <Sliders className="w-3.5 h-3.5 text-[#0078d4]" />
          <span>Canvas Document</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[#999999] text-[11px]">
          <div>Name: <span className="text-[#e0e0e0] font-medium">{doc.name}</span></div>
          <div>Color Mode: <span className="text-[#e0e0e0] font-medium">{doc.colorMode}/8</span></div>
          <div>Width: <span className="text-[#e0e0e0] font-mono">{doc.width}px</span></div>
          <div>Height: <span className="text-[#e0e0e0] font-mono">{doc.height}px</span></div>
          <div>Resolution: <span className="text-[#e0e0e0] font-mono">{doc.resolution} DPI</span></div>
          <div>Layers: <span className="text-[#e0e0e0] font-mono">{layers.length}</span></div>
        </div>
      </div>

      {/* Active Layer Properties */}
      {activeLayer ? (
        <div className="bg-[#252525] border border-[#333333] rounded p-3 flex flex-col gap-3 shadow-xs">
          <div className="flex items-center gap-1.5 font-medium text-[#e0e0e0] text-xs border-b border-[#333333] pb-1.5">
            {activeLayer.type === 'text' ? (
              <Type className="w-3.5 h-3.5 text-[#0078d4]" />
            ) : (
              <Layers className="w-3.5 h-3.5 text-[#0078d4]" />
            )}
            <span>Layer: {activeLayer.name}</span>
          </div>

          {/* Position & Transform Info */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[#999999] block mb-0.5">X Position</label>
              <input
                type="number"
                value={Math.round(activeLayer.x)}
                onChange={(e) => updateLayer(activeLayer.id, { x: Number(e.target.value) })}
                className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs font-mono text-[#e0e0e0]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#999999] block mb-0.5">Y Position</label>
              <input
                type="number"
                value={Math.round(activeLayer.y)}
                onChange={(e) => updateLayer(activeLayer.id, { y: Number(e.target.value) })}
                className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs font-mono text-[#e0e0e0]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#999999] block mb-0.5">Width</label>
              <input
                type="number"
                value={Math.round(activeLayer.width)}
                onChange={(e) => updateLayer(activeLayer.id, { width: Math.max(10, Number(e.target.value)) })}
                className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs font-mono text-[#e0e0e0]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#999999] block mb-0.5">Height</label>
              <input
                type="number"
                value={Math.round(activeLayer.height)}
                onChange={(e) => updateLayer(activeLayer.id, { height: Math.max(10, Number(e.target.value)) })}
                className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs font-mono text-[#e0e0e0]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#999999] block mb-0.5">Rotation (°)</label>
              <input
                type="number"
                value={Math.round(activeLayer.rotation || 0)}
                onChange={(e) => updateLayer(activeLayer.id, { rotation: Number(e.target.value) })}
                className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs font-mono text-[#e0e0e0]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#999999] block mb-0.5">Opacity (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={activeLayer.opacity}
                onChange={(e) => updateLayer(activeLayer.id, { opacity: Number(e.target.value) })}
                className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs font-mono text-[#e0e0e0]"
              />
            </div>
          </div>

          {/* If Text Layer: Live Text Editor */}
          {activeLayer.type === 'text' && (
            <div className="flex flex-col gap-2 pt-2 border-t border-[#333333]">
              <label className="text-[11px] font-medium text-[#0078d4]">Edit Text Content</label>
              <textarea
                value={activeLayer.text || ''}
                onChange={(e) => updateLayer(activeLayer.id, { text: e.target.value }, true, 'Edit Text')}
                rows={3}
                className="w-full bg-[#2a2a2a] border border-[#333333] rounded p-2 text-xs text-[#e0e0e0] focus:outline-hidden focus:border-[#0078d4]"
                placeholder="Type layer text..."
              />
            </div>
          )}
        </div>
      ) : (
        <div className="text-[#666666] text-center py-6">No layer selected</div>
      )}
    </div>
  );
};
