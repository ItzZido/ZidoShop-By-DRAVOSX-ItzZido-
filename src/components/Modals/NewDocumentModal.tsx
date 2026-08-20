import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { DocumentInfo } from '../../types';
import { X, Layout } from 'lucide-react';

interface Preset {
  name: string;
  category: string;
  width: number;
  height: number;
  dpi: number;
}

const PRESETS: Preset[] = [
  { name: 'Full HD (1080p)', category: 'Web & Screen', width: 1920, height: 1080, dpi: 72 },
  { name: '4K Ultra HD', category: 'Web & Screen', width: 3840, height: 2160, dpi: 72 },
  { name: 'Square Post', category: 'Social Media', width: 1080, height: 1080, dpi: 72 },
  { name: 'Story / Reel', category: 'Social Media', width: 1080, height: 1920, dpi: 72 },
  { name: 'Landscape Banner', category: 'Social Media', width: 1200, height: 630, dpi: 72 },
  { name: 'A4 Document', category: 'Print', width: 2480, height: 3508, dpi: 300 },
  { name: 'A5 Document', category: 'Print', width: 1748, height: 2480, dpi: 300 },
  { name: 'App Icon / Favicon', category: 'Iconography', width: 512, height: 512, dpi: 72 },
];

export const NewDocumentModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const setDocument = useEditorStore((s) => s.setDocument);

  const [name, setName] = useState('Untitled-1');
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(800);
  const [resolution, setResolution] = useState(72);
  const [bgChoice, setBgChoice] = useState<'white' | 'black' | 'transparent'>('white');

  if (!isOpen) return null;

  const handleApplyPreset = (p: Preset) => {
    setWidth(p.width);
    setHeight(p.height);
    setResolution(p.dpi);
    setName(p.name);
  };

  const handleCreate = () => {
    const bgColor = bgChoice === 'white' ? '#ffffff' : bgChoice === 'black' ? '#09090b' : 'transparent';
    const newDoc: DocumentInfo = {
      id: 'doc_' + Date.now(),
      name: name.trim() || 'Untitled',
      width: Math.max(32, Math.min(8000, width)),
      height: Math.max(32, Math.min(8000, height)),
      resolution,
      backgroundColor: bgColor,
      colorMode: 'RGB',
    };
    setDocument(newDoc);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none">
      <div className="bg-[#1e1e1e] border border-[#333333] rounded-md shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col text-[#e0e0e0] animate-in fade-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#333333] bg-[#252525]">
          <div className="flex items-center gap-2">
            <Layout className="w-4 h-4 text-[#0078d4]" />
            <h2 className="font-medium text-base text-white">New Document</h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#999999] hover:text-white p-1 rounded hover:bg-[#333333] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 overflow-y-auto max-h-[70vh] bg-[#1e1e1e]">
          {/* Left Column: Presets */}
          <div>
            <label className="block text-xs font-semibold text-[#999999] uppercase tracking-wider mb-2.5">
              Standard Presets
            </label>
            <div className="grid grid-cols-1 gap-1.5 max-h-[300px] overflow-y-auto pr-1">
              {PRESETS.map((p) => {
                const isSelected = width === p.width && height === p.height;
                return (
                  <button
                    key={p.name}
                    onClick={() => handleApplyPreset(p)}
                    className={`flex items-center justify-between p-2.5 rounded border text-left transition ${
                      isSelected
                        ? 'bg-[#0078d4]/15 border-[#0078d4] text-white'
                        : 'bg-[#252525] border-[#333333] hover:bg-[#2e2e2e] text-[#cccccc]'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-xs text-white">{p.name}</div>
                      <div className="text-[11px] text-[#888888]">{p.category}</div>
                    </div>
                    <div className="text-right text-xs font-mono text-[#999999]">
                      {p.width} × {p.height}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Custom Dimensions */}
          <div className="flex flex-col gap-3.5">
            <label className="block text-xs font-semibold text-[#999999] uppercase tracking-wider">
              Document Settings
            </label>

            <div>
              <label className="block text-xs text-[#cccccc] mb-1">Document Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-3 py-1.5 text-xs text-white focus:outline-hidden focus:border-[#0078d4]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs text-[#cccccc] mb-1">Width (px)</label>
                <input
                  type="number"
                  min="32"
                  max="8000"
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-3 py-1.5 text-xs font-mono text-white focus:outline-hidden focus:border-[#0078d4]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#cccccc] mb-1">Height (px)</label>
                <input
                  type="number"
                  min="32"
                  max="8000"
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-3 py-1.5 text-xs font-mono text-white focus:outline-hidden focus:border-[#0078d4]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#cccccc] mb-1">Resolution (DPI)</label>
              <select
                value={resolution}
                onChange={(e) => setResolution(Number(e.target.value))}
                className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-3 py-1.5 text-xs text-white focus:outline-hidden focus:border-[#0078d4]"
              >
                <option value={72}>72 DPI (Web / Screen standard)</option>
                <option value={150}>150 DPI (Medium)</option>
                <option value={300}>300 DPI (High Quality Print)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#cccccc] mb-1.5">Background</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'white', label: 'White' },
                  { id: 'black', label: 'Black' },
                  { id: 'transparent', label: 'Transparent' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBgChoice(b.id as any)}
                    className={`py-1.5 text-xs font-medium rounded border transition ${
                      bgChoice === b.id
                        ? 'bg-[#0078d4] border-[#0078d4] text-white'
                        : 'bg-[#2a2a2a] border-[#333333] text-[#cccccc] hover:bg-[#333333]'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3 border-t border-[#333333] bg-[#252525]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs text-[#cccccc] hover:text-white rounded border border-[#333333] hover:bg-[#333333] transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCreate}
            className="px-4 py-1.5 text-xs font-medium text-white bg-[#0078d4] hover:bg-[#106ebe] rounded transition shadow-xs"
          >
            Create Canvas
          </button>
        </div>
      </div>
    </div>
  );
};
