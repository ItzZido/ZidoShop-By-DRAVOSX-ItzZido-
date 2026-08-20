import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { toolRegistry } from '../../engine/ToolRegistry';

interface StatusBarProps {
  cursorPos: { x: number; y: number } | null;
  cursorColor: string | null;
}

export const StatusBar: React.FC<StatusBarProps> = ({ cursorPos, cursorColor }) => {
  const { document: doc, viewport, activeTool, setZoom } = useEditorStore();
  const toolDef = toolRegistry.getTool(activeTool);

  return (
    <footer className="h-6 bg-[#0078d4] text-white px-3 flex items-center justify-between text-[11px] select-none shrink-0 font-sans shadow-xs">
      {/* Left: Tool Hint */}
      <div className="flex items-center gap-3 truncate">
        <span className="font-semibold flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-white inline-block shadow-xs" />
          {toolDef?.name || 'Zitoshop'}
        </span>
        <span className="text-white/80 hidden sm:inline truncate text-[11px]">
          {toolDef?.description}
        </span>
      </div>

      {/* Right: Coordinates, Color, Zoom, Document Size */}
      <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
        {/* Color under cursor */}
        {cursorColor && (
          <div className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full border border-white/60 shadow-xs"
              style={{ backgroundColor: cursorColor }}
            />
            <span className="text-white uppercase text-[10px] font-semibold">{cursorColor}</span>
          </div>
        )}

        {/* Cursor Coordinates */}
        {cursorPos ? (
          <div className="text-white/90">
            X: {cursorPos.x}px | Y: {cursorPos.y}px
          </div>
        ) : (
          <div className="text-white/60">X: — | Y: —</div>
        )}

        <span className="text-white/40">•</span>

        {/* Doc Size */}
        <div className="text-white/90 font-medium">
          {doc.width} × {doc.height} px
        </div>

        <span className="text-white/40">•</span>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setZoom(viewport.zoom * 0.8)}
            className="hover:bg-white/20 rounded px-1 text-white font-bold leading-none"
            title="Zoom Out"
          >
            -
          </button>
          <span className="text-white font-bold w-9 text-center">
            {Math.round(viewport.zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom(viewport.zoom * 1.25)}
            className="hover:bg-white/20 rounded px-1 text-white font-bold leading-none"
            title="Zoom In"
          >
            +
          </button>
        </div>
      </div>
    </footer>
  );
};
