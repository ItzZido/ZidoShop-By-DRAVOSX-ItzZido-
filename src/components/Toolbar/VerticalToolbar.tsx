import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { toolRegistry } from '../../engine/ToolRegistry';
import { ToolType } from '../../types';
import {
  Move,
  Square,
  Lasso,
  Wand2,
  Crop,
  Pipette,
  Paintbrush,
  Pencil,
  Sparkle,
  Palette,
  Eraser,
  Scissors,
  Stamp,
  History,
  Brush,
  PaintBucket,
  Blend,
  Type,
  Hand,
  ZoomIn,
  RotateCcw,
  ArrowUpDown,
} from 'lucide-react';

export const VerticalToolbar: React.FC = () => {
  const {
    activeTool,
    setActiveTool,
    toolSettings,
    setToolSettings,
    swapColors,
    resetColors,
  } = useEditorStore();

  const [activeSubMenu, setActiveSubMenu] = useState<string | null>(null);

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Move':
        return <Move className="w-4 h-4" />;
      case 'Square':
        return <Square className="w-4 h-4" />;
      case 'Lasso':
        return <Lasso className="w-4 h-4" />;
      case 'Wand2':
        return <Wand2 className="w-4 h-4" />;
      case 'Crop':
        return <Crop className="w-4 h-4" />;
      case 'Paintbrush':
        return <Paintbrush className="w-4 h-4" />;
      case 'Pencil':
        return <Pencil className="w-4 h-4" />;
      case 'Sparkle':
        return <Sparkle className="w-4 h-4" />;
      case 'Palette':
        return <Palette className="w-4 h-4" />;
      case 'Eraser':
        return <Eraser className="w-4 h-4" />;
      case 'Scissors':
        return <Scissors className="w-4 h-4" />;
      case 'Stamp':
        return <Stamp className="w-4 h-4" />;
      case 'History':
        return <History className="w-4 h-4" />;
      case 'Brush':
        return <Brush className="w-4 h-4" />;
      case 'PaintBucket':
        return <PaintBucket className="w-4 h-4" />;
      case 'Blend':
        return <Blend className="w-4 h-4" />;
      case 'Type':
        return <Type className="w-4 h-4" />;
      case 'Pipette':
        return <Pipette className="w-4 h-4" />;
      case 'Hand':
        return <Hand className="w-4 h-4" />;
      case 'ZoomIn':
        return <ZoomIn className="w-4 h-4" />;
      default:
        return <Paintbrush className="w-4 h-4" />;
    }
  };

  const toolGroups: { id: string; main: ToolType; items: ToolType[] }[] = [
    { id: 'move', main: 'select', items: ['select'] },
    { id: 'marquee', main: 'marquee-rect', items: ['marquee-rect', 'marquee-ellipse'] },
    { id: 'lasso_group', main: 'lasso', items: ['lasso', 'polygonal-lasso'] },
    { id: 'wand_group', main: 'magic-wand', items: ['magic-wand', 'quick-select'] },
    { id: 'crop_group', main: 'transform', items: ['transform'] },
    { id: 'picker', main: 'eyedropper', items: ['eyedropper'] },
    {
      id: 'brush_group',
      main: 'brush',
      items: ['brush', 'pencil', 'color-replace', 'mixer-brush'],
    },
    {
      id: 'eraser_group',
      main: 'eraser',
      items: ['eraser', 'background-eraser', 'magic-eraser'],
    },
    { id: 'stamp_group', main: 'pattern-stamp', items: ['pattern-stamp'] },
    {
      id: 'history_group',
      main: 'history-brush',
      items: ['history-brush', 'art-history-brush'],
    },
    { id: 'fill_group', main: 'bucket', items: ['bucket', 'gradient'] },
    { id: 'text_group', main: 'text', items: ['text'] },
    { id: 'hand_group', main: 'hand', items: ['hand'] },
    { id: 'zoom_group', main: 'zoom', items: ['zoom'] },
  ];

  return (
    <aside className="w-12 bg-[#1e1e1e] border-r border-[#333333] flex flex-col items-center justify-between py-2 select-none z-20 shrink-0">
      {/* Top Tool Buttons */}
      <div className="flex flex-col items-center gap-1 w-full px-1">
        {toolGroups.map((group) => {
          const isGroupActive = group.items.includes(activeTool);
          const currentToolId = isGroupActive ? activeTool : group.main;
          const toolDef = toolRegistry.getTool(currentToolId);

          if (!toolDef) return null;

          return (
            <div key={group.id} className="relative group/tool w-full flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setActiveTool(currentToolId);
                  setActiveSubMenu(null);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  if (group.items.length > 1) {
                    setActiveSubMenu(activeSubMenu === group.id ? null : group.id);
                  }
                }}
                className={`w-8 h-8 flex items-center justify-center rounded relative transition-all ${
                  isGroupActive
                    ? 'bg-[#3d3d3d] border border-[#555555] text-white shadow-xs'
                    : 'text-[#999999] hover:text-[#e0e0e0] hover:bg-[#282828]'
                }`}
                title={`${toolDef.name} (${toolDef.shortcut}) - ${toolDef.nameAr}`}
              >
                {getIcon(toolDef.iconName)}

                {/* Tiny corner triangle indicator if tool has sub-tools */}
                {group.items.length > 1 && (
                  <span className="absolute bottom-0.5 right-0.5 w-0 h-0 border-solid border-b-[3px] border-r-[3px] border-b-[#888888] border-r-[#888888] border-t-transparent border-l-transparent" />
                )}
              </button>

              {/* Sub-tools Popout Menu */}
              {activeSubMenu === group.id && (
                <div
                  onMouseLeave={() => setActiveSubMenu(null)}
                  className="absolute left-full top-0 ml-1 bg-[#252525] border border-[#333333] rounded shadow-2xl py-1 z-50 min-w-44 text-[#e0e0e0]"
                >
                  {group.items.map((subId) => {
                    const subDef = toolRegistry.getTool(subId);
                    if (!subDef) return null;
                    const isSubActive = activeTool === subId;
                    return (
                      <button
                        key={subId}
                        onClick={() => {
                          setActiveTool(subId);
                          setActiveSubMenu(null);
                        }}
                        className={`w-full px-3 py-1.5 flex items-center justify-between text-xs transition ${
                          isSubActive
                            ? 'bg-[#0078d4] text-white font-medium'
                            : 'text-[#e0e0e0] hover:bg-[#333333]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {getIcon(subDef.iconName)}
                          <span>{subDef.name}</span>
                        </div>
                        <span className="text-[10px] text-[#999999] font-mono ml-2">
                          {subDef.shortcut}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Color Swatches & Quick Controls */}
      <div className="flex flex-col items-center gap-1.5 pb-1">
        {/* Reset (D) and Swap (X) Mini Buttons */}
        <div className="flex items-center justify-between w-8 px-0.5">
          <button
            onClick={resetColors}
            title="Reset to Black & White (D)"
            className="text-[9px] text-[#999999] hover:text-[#e0e0e0] p-0.5"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
          <button
            onClick={swapColors}
            title="Swap Foreground and Background (X)"
            className="text-[9px] text-[#999999] hover:text-[#e0e0e0] p-0.5"
          >
            <ArrowUpDown className="w-2.5 h-2.5" />
          </button>
        </div>

        {/* Overlapping Dual Color Swatches */}
        <div className="relative w-7 h-7 select-none">
          {/* Background Color Swatch (Behind) */}
          <div
            className="absolute bottom-0 right-0 w-4.5 h-4.5 rounded-xs border border-[#444444] shadow-xs cursor-pointer"
            style={{ backgroundColor: toolSettings.backgroundColor }}
            title="Background Color"
          >
            <input
              type="color"
              value={toolSettings.backgroundColor}
              onChange={(e) => setToolSettings({ backgroundColor: e.target.value })}
              className="opacity-0 w-full h-full cursor-pointer"
            />
          </div>

          {/* Foreground Color Swatch (Front) */}
          <div
            className="absolute top-0 left-0 w-4.5 h-4.5 rounded-xs border border-[#777777] shadow-sm cursor-pointer z-10"
            style={{ backgroundColor: toolSettings.foregroundColor }}
            title="Foreground Color"
          >
            <input
              type="color"
              value={toolSettings.foregroundColor}
              onChange={(e) => setToolSettings({ foregroundColor: e.target.value })}
              className="opacity-0 w-full h-full cursor-pointer"
            />
          </div>
        </div>
      </div>
    </aside>
  );
};
