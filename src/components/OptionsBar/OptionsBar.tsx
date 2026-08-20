import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { toolRegistry } from '../../engine/ToolRegistry';
import { BlendMode, GradientStyle } from '../../types';
import { AVAILABLE_PATTERNS } from '../../utils/patternUtils';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  RotateCw,
  RotateCcw,
  Check,
  ZoomIn,
  ZoomOut,
  Sliders,
  Sparkles,
  Wind,
  Layers,
  Circle,
  Eye,
  PenTool,
  Droplets,
  Spline,
} from 'lucide-react';

const FONT_FAMILIES = [
  { label: 'Inter (Sans-serif)', value: 'Inter, system-ui, sans-serif' },
  { label: 'Roboto', value: 'Roboto, sans-serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Courier New (Mono)', value: '"Courier New", Courier, monospace' },
  { label: 'Cairo (Arabic / Latin)', value: 'Cairo, sans-serif' },
  { label: 'Amiri (Traditional)', value: 'Amiri, serif' },
];

const BLEND_MODES: { label: string; value: BlendMode }[] = [
  { label: 'Normal', value: 'normal' },
  { label: 'Dissolve', value: 'dissolve' },
  { label: 'Behind', value: 'behind' },
  { label: 'Clear', value: 'clear' },
  { label: 'Darken', value: 'darken' },
  { label: 'Multiply', value: 'multiply' },
  { label: 'Color Burn', value: 'color-burn' },
  { label: 'Lighten', value: 'lighten' },
  { label: 'Screen', value: 'screen' },
  { label: 'Color Dodge', value: 'color-dodge' },
  { label: 'Overlay', value: 'overlay' },
  { label: 'Soft Light', value: 'soft-light' },
  { label: 'Hard Light', value: 'hard-light' },
  { label: 'Difference', value: 'difference' },
  { label: 'Exclusion', value: 'exclusion' },
  { label: 'Hue', value: 'hue' },
  { label: 'Saturation', value: 'saturation' },
  { label: 'Color', value: 'color' },
  { label: 'Luminosity', value: 'luminosity' },
];

export const OptionsBar: React.FC = () => {
  const {
    activeTool,
    toolSettings,
    setToolSettings,
    viewport,
    setZoom,
    resetView,
    clearSelection,
    invertSelection,
    activeLayerId,
    layers,
    updateLayer,
    setActiveTool,
    setActiveRightTab,
  } = useEditorStore();

  const toolDef = toolRegistry.getTool(activeTool);
  const activeLayer = layers.find((l) => l.id === activeLayerId);

  const isPaintingTool = [
    'brush',
    'pencil',
    'color-replace',
    'mixer-brush',
    'eraser',
    'background-eraser',
    'magic-eraser',
    'pattern-stamp',
    'history-brush',
    'art-history-brush',
  ].includes(activeTool);

  return (
    <div className="h-9 bg-[#1e1e1e] border-b border-[#333333] flex items-center px-3 text-[11px] text-[#999999] gap-3.5 overflow-x-auto select-none shrink-0 scrollbar-none">
      {/* Current Tool Indicator */}
      <div className="flex items-center gap-1.5 font-medium text-[#e0e0e0] shrink-0 border-r border-[#333333] pr-3">
        <span className="text-[#0078d4] font-mono text-[11px]">[{toolDef?.shortcut}]</span>
        <span className="truncate max-w-[120px]">{toolDef?.name || 'Tool'}</span>
      </div>

      {/* Button to open Advanced Brush Settings panel for all painting tools */}
      {isPaintingTool && (
        <button
          onClick={() => setActiveRightTab('brush-settings')}
          className="flex items-center gap-1 px-2 py-1 bg-[#282828] hover:bg-[#333333] border border-[#444444] rounded text-[#e0e0e0] text-[11px] font-medium transition shrink-0"
          title="Toggle Advanced Brush Settings Panel (F5)"
        >
          <Sliders className="w-3.5 h-3.5 text-[#0078d4]" />
          <span>Brush Settings</span>
        </button>
      )}

      {/* 1. PAINTING SUITE COMMON CONTROLS */}
      {isPaintingTool && (
        <div className="flex items-center gap-3 shrink-0">
          {/* Size */}
          {activeTool !== 'magic-eraser' && (
            <div className="flex items-center gap-1.5">
              <span className="text-[#999999]">Size:</span>
              <input
                type="range"
                min="1"
                max="250"
                value={toolSettings.brushSize}
                onChange={(e) => setToolSettings({ brushSize: Number(e.target.value) })}
                className="w-16 accent-[#0078d4] h-1 bg-[#2a2a2a] rounded cursor-pointer"
              />
              <span className="font-mono w-7 text-right text-[#e0e0e0]">{toolSettings.brushSize}px</span>
            </div>
          )}

          {/* Hardness */}
          {activeTool !== 'pencil' && activeTool !== 'magic-eraser' && activeTool !== 'pattern-stamp' && (
            <div className="flex items-center gap-1.5">
              <span className="text-[#999999]">Hardness:</span>
              <input
                type="range"
                min="0"
                max="100"
                value={toolSettings.brushHardness}
                onChange={(e) => setToolSettings({ brushHardness: Number(e.target.value) })}
                className="w-14 accent-[#0078d4] h-1 bg-[#2a2a2a] rounded cursor-pointer"
              />
              <span className="font-mono w-7 text-right text-[#e0e0e0]">{toolSettings.brushHardness}%</span>
            </div>
          )}

          {/* Opacity */}
          {activeTool !== 'magic-eraser' && (
            <div className="flex items-center gap-1.5">
              <span className="text-[#999999]">Opacity:</span>
              <input
                type="range"
                min="1"
                max="100"
                value={toolSettings.brushOpacity}
                onChange={(e) => setToolSettings({ brushOpacity: Number(e.target.value) })}
                className="w-14 accent-[#0078d4] h-1 bg-[#2a2a2a] rounded cursor-pointer"
              />
              <span className="font-mono w-7 text-right text-[#e0e0e0]">{toolSettings.brushOpacity}%</span>
            </div>
          )}

          {/* Flow */}
          {(activeTool === 'brush' || activeTool === 'mixer-brush' || activeTool === 'pattern-stamp') && (
            <div className="flex items-center gap-1.5">
              <span className="text-[#999999]">Flow:</span>
              <input
                type="range"
                min="1"
                max="100"
                value={toolSettings.brushFlow}
                onChange={(e) => setToolSettings({ brushFlow: Number(e.target.value) })}
                className="w-14 accent-[#0078d4] h-1 bg-[#2a2a2a] rounded cursor-pointer"
              />
              <span className="font-mono w-7 text-right text-[#e0e0e0]">{toolSettings.brushFlow}%</span>
            </div>
          )}

          {/* Blend Mode selector */}
          {(activeTool === 'brush' || activeTool === 'pencil' || activeTool === 'pattern-stamp') && (
            <div className="flex items-center gap-1.5 border-l border-[#333333] pl-2.5">
              <span className="text-[#999999]">Mode:</span>
              <select
                value={toolSettings.brushBlendMode}
                onChange={(e) => setToolSettings({ brushBlendMode: e.target.value as BlendMode })}
                className="bg-[#2a2a2a] border border-[#333333] rounded px-1.5 py-0.5 text-xs text-[#e0e0e0] focus:outline-hidden"
              >
                {BLEND_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Airbrush Mode toggle */}
          {activeTool === 'brush' && (
            <button
              onClick={() => setToolSettings({ airbrushMode: !toolSettings.airbrushMode })}
              className={`p-1 rounded border transition ${
                toolSettings.airbrushMode
                  ? 'bg-[#0078d4] border-[#0078d4] text-white'
                  : 'bg-[#252525] border-[#333333] text-[#999999] hover:text-[#e0e0e0]'
              }`}
              title="Airbrush Mode (Continuous Flow Spray)"
            >
              <Wind className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Pressure Sensitivity Controls */}
          <div className="flex items-center gap-1 border-l border-[#333333] pl-2.5">
            <button
              onClick={() => setToolSettings({ pressureSizeEnabled: !toolSettings.pressureSizeEnabled })}
              className={`p-1 rounded border transition ${
                toolSettings.pressureSizeEnabled
                  ? 'bg-[#0078d4] border-[#0078d4] text-white'
                  : 'bg-[#252525] border-[#333333] text-[#999999] hover:text-[#e0e0e0]'
              }`}
              title="Stylus Pressure for Size Dynamics"
            >
              <PenTool className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setToolSettings({ pressureOpacityEnabled: !toolSettings.pressureOpacityEnabled })}
              className={`p-1 rounded border transition ${
                toolSettings.pressureOpacityEnabled
                  ? 'bg-[#0078d4] border-[#0078d4] text-white'
                  : 'bg-[#252525] border-[#333333] text-[#999999] hover:text-[#e0e0e0]'
              }`}
              title="Stylus Pressure for Opacity Dynamics"
            >
              <Droplets className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Smoothing */}
          <div className="flex items-center gap-1.5 border-l border-[#333333] pl-2.5">
            <span className="text-[#999999]">Smoothing:</span>
            <input
              type="range"
              min="0"
              max="100"
              value={toolSettings.brushSmoothing ? toolSettings.brushSmoothingFactor : 0}
              onChange={(e) => {
                const val = Number(e.target.value);
                setToolSettings({
                  brushSmoothing: val > 0,
                  brushSmoothingFactor: val,
                });
              }}
              className="w-14 accent-[#0078d4] h-1 bg-[#2a2a2a] rounded cursor-pointer"
            />
            <span className="font-mono w-7 text-right text-[#e0e0e0]">
              {toolSettings.brushSmoothing ? `${toolSettings.brushSmoothingFactor}%` : '0%'}
            </span>
          </div>

          {/* Symmetry Painting Selector */}
          <div className="flex items-center gap-1.5 border-l border-[#333333] pl-2.5">
            <Spline className="w-3.5 h-3.5 text-[#0078d4]" />
            <span className="text-[#999999]">Symmetry:</span>
            <select
              value={toolSettings.symmetry.mode}
              onChange={(e) =>
                setToolSettings({
                  symmetry: {
                    ...toolSettings.symmetry,
                    mode: e.target.value as any,
                  },
                })
              }
              className="bg-[#2a2a2a] border border-[#333333] rounded px-1.5 py-0.5 text-xs text-[#e0e0e0] focus:outline-hidden"
            >
              <option value="none">Off</option>
              <option value="vertical">Vertical (2x)</option>
              <option value="horizontal">Horizontal (2x)</option>
              <option value="dual">Dual Axis (4x)</option>
              <option value="radial">Radial (8x)</option>
              <option value="mandala">Mandala (16x)</option>
            </select>
          </div>
        </div>
      )}

      {/* 2. MIXER BRUSH SPECIALIZED CONTROLS */}
      {activeTool === 'mixer-brush' && (
        <div className="flex items-center gap-2.5 border-l border-[#333333] pl-2.5 shrink-0">
          <div className="flex items-center gap-1">
            <span className="text-[#999999]">Wet:</span>
            <input
              type="range"
              min="0"
              max="100"
              value={toolSettings.mixerBrush.wet}
              onChange={(e) =>
                setToolSettings({
                  mixerBrush: { ...toolSettings.mixerBrush, wet: Number(e.target.value) },
                })
              }
              className="w-12 accent-[#0078d4] h-1 bg-[#2a2a2a] rounded cursor-pointer"
            />
            <span className="font-mono text-[#e0e0e0]">{toolSettings.mixerBrush.wet}%</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[#999999]">Mix:</span>
            <input
              type="range"
              min="0"
              max="100"
              value={toolSettings.mixerBrush.mix}
              onChange={(e) =>
                setToolSettings({
                  mixerBrush: { ...toolSettings.mixerBrush, mix: Number(e.target.value) },
                })
              }
              className="w-12 accent-[#0078d4] h-1 bg-[#2a2a2a] rounded cursor-pointer"
            />
            <span className="font-mono text-[#e0e0e0]">{toolSettings.mixerBrush.mix}%</span>
          </div>
        </div>
      )}

      {/* 3. PATTERN STAMP CONTROLS */}
      {activeTool === 'pattern-stamp' && (
        <div className="flex items-center gap-2.5 border-l border-[#333333] pl-2.5 shrink-0">
          <span className="text-[#999999]">Pattern:</span>
          <select
            value={toolSettings.patternStamp.patternId}
            onChange={(e) =>
              setToolSettings({
                patternStamp: { ...toolSettings.patternStamp, patternId: e.target.value },
              })
            }
            className="bg-[#2a2a2a] border border-[#333333] rounded px-1.5 py-0.5 text-xs text-[#e0e0e0] focus:outline-hidden"
          >
            {AVAILABLE_PATTERNS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.nameAr})
              </option>
            ))}
          </select>

          <span className="text-[#999999] ml-1">Scale:</span>
          <input
            type="number"
            min="10"
            max="500"
            value={toolSettings.patternStamp.scale}
            onChange={(e) =>
              setToolSettings({
                patternStamp: { ...toolSettings.patternStamp, scale: Number(e.target.value) },
              })
            }
            className="w-12 bg-[#2a2a2a] border border-[#333333] rounded px-1 text-center font-mono text-[#e0e0e0]"
          />
          <span className="text-[#999999]">%</span>
        </div>
      )}

      {/* 4. ART HISTORY BRUSH CONTROLS */}
      {activeTool === 'art-history-brush' && (
        <div className="flex items-center gap-2.5 border-l border-[#333333] pl-2.5 shrink-0">
          <span className="text-[#999999]">Style:</span>
          <select
            value={toolSettings.artHistory.style}
            onChange={(e) =>
              setToolSettings({
                artHistory: { ...toolSettings.artHistory, style: e.target.value as any },
              })
            }
            className="bg-[#2a2a2a] border border-[#333333] rounded px-1.5 py-0.5 text-xs text-[#e0e0e0] focus:outline-hidden"
          >
            <option value="tight-short">Tight Short</option>
            <option value="tight-medium">Tight Medium</option>
            <option value="tight-long">Tight Long</option>
            <option value="loose-medium">Loose Medium</option>
            <option value="loose-long">Loose Long</option>
            <option value="dab">Dab</option>
            <option value="curl">Curl Swirl</option>
          </select>

          <span className="text-[#999999] ml-1">Area:</span>
          <input
            type="number"
            min="5"
            max="200"
            value={toolSettings.artHistory.area}
            onChange={(e) =>
              setToolSettings({
                artHistory: { ...toolSettings.artHistory, area: Number(e.target.value) },
              })
            }
            className="w-12 bg-[#2a2a2a] border border-[#333333] rounded px-1 text-center font-mono text-[#e0e0e0]"
          />
          <span className="text-[#999999]">px</span>
        </div>
      )}

      {/* 5. BACKGROUND ERASER & MAGIC ERASER CONTROLS */}
      {(activeTool === 'background-eraser' || activeTool === 'magic-eraser') && (
        <div className="flex items-center gap-3 border-l border-[#333333] pl-2.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[#999999]">Tolerance:</span>
            <input
              type="range"
              min="1"
              max="150"
              value={
                activeTool === 'background-eraser'
                  ? toolSettings.backgroundEraserTolerance
                  : toolSettings.magicEraserTolerance
              }
              onChange={(e) => {
                const tol = Number(e.target.value);
                if (activeTool === 'background-eraser') {
                  setToolSettings({ backgroundEraserTolerance: tol });
                } else {
                  setToolSettings({ magicEraserTolerance: tol });
                }
              }}
              className="w-16 accent-[#0078d4] h-1 bg-[#2a2a2a] rounded cursor-pointer"
            />
            <span className="font-mono w-6 text-[#e0e0e0]">
              {activeTool === 'background-eraser'
                ? toolSettings.backgroundEraserTolerance
                : toolSettings.magicEraserTolerance}
            </span>
          </div>

          {activeTool === 'magic-eraser' && (
            <label className="flex items-center gap-1.5 cursor-pointer text-[#e0e0e0]">
              <input
                type="checkbox"
                checked={toolSettings.magicEraserContiguous}
                onChange={(e) => setToolSettings({ magicEraserContiguous: e.target.checked })}
                className="accent-[#0078d4] rounded"
              />
              <span>Contiguous</span>
            </label>
          )}
        </div>
      )}

      {/* 6. GRADIENT & PAINT BUCKET CONTROLS */}
      {(activeTool === 'bucket' || activeTool === 'gradient') && (
        <div className="flex items-center gap-3 shrink-0">
          {activeTool === 'bucket' && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-[#999999]">Tolerance:</span>
                <input
                  type="range"
                  min="0"
                  max="255"
                  value={toolSettings.tolerance}
                  onChange={(e) => setToolSettings({ tolerance: Number(e.target.value) })}
                  className="w-20 accent-[#0078d4] h-1 bg-[#2a2a2a] rounded cursor-pointer"
                />
                <span className="font-mono w-6 text-[#e0e0e0]">{toolSettings.tolerance}</span>
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer text-[#e0e0e0]">
                <input
                  type="checkbox"
                  checked={toolSettings.contiguous}
                  onChange={(e) => setToolSettings({ contiguous: e.target.checked })}
                  className="accent-[#0078d4] rounded"
                />
                <span>Contiguous</span>
              </label>
            </>
          )}

          {activeTool === 'gradient' && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-0.5 bg-[#252525] p-0.5 rounded border border-[#333333]">
                {(['linear', 'radial', 'angle', 'reflected', 'diamond'] as GradientStyle[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => setToolSettings({ gradientType: type })}
                    className={`px-2 py-0.5 rounded text-[10px] capitalize font-medium transition ${
                      toolSettings.gradientType === type
                        ? 'bg-[#0078d4] text-white'
                        : 'text-[#999999] hover:text-[#e0e0e0]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div
                className="w-20 h-4.5 rounded border border-[#444444] shadow-inner"
                style={{
                  background: `linear-gradient(to right, ${toolSettings.foregroundColor}, ${toolSettings.backgroundColor})`,
                }}
              />

              <label className="flex items-center gap-1 cursor-pointer text-[#e0e0e0]">
                <input
                  type="checkbox"
                  checked={toolSettings.gradientReverse}
                  onChange={(e) => setToolSettings({ gradientReverse: e.target.checked })}
                  className="accent-[#0078d4] rounded"
                />
                <span>Reverse</span>
              </label>
            </div>
          )}
        </div>
      )}

      {/* 7. SELECTION TOOLS */}
      {(activeTool === 'marquee-rect' ||
        activeTool === 'marquee-ellipse' ||
        activeTool === 'lasso' ||
        activeTool === 'polygonal-lasso' ||
        activeTool === 'magic-wand' ||
        activeTool === 'quick-select') && (
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[#999999]">Feather:</span>
            <input
              type="number"
              min="0"
              max="100"
              value={toolSettings.feather}
              onChange={(e) => setToolSettings({ feather: Math.max(0, Number(e.target.value)) })}
              className="w-12 bg-[#2a2a2a] border border-[#333333] rounded px-1.5 py-0.5 text-center font-mono text-[#e0e0e0]"
            />
            <span className="text-[#999999]">px</span>
          </div>

          <div className="flex items-center gap-1.5 border-l border-[#333333] pl-3">
            <button
              type="button"
              onClick={() => clearSelection(true)}
              className="px-2 py-0.5 bg-[#2a2a2a] hover:bg-[#333333] rounded border border-[#333333] text-[#e0e0e0] text-[11px] transition"
            >
              Deselect (Ctrl+D)
            </button>
            <button
              type="button"
              onClick={() => invertSelection()}
              className="px-2 py-0.5 bg-[#2a2a2a] hover:bg-[#333333] rounded border border-[#333333] text-[#e0e0e0] text-[11px] transition"
            >
              Invert
            </button>
          </div>
        </div>
      )}

      {/* 8. TYPE TOOL */}
      {activeTool === 'text' && (
        <div className="flex items-center gap-3 shrink-0">
          <select
            value={activeLayer?.fontFamily || toolSettings.fontFamily}
            onChange={(e) => {
              const font = e.target.value;
              setToolSettings({ fontFamily: font });
              if (activeLayer && activeLayer.type === 'text') {
                updateLayer(activeLayer.id, { fontFamily: font }, true, 'Change Font Family');
              }
            }}
            className="bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs text-[#e0e0e0] focus:outline-hidden"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1">
            <input
              type="number"
              min="8"
              max="288"
              value={activeLayer?.fontSize || toolSettings.fontSize}
              onChange={(e) => {
                const sz = Number(e.target.value);
                setToolSettings({ fontSize: sz });
                if (activeLayer && activeLayer.type === 'text') {
                  updateLayer(activeLayer.id, { fontSize: sz }, true, 'Change Font Size');
                }
              }}
              className="w-14 bg-[#2a2a2a] border border-[#333333] rounded px-1.5 py-0.5 text-center font-mono text-[#e0e0e0]"
            />
            <span className="text-[#999999]">pt</span>
          </div>

          <div className="flex items-center gap-0.5 bg-[#252525] p-0.5 rounded border border-[#333333]">
            {(['left', 'center', 'right'] as const).map((align) => {
              const currentAlign = activeLayer?.textAlign || toolSettings.textAlign;
              const isSelected = currentAlign === align;
              return (
                <button
                  key={align}
                  onClick={() => {
                    setToolSettings({ textAlign: align });
                    if (activeLayer && activeLayer.type === 'text') {
                      updateLayer(activeLayer.id, { textAlign: align }, true, 'Align Text');
                    }
                  }}
                  className={`p-1 rounded transition ${
                    isSelected ? 'bg-[#0078d4] text-white' : 'text-[#999999] hover:text-[#e0e0e0]'
                  }`}
                >
                  {align === 'left' && <AlignLeft className="w-3.5 h-3.5" />}
                  {align === 'center' && <AlignCenter className="w-3.5 h-3.5" />}
                  {align === 'right' && <AlignRight className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 border-l border-[#333333] pl-3">
            <span className="text-[#999999]">Color:</span>
            <input
              type="color"
              value={activeLayer?.textColor || toolSettings.foregroundColor}
              onChange={(e) => {
                const color = e.target.value;
                setToolSettings({ foregroundColor: color });
                if (activeLayer && activeLayer.type === 'text') {
                  updateLayer(activeLayer.id, { textColor: color }, true, 'Change Text Color');
                }
              }}
              className="w-5 h-5 rounded border border-[#444444] cursor-pointer bg-transparent"
            />
          </div>
        </div>
      )}

      {/* 9. TRANSFORM CONTROLS */}
      {activeTool === 'transform' && activeLayer && (
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 bg-[#252525] p-0.5 rounded border border-[#333333]">
            <button
              onClick={() => {
                const newRot = ((activeLayer.rotation || 0) + 90) % 360;
                updateLayer(activeLayer.id, { rotation: newRot }, true, 'Rotate 90° CW');
              }}
              className="p-1 text-[#e0e0e0] hover:text-white rounded hover:bg-[#333333] transition"
              title="Rotate 90° Clockwise"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                const newRot = ((activeLayer.rotation || 0) - 90 + 360) % 360;
                updateLayer(activeLayer.id, { rotation: newRot }, true, 'Rotate 90° CCW');
              }}
              className="p-1 text-[#e0e0e0] hover:text-white rounded hover:bg-[#333333] transition"
              title="Rotate 90° Counter-Clockwise"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 border-l border-[#333333] pl-3">
            <button
              onClick={() => setActiveTool('select')}
              className="flex items-center gap-1 px-2.5 py-0.5 bg-[#0078d4] hover:bg-[#006cb8] text-white rounded font-medium text-[11px] transition"
            >
              <Check className="w-3.5 h-3.5" /> Done
            </button>
          </div>
        </div>
      )}

      {/* 10. ZOOM & VIEWPORT */}
      {activeTool === 'zoom' && (
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setZoom(viewport.zoom * 1.25)}
            className="flex items-center gap-1 px-2 py-0.5 bg-[#2a2a2a] hover:bg-[#333333] rounded border border-[#333333] text-[#e0e0e0]"
          >
            <ZoomIn className="w-3.5 h-3.5" /> Zoom In (+)
          </button>
          <button
            onClick={() => setZoom(viewport.zoom * 0.8)}
            className="flex items-center gap-1 px-2 py-0.5 bg-[#2a2a2a] hover:bg-[#333333] rounded border border-[#333333] text-[#e0e0e0]"
          >
            <ZoomOut className="w-3.5 h-3.5" /> Zoom Out (-)
          </button>
          <button
            onClick={() => resetView()}
            className="px-2 py-0.5 bg-[#2a2a2a] hover:bg-[#333333] rounded border border-[#333333] text-[#e0e0e0]"
          >
            100% (Ctrl+1)
          </button>
          <span className="font-mono text-[#0078d4] font-semibold ml-2">
            {Math.round(viewport.zoom * 100)}%
          </span>
        </div>
      )}
    </div>
  );
};
