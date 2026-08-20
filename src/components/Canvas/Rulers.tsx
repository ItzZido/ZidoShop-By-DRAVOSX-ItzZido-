import React, { useEffect, useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';

interface RulersProps {
  cursorPos: { x: number; y: number } | null;
  containerWidth?: number;
  containerHeight?: number;
}

export const TopRuler: React.FC<RulersProps> = ({ cursorPos, containerWidth = 800 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { viewport, addGuide } = useEditorStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = containerWidth;
    const height = 18;
    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#888888';
    ctx.font = '9px monospace';
    ctx.textBaseline = 'top';

    const zoom = viewport.zoom;
    const panX = viewport.panX;

    let step = 100;
    if (zoom < 0.25) step = 500;
    else if (zoom < 0.5) step = 200;
    else if (zoom > 2) step = 50;
    else if (zoom > 4) step = 20;

    const startPx = Math.floor((-panX / zoom) / step) * step;
    const endPx = Math.ceil(((width - panX) / zoom) / step) * step;

    for (let px = startPx; px <= endPx; px += step) {
      const screenX = px * zoom + panX;
      if (screenX >= 0 && screenX <= width) {
        // Major tick
        ctx.beginPath();
        ctx.moveTo(screenX + 0.5, 8);
        ctx.lineTo(screenX + 0.5, height);
        ctx.stroke();

        // Label
        ctx.fillText(px.toString(), screenX + 2, 2);

        // Minor ticks
        for (let sub = 1; sub <= 4; sub++) {
          const subPx = px + (step / 5) * sub;
          const subScreenX = subPx * zoom + panX;
          if (subScreenX >= 0 && subScreenX <= width) {
            ctx.beginPath();
            ctx.moveTo(subScreenX + 0.5, 12);
            ctx.lineTo(subScreenX + 0.5, height);
            ctx.stroke();
          }
        }
      }
    }

    // Draw mouse indicator
    if (cursorPos) {
      const mouseScreenX = cursorPos.x * zoom + panX;
      ctx.strokeStyle = '#0078d4';
      ctx.beginPath();
      ctx.moveTo(mouseScreenX + 0.5, 0);
      ctx.lineTo(mouseScreenX + 0.5, height);
      ctx.stroke();
    }
  }, [cursorPos, containerWidth, viewport]);

  const handleMouseDown = () => {
    const handleUp = (ev: MouseEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const docY = (ev.clientY - rect.bottom - viewport.panY) / viewport.zoom;
        addGuide('horizontal', Math.round(docY));
      }
      window.removeEventListener('mouseup', handleUp);
    };
    window.addEventListener('mouseup', handleUp);
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={handleMouseDown}
      className="cursor-row-resize select-none border-b border-[#333333]"
      style={{ height: '18px', width: '100%' }}
    />
  );
};

export const LeftRuler: React.FC<RulersProps> = ({ cursorPos, containerHeight = 600 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { viewport, addGuide } = useEditorStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 18;
    const height = containerHeight;
    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#888888';
    ctx.font = '8px monospace';
    ctx.textBaseline = 'middle';

    const zoom = viewport.zoom;
    const panY = viewport.panY;

    let step = 100;
    if (zoom < 0.25) step = 500;
    else if (zoom < 0.5) step = 200;
    else if (zoom > 2) step = 50;
    else if (zoom > 4) step = 20;

    const startPx = Math.floor((-panY / zoom) / step) * step;
    const endPx = Math.ceil(((height - panY) / zoom) / step) * step;

    for (let px = startPx; px <= endPx; px += step) {
      const screenY = px * zoom + panY;
      if (screenY >= 0 && screenY <= height) {
        // Major tick
        ctx.beginPath();
        ctx.moveTo(8, screenY + 0.5);
        ctx.lineTo(width, screenY + 0.5);
        ctx.stroke();

        // Minor ticks
        for (let sub = 1; sub <= 4; sub++) {
          const subPx = px + (step / 5) * sub;
          const subScreenY = subPx * zoom + panY;
          if (subScreenY >= 0 && subScreenY <= height) {
            ctx.beginPath();
            ctx.moveTo(12, subScreenY + 0.5);
            ctx.lineTo(width, subScreenY + 0.5);
            ctx.stroke();
          }
        }
      }
    }

    // Draw mouse indicator
    if (cursorPos) {
      const mouseScreenY = cursorPos.y * zoom + panY;
      ctx.strokeStyle = '#0078d4';
      ctx.beginPath();
      ctx.moveTo(0, mouseScreenY + 0.5);
      ctx.lineTo(width, mouseScreenY + 0.5);
      ctx.stroke();
    }
  }, [cursorPos, containerHeight, viewport]);

  const handleMouseDown = () => {
    const handleUp = (ev: MouseEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const docX = (ev.clientX - rect.right - viewport.panX) / viewport.zoom;
        addGuide('vertical', Math.round(docX));
      }
      window.removeEventListener('mouseup', handleUp);
    };
    window.addEventListener('mouseup', handleUp);
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={handleMouseDown}
      className="cursor-col-resize select-none border-r border-[#333333]"
      style={{ width: '18px', height: '100%' }}
    />
  );
};
