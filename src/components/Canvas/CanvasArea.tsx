import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { brushEngine } from '../../engine/BrushEngine';
import { selectionEngine } from '../../engine/SelectionEngine';
import { toolRegistry } from '../../engine/ToolRegistry';
import {
  compositeLayers,
  createBlankCanvas,
  floodFill,
  generateMagicWandMask,
} from '../../utils/imageUtils';
import { hexToRgba, rgbaToHex } from '../../utils/colorUtils';
import { TopRuler, LeftRuler } from './Rulers';
import { Layer, StrokePoint } from '../../types';

interface CanvasAreaProps {
  onCursorUpdate?: (pos: { x: number; y: number } | null, color: string | null) => void;
}

export const CanvasArea: React.FC<CanvasAreaProps> = ({ onCursorUpdate }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement>(null);

  const {
    document: doc,
    layers,
    activeLayerId,
    selection,
    activeTool,
    toolSettings,
    viewport,
    guides,
    ui,
    setZoom,
    setPan,
    updateLayer,
    addLayer,
    setSelection,
    clearSelection,
    recordHistory,
    setToolSettings,
    setActiveLayerId,
    setActiveTool,
  } = useEditorStore();

  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const [docCursorPos, setDocCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPointerDown, setIsPointerDown] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  // Track container dimensions via ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Spacebar pan listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !isSpacePressed &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        setIsSpacePressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isSpacePressed]);

  // Center document on initial load
  useEffect(() => {
    if (containerSize.width > 0 && containerSize.height > 0) {
      useEditorStore.getState().fitToScreen(containerSize.width, containerSize.height);
    }
  }, []);

  // Convert Screen/Mouse coordinates to Document coordinates
  const screenToDoc = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const rect = mainCanvasRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      const x = (clientX - rect.left) / viewport.zoom;
      const y = (clientY - rect.top) / viewport.zoom;
      return { x: Math.round(x), y: Math.round(y) };
    },
    [viewport]
  );

  // Render Document Layers onto main canvas
  useEffect(() => {
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = doc.width;
    canvas.height = doc.height;

    // Render composited layer stack
    const comp = compositeLayers(layers, doc.width, doc.height, doc.backgroundColor);
    ctx.clearRect(0, 0, doc.width, doc.height);
    ctx.drawImage(comp, 0, 0);
  }, [layers, doc]);

  // Render HUD Overlay (Selection Marching Ants, Guides, Transform handles, Brush cursor, Symmetry lines)
  useEffect(() => {
    let animId: number;

    const renderHud = () => {
      const hud = hudCanvasRef.current;
      if (!hud) return;
      const ctx = hud.getContext('2d');
      if (!ctx) return;

      hud.width = containerSize.width;
      hud.height = containerSize.height;
      ctx.clearRect(0, 0, hud.width, hud.height);

      const zoom = viewport.zoom;
      const panX = viewport.panX;
      const panY = viewport.panY;

      // 1. Grid overlay if enabled
      if (ui.showGrid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        const gridSize = 50 * zoom;
        const startX = (panX % gridSize + gridSize) % gridSize;
        const startY = (panY % gridSize + gridSize) % gridSize;

        for (let x = startX; x < hud.width; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, hud.height);
          ctx.stroke();
        }
        for (let y = startY; y < hud.height; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(hud.width, y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Symmetry Painting Guide Lines on Document
      if (toolSettings.symmetry.mode !== 'none') {
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 120, 212, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 3]);

        const centerX = doc.width * 0.5 * zoom + panX;
        const centerY = doc.height * 0.5 * zoom + panY;
        const docLeft = panX;
        const docRight = doc.width * zoom + panX;
        const docTop = panY;
        const docBottom = doc.height * zoom + panY;

        const mode = toolSettings.symmetry.mode;
        if (mode === 'vertical' || mode === 'dual' || mode === 'radial' || mode === 'mandala') {
          ctx.beginPath();
          ctx.moveTo(centerX, docTop);
          ctx.lineTo(centerX, docBottom);
          ctx.stroke();
        }
        if (mode === 'horizontal' || mode === 'dual' || mode === 'radial' || mode === 'mandala') {
          ctx.beginPath();
          ctx.moveTo(docLeft, centerY);
          ctx.lineTo(docRight, centerY);
          ctx.stroke();
        }
        if (mode === 'radial' || mode === 'mandala') {
          // Diagonal axes
          ctx.beginPath();
          ctx.moveTo(docLeft, docTop);
          ctx.lineTo(docRight, docBottom);
          ctx.moveTo(docLeft, docBottom);
          ctx.lineTo(docRight, docTop);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Selection Marching Ants
      if (selection.active) {
        selectionEngine.drawMarchingAnts(ctx, selection, zoom, panX, panY);
      }

      // 4. User Guide Lines
      if (ui.showGuides) {
        ctx.save();
        ctx.strokeStyle = '#0078d4';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 2]);

        for (const guide of guides) {
          ctx.beginPath();
          if (guide.orientation === 'horizontal') {
            const screenY = guide.position * zoom + panY;
            ctx.moveTo(0, screenY);
            ctx.lineTo(hud.width, screenY);
          } else {
            const screenX = guide.position * zoom + panX;
            ctx.moveTo(screenX, 0);
            ctx.lineTo(screenX, hud.height);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Transform Bounding Box Handles
      const activeLayer = layers.find((l) => l.id === activeLayerId);
      if (activeLayer && (activeTool === 'transform' || activeTool === 'select')) {
        ctx.save();
        ctx.translate(panX, panY);
        ctx.scale(zoom, zoom);

        const lx = activeLayer.x;
        const ly = activeLayer.y;
        const lw = activeLayer.width;
        const lh = activeLayer.height;

        ctx.translate(lx + lw / 2, ly + lh / 2);
        if (activeLayer.rotation) {
          ctx.rotate((activeLayer.rotation * Math.PI) / 180);
        }
        ctx.translate(-lw / 2, -lh / 2);

        // Bounding outline
        ctx.strokeStyle = '#0078d4';
        ctx.lineWidth = 1.5 / zoom;
        ctx.strokeRect(0, 0, lw, lh);

        // Handles
        const handleSize = 7 / zoom;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#005a9e';
        ctx.lineWidth = 1 / zoom;

        const handles = [
          { x: 0, y: 0 },
          { x: lw / 2, y: 0 },
          { x: lw, y: 0 },
          { x: lw, y: lh / 2 },
          { x: lw, y: lh },
          { x: lw / 2, y: lh },
          { x: 0, y: lh },
          { x: 0, y: lh / 2 },
        ];

        for (const h of handles) {
          ctx.fillRect(h.x - handleSize / 2, h.y - handleSize / 2, handleSize, handleSize);
          ctx.strokeRect(h.x - handleSize / 2, h.y - handleSize / 2, handleSize, handleSize);
        }

        ctx.restore();
      }

      // 6. Brush Circle Preview with Angle/Roundness at Mouse Cursor
      const isPaintingTool = [
        'brush',
        'pencil',
        'color-replace',
        'mixer-brush',
        'eraser',
        'background-eraser',
        'pattern-stamp',
        'history-brush',
        'art-history-brush',
      ].includes(activeTool);

      if (isPaintingTool && docCursorPos) {
        ctx.save();
        const screenX = docCursorPos.x * zoom + panX;
        const screenY = docCursorPos.y * zoom + panY;
        const radius = (toolSettings.brushSize / 2) * zoom;
        const roundness = Math.max(0.1, (toolSettings.brushTip.roundness || 100) / 100);
        const angle = ((toolSettings.brushTip.angle || 0) * Math.PI) / 180;

        ctx.translate(screenX, screenY);
        ctx.rotate(angle);
        ctx.scale(1, roundness);

        // Outer white ring
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, radius), 0, Math.PI * 2);
        ctx.stroke();

        // Inner/outer contrast shadow
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, radius + 1), 0, Math.PI * 2);
        ctx.stroke();

        // Crosshair center dot
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      animId = requestAnimationFrame(renderHud);
    };

    animId = requestAnimationFrame(renderHud);
    return () => cancelAnimationFrame(animId);
  }, [
    containerSize,
    viewport,
    ui,
    selection,
    guides,
    layers,
    activeLayerId,
    activeTool,
    docCursorPos,
    toolSettings,
    doc,
  ]);

  // Handle Mouse Wheel Zoom & Pan
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      // Zoom
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      const newZoom = Math.min(32, Math.max(0.05, viewport.zoom * zoomFactor));

      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const newPanX = mouseX - (mouseX - viewport.panX) * (newZoom / viewport.zoom);
        const newPanY = mouseY - (mouseY - viewport.panY) * (newZoom / viewport.zoom);

        setZoom(newZoom);
        setPan(newPanX, newPanY);
      }
    } else {
      // Pan
      setPan(viewport.panX - e.deltaX, viewport.panY - e.deltaY);
    }
  };

  // Helper to construct rich StrokePoint with stylus pressure and tilt
  const createStrokePoint = (e: React.PointerEvent, docPos: { x: number; y: number }): StrokePoint => {
    // Default pressure to 1.0 for mouse without pressure, or read actual stylus pressure
    const pressure = e.pointerType === 'mouse' && e.pressure === 0 ? 1.0 : e.pressure || 0.5;
    return {
      x: docPos.x,
      y: docPos.y,
      pressure,
      tiltX: e.tiltX || 0,
      tiltY: e.tiltY || 0,
      rotation: (e as any).twist || 0,
      pointerType: (e.pointerType as 'mouse' | 'pen' | 'touch') || 'mouse',
    };
  };

  // Pointer Down Event Handler (Tablet, Stylus, Mouse)
  const handlePointerDown = (e: React.PointerEvent) => {
    // Capture pointer for smooth tracking
    if (containerRef.current) {
      try {
        containerRef.current.setPointerCapture(e.pointerId);
      } catch {}
    }

    const docPos = screenToDoc(e.clientX, e.clientY);
    const strokePt = createStrokePoint(e, docPos);

    setIsPointerDown(true);
    setDragStart(docPos);

    // Pan with Hand tool or spacebar or middle click
    if (activeTool === 'hand' || isSpacePressed || e.button === 1) {
      return;
    }

    const activeLayer = layers.find((l) => l.id === activeLayerId);

    // 1. SELECT / MOVE TOOL
    if (activeTool === 'select') {
      for (let i = layers.length - 1; i >= 0; i--) {
        const l = layers[i];
        if (
          l.visible &&
          docPos.x >= l.x &&
          docPos.x <= l.x + l.width &&
          docPos.y >= l.y &&
          docPos.y <= l.y + l.height
        ) {
          setActiveLayerId(l.id);
          break;
        }
      }
    }

    // 2. PAINTING SUITE (Brush, Pencil, Color Replace, Mixer Brush, Eraser, Background Eraser, Pattern Stamp, History Brush, Art History)
    else if (
      [
        'brush',
        'pencil',
        'color-replace',
        'mixer-brush',
        'eraser',
        'background-eraser',
        'pattern-stamp',
        'history-brush',
        'art-history-brush',
      ].includes(activeTool)
    ) {
      if (activeLayer) {
        // Ensure target layer is a raster canvas layer
        if (activeLayer.type !== 'raster') {
          if (!activeLayer.canvas) {
            activeLayer.canvas = createBlankCanvas(activeLayer.width, activeLayer.height);
          }
        }

        brushEngine.startStroke(
          strokePt,
          activeLayer,
          toolSettings,
          selection,
          doc.width,
          doc.height,
          activeTool
        );
      }
    }

    // 3. MAGIC ERASER TOOL
    else if (activeTool === 'magic-eraser') {
      if (activeLayer && activeLayer.canvas && !activeLayer.locked) {
        const localX = docPos.x - activeLayer.x;
        const localY = docPos.y - activeLayer.y;
        brushEngine.applyMagicEraser(
          activeLayer,
          localX,
          localY,
          toolSettings.magicEraserTolerance,
          toolSettings.magicEraserContiguous,
          selection
        );
        updateLayer(activeLayer.id, { canvas: activeLayer.canvas }, true, 'Magic Eraser');
      }
    }

    // 4. PAINT BUCKET TOOL (Flood Fill)
    else if (activeTool === 'bucket') {
      if (activeLayer && activeLayer.canvas && !activeLayer.locked) {
        const localX = docPos.x - activeLayer.x;
        const localY = docPos.y - activeLayer.y;
        floodFill(
          activeLayer.canvas,
          localX,
          localY,
          toolSettings.foregroundColor,
          toolSettings.tolerance,
          toolSettings.contiguous,
          selection.active ? selection.maskCanvas : undefined
        );
        updateLayer(activeLayer.id, { canvas: activeLayer.canvas }, true, 'Paint Bucket Fill');
      }
    }

    // 5. MAGIC WAND TOOL
    else if (activeTool === 'magic-wand') {
      if (activeLayer && activeLayer.canvas) {
        const localX = docPos.x - activeLayer.x;
        const localY = docPos.y - activeLayer.y;
        const maskCanvas = generateMagicWandMask(
          activeLayer.canvas,
          localX,
          localY,
          toolSettings.tolerance,
          toolSettings.contiguous
        );
        setSelection(
          {
            active: true,
            type: 'custom-mask',
            bounds: { x: 0, y: 0, width: doc.width, height: doc.height },
            maskCanvas,
          },
          true
        );
      }
    }

    // 6. EYEDROPPER TOOL
    else if (activeTool === 'eyedropper') {
      sampleColorAtDocPos(docPos);
    }

    // 7. TYPE TOOL
    else if (activeTool === 'text') {
      const newTextLayer = addLayer('text', undefined);
      updateLayer(newTextLayer.id, { x: docPos.x, y: docPos.y });
    }

    // 8. ZOOM TOOL
    else if (activeTool === 'zoom') {
      if (e.altKey) {
        setZoom(viewport.zoom * 0.7);
      } else {
        setZoom(viewport.zoom * 1.4);
      }
    }
  };

  // Pointer Move Event Handler
  const handlePointerMove = (e: React.PointerEvent) => {
    const docPos = screenToDoc(e.clientX, e.clientY);
    const strokePt = createStrokePoint(e, docPos);
    setDocCursorPos(docPos);

    sampleColorAtDocPos(docPos, false);

    if (!isPointerDown || !dragStart) return;

    // Pan viewport
    if (activeTool === 'hand' || isSpacePressed || e.buttons === 4) {
      setPan(viewport.panX + e.movementX, viewport.panY + e.movementY);
      return;
    }

    const activeLayer = layers.find((l) => l.id === activeLayerId);

    // 1. Move Layer (Select tool)
    if (activeTool === 'select' && activeLayer && !activeLayer.locked) {
      const dx = docPos.x - dragStart.x;
      const dy = docPos.y - dragStart.y;
      updateLayer(activeLayer.id, {
        x: activeLayer.x + dx,
        y: activeLayer.y + dy,
      });
      setDragStart(docPos);
    }

    // 2. Brush / Painting Stroke Continuation
    else if (
      [
        'brush',
        'pencil',
        'color-replace',
        'mixer-brush',
        'eraser',
        'background-eraser',
        'pattern-stamp',
        'history-brush',
        'art-history-brush',
      ].includes(activeTool)
    ) {
      if (activeLayer) {
        brushEngine.continueStroke(
          strokePt,
          activeLayer,
          toolSettings,
          selection,
          doc.width,
          doc.height,
          activeTool
        );
        updateLayer(activeLayer.id, { canvas: activeLayer.canvas });
      }
    }

    // 3. Rectangular Marquee drag
    else if (activeTool === 'marquee-rect') {
      const x = Math.min(dragStart.x, docPos.x);
      const y = Math.min(dragStart.y, docPos.y);
      const width = Math.abs(docPos.x - dragStart.x);
      const height = Math.abs(docPos.y - dragStart.y);
      setSelection({
        active: true,
        type: 'rect',
        bounds: { x, y, width, height },
      });
    }

    // 4. Elliptical Marquee drag
    else if (activeTool === 'marquee-ellipse') {
      const x = Math.min(dragStart.x, docPos.x);
      const y = Math.min(dragStart.y, docPos.y);
      const width = Math.abs(docPos.x - dragStart.x);
      const height = Math.abs(docPos.y - dragStart.y);
      setSelection({
        active: true,
        type: 'ellipse',
        bounds: { x, y, width, height },
      });
    }

    // 5. Freehand Lasso drag
    else if (activeTool === 'lasso') {
      const points = selection.points ? [...selection.points, docPos] : [dragStart, docPos];
      setSelection({
        active: true,
        type: 'freehand',
        points,
      });
    }
  };

  // Pointer Up Event Handler
  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isPointerDown) return;
    setIsPointerDown(false);

    if (containerRef.current) {
      try {
        containerRef.current.releasePointerCapture(e.pointerId);
      } catch {}
    }

    const activeLayer = layers.find((l) => l.id === activeLayerId);

    if (
      [
        'brush',
        'pencil',
        'color-replace',
        'mixer-brush',
        'eraser',
        'background-eraser',
        'pattern-stamp',
        'history-brush',
        'art-history-brush',
      ].includes(activeTool)
    ) {
      brushEngine.endStroke();
      if (activeLayer) {
        const toolDef = toolRegistry.getTool(activeTool);
        recordHistory(toolDef ? toolDef.name : 'Painting Tool');
      }
    } else if (activeTool === 'select' && activeLayer) {
      recordHistory('Move Layer');
    } else if (
      activeTool === 'gradient' &&
      dragStart &&
      docCursorPos &&
      activeLayer &&
      activeLayer.canvas
    ) {
      // Draw Gradient line from dragStart to docCursorPos
      const ctx = activeLayer.canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        let grad: CanvasGradient;
        const lx1 = dragStart.x - activeLayer.x;
        const ly1 = dragStart.y - activeLayer.y;
        const lx2 = docCursorPos.x - activeLayer.x;
        const ly2 = docCursorPos.y - activeLayer.y;

        const color1 = toolSettings.gradientReverse
          ? toolSettings.backgroundColor
          : toolSettings.foregroundColor;
        const color2 = toolSettings.gradientReverse
          ? toolSettings.foregroundColor
          : toolSettings.backgroundColor;

        if (toolSettings.gradientType === 'radial') {
          const r = Math.hypot(lx2 - lx1, ly2 - ly1);
          grad = ctx.createRadialGradient(lx1, ly1, 0, lx1, ly1, Math.max(1, r));
        } else if (toolSettings.gradientType === 'reflected') {
          grad = ctx.createLinearGradient(lx1, ly1, lx2, ly2);
          grad.addColorStop(0, color1);
          grad.addColorStop(0.5, color2);
          grad.addColorStop(1, color1);
        } else {
          grad = ctx.createLinearGradient(lx1, ly1, lx2, ly2);
          grad.addColorStop(0, color1);
          grad.addColorStop(1, color2);
        }

        if (toolSettings.gradientType !== 'reflected') {
          grad.addColorStop(0, color1);
          grad.addColorStop(1, color2);
        }

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, activeLayer.width, activeLayer.height);
        ctx.restore();
        updateLayer(activeLayer.id, { canvas: activeLayer.canvas }, true, 'Gradient Tool');
      }
    } else if (
      activeTool === 'marquee-rect' ||
      activeTool === 'marquee-ellipse' ||
      activeTool === 'lasso'
    ) {
      if (selection.active) {
        recordHistory('Selection');
      }
    }

    setDragStart(null);
  };

  const sampleColorAtDocPos = (pos: { x: number; y: number }, setAsForeground = true) => {
    const canvas = mainCanvasRef.current;
    if (!canvas || pos.x < 0 || pos.x >= doc.width || pos.y < 0 || pos.y >= doc.height) {
      onCursorUpdate?.(pos, null);
      return;
    }
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    try {
      const pixel = ctx.getImageData(pos.x, pos.y, 1, 1).data;
      const hex = rgbaToHex(pixel[0], pixel[1], pixel[2]);
      onCursorUpdate?.(pos, hex);

      if (setAsForeground) {
        setToolSettings({ foregroundColor: hex });
      }
    } catch {
      onCursorUpdate?.(pos, null);
    }
  };

  const cursorStyle = isSpacePressed
    ? 'grab'
    : toolRegistry.getTool(activeTool)?.cursor || 'default';

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#111111] select-none overflow-hidden relative touch-none">
      {/* Top Ruler Bar */}
      {ui.showRulers && (
        <div className="h-[18px] bg-[#1e1e1e] flex shrink-0 border-b border-[#333333]">
          <div className="w-[18px] h-[18px] bg-[#1e1e1e] border-r border-[#333333] shrink-0" />
          <div className="flex-1 overflow-hidden">
            <TopRuler
              cursorPos={docCursorPos}
              containerWidth={containerSize.width}
              containerHeight={18}
            />
          </div>
        </div>
      )}

      {/* Main Viewport Container */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Left Ruler Bar */}
        {ui.showRulers && (
          <div className="w-[18px] bg-[#1e1e1e] border-r border-[#333333] shrink-0 overflow-hidden">
            <LeftRuler
              cursorPos={docCursorPos}
              containerWidth={18}
              containerHeight={containerSize.height}
            />
          </div>
        )}

        {/* Canvas Stage */}
        <div
          id="canvas-container"
          ref={containerRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            setDocCursorPos(null);
            onCursorUpdate?.(null, null);
            if (isPointerDown) handlePointerUp({ pointerId: 0 } as any);
          }}
          className="flex-1 relative overflow-hidden bg-[#111111] canvas-backdrop flex items-center justify-center cursor-crosshair touch-none"
          style={{ cursor: cursorStyle }}
        >
          {/* Scaled & Panned Document Wrapper */}
          <div
            style={{
              position: 'absolute',
              left: `${viewport.panX}px`,
              top: `${viewport.panY}px`,
              width: `${doc.width * viewport.zoom}px`,
              height: `${doc.height * viewport.zoom}px`,
              transformOrigin: '0 0',
            }}
          >
            {/* Transparency Checkerboard Background */}
            <div
              className="absolute inset-0 shadow-[0_10px_40px_rgba(0,0,0,0.7)] border border-[#333333]"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #1f1f23 25%, transparent 25%), linear-gradient(-45deg, #1f1f23 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1f1f23 75%), linear-gradient(-45deg, transparent 75%, #1f1f23 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                backgroundColor: '#18181b',
              }}
            />

            {/* Main Composite Canvas */}
            <canvas
              ref={mainCanvasRef}
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
                position: 'relative',
              }}
            />
          </div>

          {/* HUD Overlay Canvas (Marching ants, gizmos, guides, brush cursor, symmetry lines) */}
          <canvas
            ref={hudCanvasRef}
            className="absolute inset-0 pointer-events-none"
            style={{ width: '100%', height: '100%' }}
          />
        </div>
      </div>
    </div>
  );
};
