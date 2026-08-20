import React, { useEffect, useRef, useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { BrushTipType, BlendMode } from '../../types';
import {
  Paintbrush,
  Sliders,
  Sparkles,
  Wind,
  RotateCw,
  Compass,
  Eye,
  Layers,
  Circle,
  PenTool,
  Droplets,
  Spline,
  RefreshCw,
  Plus,
} from 'lucide-react';

const TIP_TYPES: { type: BrushTipType; label: string; labelAr: string }[] = [
  { type: 'round', label: 'Round Tip', labelAr: 'دائري ناعم/حاد' },
  { type: 'bristle', label: 'Flat Bristle', labelAr: 'شعيرات مسطحة' },
  { type: 'calligraphy', label: 'Calligraphy Nib', labelAr: 'ريشة خط عربي' },
  { type: 'fan', label: 'Fan Brush', labelAr: 'فرشاة مروحة' },
  { type: 'chalk', label: 'Chalk Grain', labelAr: 'طباشير' },
  { type: 'charcoal', label: 'Rough Charcoal', labelAr: 'فحم طبيعي' },
  { type: 'pencil-2b', label: 'Graphite Pencil', labelAr: 'قلم رصاص 2B' },
  { type: 'splatter', label: 'Splatter Particles', labelAr: 'رذاذ تطاير' },
  { type: 'grass', label: 'Grass & Foliage', labelAr: 'حشائش ونباتات' },
  { type: 'star', label: 'Star Sparkle', labelAr: 'نجوم مضيئة' },
  { type: 'watercolor-wash', label: 'Watercolor Wash', labelAr: 'ألوان مائية' },
];

export const BrushSettingsPanel: React.FC = () => {
  const { toolSettings, setToolSettings, setActiveRightTab } = useEditorStore();
  const [activeSection, setActiveSection] = useState<
    'tip' | 'shape' | 'scatter' | 'dual' | 'color' | 'transfer' | 'pose' | 'symmetry'
  >('tip');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Render live stroke preview canvas whenever any setting changes
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background gradient for stroke preview
    const bgGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bgGrad.addColorStop(0, '#181818');
    bgGrad.addColorStop(1, '#202020');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Draw S-curve stroke preview representing the current brush settings
    const points: { x: number; y: number; pressure: number }[] = [];
    const width = canvas.width;
    const height = canvas.height;

    for (let t = 0.05; t <= 0.95; t += 0.015) {
      const x = t * width;
      const y = height / 2 + Math.sin(t * Math.PI * 2.5) * (height * 0.28);
      const pressure = Math.sin(t * Math.PI); // Pressure ramp up and down
      points.push({ x, y, pressure });
    }

    const tip = toolSettings.brushTip;
    const shape = toolSettings.shapeDynamics;
    const scatter = toolSettings.scattering;
    const transfer = toolSettings.transfer;
    const colorDyn = toolSettings.colorDynamics;

    const baseSize = Math.min(60, tip.size || 24);
    const spacingPercent = Math.max(10, tip.spacing || 25) / 100;
    const stepDist = Math.max(2, baseSize * spacingPercent);

    let lastX = points[0].x;
    let lastY = points[0].y;

    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      const dist = Math.hypot(p.x - lastX, p.y - lastY);

      if (dist >= stepDist) {
        // Calculate size for dab
        let sz = baseSize;
        if (toolSettings.pressureSizeEnabled || (shape.enabled && shape.control === 'pen-pressure')) {
          const minDia = (shape.minDiameter || 10) / 100;
          sz *= minDia + (1 - minDia) * p.pressure;
        }

        // Opacity
        let op = (toolSettings.brushOpacity / 100) * (toolSettings.brushFlow / 100);
        if (toolSettings.pressureOpacityEnabled || (transfer.enabled && transfer.opacityControl === 'pen-pressure')) {
          op *= Math.max(0.1, p.pressure);
        }

        // Angle
        let ang = (tip.angle || 0) * (Math.PI / 180);
        if (shape.enabled && shape.brushFollowDirection) {
          ang += Math.atan2(p.y - lastY, p.x - lastX);
        }

        // Roundness
        const roundness = Math.max(0.1, (tip.roundness || 100) / 100);

        // Scatter
        let dabX = p.x;
        let dabY = p.y;
        if (scatter.enabled && scatter.scatter > 0) {
          const sDist = (scatter.scatter / 100) * sz;
          dabY += (Math.random() * 2 - 1) * sDist;
        }

        ctx.save();
        ctx.translate(dabX, dabY);
        ctx.rotate(ang);
        ctx.scale(1, roundness);

        // Render tip
        const rad = Math.max(1, sz / 2);
        const hard = (tip.hardness || 80) / 100;

        if (tip.tipType === 'calligraphy') {
          ctx.fillStyle = `rgba(220, 220, 220, ${op})`;
          ctx.fillRect(-rad, -rad * 0.2, rad * 2, rad * 0.4);
        } else if (tip.tipType === 'splatter' || tip.tipType === 'chalk' || tip.tipType === 'pencil-2b') {
          ctx.fillStyle = `rgba(220, 220, 220, ${op * 0.7})`;
          for (let sp = 0; sp < 4; sp++) {
            const rx = (Math.random() * 2 - 1) * rad;
            const ry = (Math.random() * 2 - 1) * rad;
            ctx.beginPath();
            ctx.arc(rx, ry, Math.max(1, rad * 0.2), 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          const grad = ctx.createRadialGradient(0, 0, rad * hard, 0, 0, rad);
          grad.addColorStop(0, `rgba(240, 240, 240, ${op})`);
          if (toolSettings.wetEdges) {
            grad.addColorStop(0.85, `rgba(255, 255, 255, ${Math.min(1, op * 1.3)})`);
          }
          grad.addColorStop(1, 'rgba(240, 240, 240, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, rad, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        lastX = p.x;
        lastY = p.y;
      }
    }
  }, [toolSettings]);

  const updateTip = (updates: Partial<typeof toolSettings.brushTip>) => {
    setToolSettings({
      brushTip: { ...toolSettings.brushTip, ...updates },
      ...(updates.size ? { brushSize: updates.size } : {}),
      ...(updates.hardness !== undefined ? { brushHardness: updates.hardness } : {}),
    });
  };

  const updateShape = (updates: Partial<typeof toolSettings.shapeDynamics>) => {
    setToolSettings({
      shapeDynamics: { ...toolSettings.shapeDynamics, ...updates },
    });
  };

  const updateScatter = (updates: Partial<typeof toolSettings.scattering>) => {
    setToolSettings({
      scattering: { ...toolSettings.scattering, ...updates },
    });
  };

  const updateColorDyn = (updates: Partial<typeof toolSettings.colorDynamics>) => {
    setToolSettings({
      colorDynamics: { ...toolSettings.colorDynamics, ...updates },
    });
  };

  const updateTransfer = (updates: Partial<typeof toolSettings.transfer>) => {
    setToolSettings({
      transfer: { ...toolSettings.transfer, ...updates },
    });
  };

  const updateDual = (updates: Partial<typeof toolSettings.dualBrush>) => {
    setToolSettings({
      dualBrush: { ...toolSettings.dualBrush, ...updates },
    });
  };

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-[#e0e0e0] select-none text-xs">
      {/* Header */}
      <div className="p-3 border-b border-[#333333] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Paintbrush className="w-4 h-4 text-[#0078d4]" />
          <span className="font-semibold text-sm">Brush Settings</span>
        </div>
        <button
          onClick={() => setActiveRightTab('brush-presets')}
          className="px-2 py-0.5 bg-[#2a2a2a] hover:bg-[#333333] border border-[#444444] rounded text-[11px] text-[#0078d4] font-medium transition"
        >
          Presets Library
        </button>
      </div>

      {/* Main Content: Left Nav Tabs + Right Details */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Vertical Section List */}
        <div className="w-36 bg-[#181818] border-r border-[#333333] flex flex-col py-1 overflow-y-auto shrink-0">
          <button
            onClick={() => setActiveSection('tip')}
            className={`px-3 py-2 flex items-center justify-between text-left transition ${
              activeSection === 'tip'
                ? 'bg-[#2a2a2a] text-white font-medium border-l-2 border-[#0078d4]'
                : 'text-[#999999] hover:bg-[#202020] hover:text-[#e0e0e0]'
            }`}
          >
            <span>Brush Tip Shape</span>
          </button>

          {/* Shape Dynamics */}
          <div
            className={`flex items-center justify-between px-3 py-1.5 transition ${
              activeSection === 'shape' ? 'bg-[#2a2a2a] border-l-2 border-[#0078d4]' : 'hover:bg-[#202020]'
            }`}
          >
            <button
              onClick={() => setActiveSection('shape')}
              className={`flex-1 text-left ${activeSection === 'shape' ? 'text-white font-medium' : 'text-[#999999]'}`}
            >
              Shape Dynamics
            </button>
            <input
              type="checkbox"
              checked={toolSettings.shapeDynamics.enabled}
              onChange={(e) => updateShape({ enabled: e.target.checked })}
              className="accent-[#0078d4] rounded"
            />
          </div>

          {/* Scattering */}
          <div
            className={`flex items-center justify-between px-3 py-1.5 transition ${
              activeSection === 'scatter' ? 'bg-[#2a2a2a] border-l-2 border-[#0078d4]' : 'hover:bg-[#202020]'
            }`}
          >
            <button
              onClick={() => setActiveSection('scatter')}
              className={`flex-1 text-left ${activeSection === 'scatter' ? 'text-white font-medium' : 'text-[#999999]'}`}
            >
              Scattering
            </button>
            <input
              type="checkbox"
              checked={toolSettings.scattering.enabled}
              onChange={(e) => updateScatter({ enabled: e.target.checked })}
              className="accent-[#0078d4] rounded"
            />
          </div>

          {/* Dual Brush */}
          <div
            className={`flex items-center justify-between px-3 py-1.5 transition ${
              activeSection === 'dual' ? 'bg-[#2a2a2a] border-l-2 border-[#0078d4]' : 'hover:bg-[#202020]'
            }`}
          >
            <button
              onClick={() => setActiveSection('dual')}
              className={`flex-1 text-left ${activeSection === 'dual' ? 'text-white font-medium' : 'text-[#999999]'}`}
            >
              Dual Brush
            </button>
            <input
              type="checkbox"
              checked={toolSettings.dualBrush.enabled}
              onChange={(e) => updateDual({ enabled: e.target.checked })}
              className="accent-[#0078d4] rounded"
            />
          </div>

          {/* Color Dynamics */}
          <div
            className={`flex items-center justify-between px-3 py-1.5 transition ${
              activeSection === 'color' ? 'bg-[#2a2a2a] border-l-2 border-[#0078d4]' : 'hover:bg-[#202020]'
            }`}
          >
            <button
              onClick={() => setActiveSection('color')}
              className={`flex-1 text-left ${activeSection === 'color' ? 'text-white font-medium' : 'text-[#999999]'}`}
            >
              Color Dynamics
            </button>
            <input
              type="checkbox"
              checked={toolSettings.colorDynamics.enabled}
              onChange={(e) => updateColorDyn({ enabled: e.target.checked })}
              className="accent-[#0078d4] rounded"
            />
          </div>

          {/* Transfer */}
          <div
            className={`flex items-center justify-between px-3 py-1.5 transition ${
              activeSection === 'transfer' ? 'bg-[#2a2a2a] border-l-2 border-[#0078d4]' : 'hover:bg-[#202020]'
            }`}
          >
            <button
              onClick={() => setActiveSection('transfer')}
              className={`flex-1 text-left ${activeSection === 'transfer' ? 'text-white font-medium' : 'text-[#999999]'}`}
            >
              Transfer
            </button>
            <input
              type="checkbox"
              checked={toolSettings.transfer.enabled}
              onChange={(e) => updateTransfer({ enabled: e.target.checked })}
              className="accent-[#0078d4] rounded"
            />
          </div>

          {/* Symmetry */}
          <button
            onClick={() => setActiveSection('symmetry')}
            className={`px-3 py-2 flex items-center justify-between text-left transition ${
              activeSection === 'symmetry'
                ? 'bg-[#2a2a2a] text-white font-medium border-l-2 border-[#0078d4]'
                : 'text-[#999999] hover:bg-[#202020]'
            }`}
          >
            <span>Symmetry Painting</span>
          </button>

          {/* Global Options */}
          <div className="mt-3 px-3 pt-2 border-t border-[#333333] flex flex-col gap-2">
            <label className="flex items-center justify-between cursor-pointer text-[#999999] hover:text-[#e0e0e0]">
              <span>Noise</span>
              <input
                type="checkbox"
                checked={toolSettings.noise}
                onChange={(e) => setToolSettings({ noise: e.target.checked })}
                className="accent-[#0078d4] rounded"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer text-[#999999] hover:text-[#e0e0e0]">
              <span>Wet Edges</span>
              <input
                type="checkbox"
                checked={toolSettings.wetEdges}
                onChange={(e) => setToolSettings({ wetEdges: e.target.checked })}
                className="accent-[#0078d4] rounded"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer text-[#999999] hover:text-[#e0e0e0]">
              <span>Airbrush Mode</span>
              <input
                type="checkbox"
                checked={toolSettings.airbrushMode}
                onChange={(e) => setToolSettings({ airbrushMode: e.target.checked })}
                className="accent-[#0078d4] rounded"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer text-[#999999] hover:text-[#e0e0e0]">
              <span>Smoothing</span>
              <input
                type="checkbox"
                checked={toolSettings.brushSmoothing}
                onChange={(e) => setToolSettings({ brushSmoothing: e.target.checked })}
                className="accent-[#0078d4] rounded"
              />
            </label>
          </div>
        </div>

        {/* Right Section Details */}
        <div className="flex-1 p-3.5 overflow-y-auto space-y-4 text-[11px]">
          {/* SECTION 1: BRUSH TIP SHAPE */}
          {activeSection === 'tip' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[#999999] mb-1.5">Brush Tip Archetype:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {TIP_TYPES.map((t) => (
                    <button
                      key={t.type}
                      onClick={() => updateTip({ tipType: t.type })}
                      className={`px-2.5 py-1.5 rounded border text-left flex flex-col transition ${
                        toolSettings.brushTip.tipType === t.type
                          ? 'bg-[#0078d4] border-[#0078d4] text-white font-medium'
                          : 'bg-[#252525] border-[#333333] text-[#cccccc] hover:bg-[#2e2e2e]'
                      }`}
                    >
                      <span className="font-semibold text-xs">{t.label}</span>
                      <span className="text-[10px] opacity-80">{t.labelAr}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Size:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.brushTip.size} px</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="300"
                  value={toolSettings.brushTip.size}
                  onChange={(e) => updateTip({ size: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>

              {/* Angle & Roundness */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[#999999]">
                    <span>Angle:</span>
                    <span className="font-mono text-[#e0e0e0]">{toolSettings.brushTip.angle}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={toolSettings.brushTip.angle}
                    onChange={(e) => updateTip({ angle: Number(e.target.value) })}
                    className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[#999999]">
                    <span>Roundness:</span>
                    <span className="font-mono text-[#e0e0e0]">{toolSettings.brushTip.roundness}%</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={toolSettings.brushTip.roundness}
                    onChange={(e) => updateTip({ roundness: Number(e.target.value) })}
                    className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                  />
                </div>
              </div>

              {/* Hardness */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Hardness:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.brushTip.hardness}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.brushTip.hardness}
                  onChange={(e) => updateTip({ hardness: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>

              {/* Spacing */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Spacing:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.brushTip.spacing}%</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="200"
                  value={toolSettings.brushTip.spacing}
                  onChange={(e) => updateTip({ spacing: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* SECTION 2: SHAPE DYNAMICS */}
          {activeSection === 'shape' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-2 bg-[#252525] rounded border border-[#333333]">
                <span className="font-medium text-[#e0e0e0]">Enable Shape Dynamics</span>
                <input
                  type="checkbox"
                  checked={toolSettings.shapeDynamics.enabled}
                  onChange={(e) => updateShape({ enabled: e.target.checked })}
                  className="accent-[#0078d4] rounded scale-110"
                />
              </div>

              {/* Size Jitter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Size Jitter:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.shapeDynamics.sizeJitter}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.shapeDynamics.sizeJitter}
                  onChange={(e) => updateShape({ sizeJitter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>

              {/* Control */}
              <div className="space-y-1">
                <label className="block text-[#999999]">Control:</label>
                <select
                  value={toolSettings.shapeDynamics.control}
                  onChange={(e) => updateShape({ control: e.target.value as any })}
                  className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs text-[#e0e0e0]"
                >
                  <option value="off">Off (Random Jitter Only)</option>
                  <option value="pen-pressure">Pen Pressure (Stylus Sensitive)</option>
                  <option value="fade">Fade</option>
                </select>
              </div>

              {/* Angle Jitter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Angle Jitter:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.shapeDynamics.angleJitter}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.shapeDynamics.angleJitter}
                  onChange={(e) => updateShape({ angleJitter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-[#e0e0e0]">
                <input
                  type="checkbox"
                  checked={toolSettings.shapeDynamics.brushFollowDirection}
                  onChange={(e) => updateShape({ brushFollowDirection: e.target.checked })}
                  className="accent-[#0078d4] rounded"
                />
                <span>Follow Stroke Direction (Orientation)</span>
              </label>

              {/* Roundness Jitter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Roundness Jitter:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.shapeDynamics.roundnessJitter}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.shapeDynamics.roundnessJitter}
                  onChange={(e) => updateShape({ roundnessJitter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* SECTION 3: SCATTERING */}
          {activeSection === 'scatter' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-2 bg-[#252525] rounded border border-[#333333]">
                <span className="font-medium text-[#e0e0e0]">Enable Scattering</span>
                <input
                  type="checkbox"
                  checked={toolSettings.scattering.enabled}
                  onChange={(e) => updateScatter({ enabled: e.target.checked })}
                  className="accent-[#0078d4] rounded scale-110"
                />
              </div>

              {/* Scatter Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Scatter:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.scattering.scatter}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="500"
                  value={toolSettings.scattering.scatter}
                  onChange={(e) => updateScatter({ scatter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-[#e0e0e0]">
                <input
                  type="checkbox"
                  checked={toolSettings.scattering.bothAxes}
                  onChange={(e) => updateScatter({ bothAxes: e.target.checked })}
                  className="accent-[#0078d4] rounded"
                />
                <span>Scatter Across Both Axes (X & Y)</span>
              </label>

              {/* Count */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Count Multiplier:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.scattering.count}x</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="8"
                  value={toolSettings.scattering.count}
                  onChange={(e) => updateScatter({ count: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* SECTION 4: COLOR DYNAMICS */}
          {activeSection === 'color' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-2 bg-[#252525] rounded border border-[#333333]">
                <span className="font-medium text-[#e0e0e0]">Enable Color Dynamics</span>
                <input
                  type="checkbox"
                  checked={toolSettings.colorDynamics.enabled}
                  onChange={(e) => updateColorDyn({ enabled: e.target.checked })}
                  className="accent-[#0078d4] rounded scale-110"
                />
              </div>

              {/* Foreground / Background Jitter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Foreground / Background Jitter:</span>
                  <span className="font-mono text-[#e0e0e0]">
                    {toolSettings.colorDynamics.foregroundBackgroundJitter}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.colorDynamics.foregroundBackgroundJitter}
                  onChange={(e) => updateColorDyn({ foregroundBackgroundJitter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>

              {/* Hue Jitter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Hue Jitter:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.colorDynamics.hueJitter}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.colorDynamics.hueJitter}
                  onChange={(e) => updateColorDyn({ hueJitter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>

              {/* Saturation Jitter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Saturation Jitter:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.colorDynamics.saturationJitter}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.colorDynamics.saturationJitter}
                  onChange={(e) => updateColorDyn({ saturationJitter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>

              {/* Brightness Jitter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Brightness Jitter:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.colorDynamics.brightnessJitter}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.colorDynamics.brightnessJitter}
                  onChange={(e) => updateColorDyn({ brightnessJitter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* SECTION 5: TRANSFER */}
          {activeSection === 'transfer' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-2 bg-[#252525] rounded border border-[#333333]">
                <span className="font-medium text-[#e0e0e0]">Enable Transfer Dynamics</span>
                <input
                  type="checkbox"
                  checked={toolSettings.transfer.enabled}
                  onChange={(e) => updateTransfer({ enabled: e.target.checked })}
                  className="accent-[#0078d4] rounded scale-110"
                />
              </div>

              {/* Opacity Jitter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Opacity Jitter:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.transfer.opacityJitter}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.transfer.opacityJitter}
                  onChange={(e) => updateTransfer({ opacityJitter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[#999999]">Opacity Control:</label>
                <select
                  value={toolSettings.transfer.opacityControl}
                  onChange={(e) => updateTransfer({ opacityControl: e.target.value as any })}
                  className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-2 py-1 text-xs text-[#e0e0e0]"
                >
                  <option value="off">Off</option>
                  <option value="pen-pressure">Pen Pressure (Stylus Force)</option>
                  <option value="fade">Fade</option>
                </select>
              </div>

              {/* Flow Jitter */}
              <div className="space-y-1">
                <div className="flex justify-between text-[#999999]">
                  <span>Flow Jitter:</span>
                  <span className="font-mono text-[#e0e0e0]">{toolSettings.transfer.flowJitter}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={toolSettings.transfer.flowJitter}
                  onChange={(e) => updateTransfer({ flowJitter: Number(e.target.value) })}
                  className="w-full accent-[#0078d4] h-1.5 bg-[#2a2a2a] rounded cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* SECTION 6: SYMMETRY */}
          {activeSection === 'symmetry' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[#999999] mb-1">Symmetry Mode:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'none', label: 'Off', labelAr: 'معطل' },
                    { id: 'vertical', label: 'Vertical (2x)', labelAr: 'رأسي مرآة' },
                    { id: 'horizontal', label: 'Horizontal (2x)', labelAr: 'أفقي مرآة' },
                    { id: 'dual', label: 'Dual Axis (4x)', labelAr: 'محور مزدوج 4x' },
                    { id: 'radial', label: 'Radial (8x)', labelAr: 'دائري شعاعي 8x' },
                    { id: 'mandala', label: 'Mandala (16x)', labelAr: 'ماندالا فائق 16x' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() =>
                        setToolSettings({
                          symmetry: { ...toolSettings.symmetry, mode: m.id as any },
                        })
                      }
                      className={`px-2.5 py-1.5 rounded border text-left flex flex-col transition ${
                        toolSettings.symmetry.mode === m.id
                          ? 'bg-[#0078d4] border-[#0078d4] text-white font-medium'
                          : 'bg-[#252525] border-[#333333] text-[#cccccc] hover:bg-[#2e2e2e]'
                      }`}
                    >
                      <span className="font-semibold">{m.label}</span>
                      <span className="text-[10px] opacity-80">{m.labelAr}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Live Stroke Preview Canvas at Bottom */}
      <div className="p-2.5 border-t border-[#333333] bg-[#161616] shrink-0">
        <div className="flex items-center justify-between text-[#888888] text-[10px] mb-1">
          <span>Live Stroke Preview:</span>
          <span className="font-mono">Pressure Ramp: 0% → 100% → 0%</span>
        </div>
        <div className="h-20 w-full rounded border border-[#333333] overflow-hidden">
          <canvas
            ref={previewCanvasRef}
            width={340}
            height={80}
            className="w-full h-full block"
          />
        </div>
      </div>
    </div>
  );
};
