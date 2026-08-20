import React, { useEffect, useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { compositeLayers } from '../../utils/imageUtils';
import { Compass, ZoomIn, ZoomOut } from 'lucide-react';

export const NavigatorPanel: React.FC = () => {
  const { document: doc, layers, viewport, setZoom, resetView } = useEditorStore();
  const miniCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!miniCanvasRef.current) return;
    const canvas = miniCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Render composited thumbnail
    const comp = compositeLayers(layers, doc.width, doc.height, doc.backgroundColor);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(comp, 0, 0, canvas.width, canvas.height);
  }, [layers, doc]);

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-[#e0e0e0] select-none text-xs p-3 gap-3">
      <div className="flex items-center justify-between font-medium text-[#e0e0e0] border-b border-[#333333] pb-1.5">
        <div className="flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-[#0078d4]" />
          <span>Navigator</span>
        </div>
        <span className="font-mono text-[#0078d4] font-bold">{Math.round(viewport.zoom * 100)}%</span>
      </div>

      {/* Mini Preview Box */}
      <div className="w-full aspect-video bg-[#111111] border border-[#333333] rounded overflow-hidden flex items-center justify-center relative shadow-inner">
        <canvas
          ref={miniCanvasRef}
          width={240}
          height={160}
          className="max-w-full max-h-full object-contain"
        />
      </div>

      {/* Zoom Slider & Buttons */}
      <div className="flex flex-col gap-2 pt-1">
        <div className="flex items-center gap-2">
          <ZoomOut className="w-3.5 h-3.5 text-[#999999]" />
          <input
            type="range"
            min="10"
            max="400"
            value={Math.round(viewport.zoom * 100)}
            onChange={(e) => setZoom(Number(e.target.value) / 100)}
            className="w-full accent-[#0078d4] h-1 bg-[#333333] rounded cursor-pointer"
          />
          <ZoomIn className="w-3.5 h-3.5 text-[#999999]" />
        </div>

        <div className="grid grid-cols-2 gap-2 mt-1">
          <button
            onClick={() => resetView()}
            className="px-2.5 py-1 bg-[#2a2a2a] hover:bg-[#333333] rounded border border-[#333333] text-[#e0e0e0] text-center transition"
          >
            100% Size
          </button>
          <button
            onClick={() => {
              const el = document.getElementById('canvas-container');
              if (el) {
                useEditorStore.getState().fitToScreen(el.clientWidth, el.clientHeight);
              }
            }}
            className="px-2.5 py-1 bg-[#2a2a2a] hover:bg-[#333333] rounded border border-[#333333] text-[#e0e0e0] text-center transition"
          >
            Fit Screen
          </button>
        </div>
      </div>
    </div>
  );
};
