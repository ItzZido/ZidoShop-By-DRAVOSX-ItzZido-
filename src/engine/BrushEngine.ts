// Professional Multi-Tool Painting & Brush Engine for Zitoshop
import {
  Layer,
  SelectionMask,
  ToolSettings,
  BlendMode,
  BrushTipType,
  StrokePoint,
} from '../types';
import {
  hexToRgba,
  rgbaToHex,
  rgbToHsl,
  hslToRgb,
  computeColorDynamics,
  replaceColorPreservingLuminosity,
  mixPaint,
} from '../utils/colorUtils';
import { getPatternCanvas } from '../utils/patternUtils';

export class BrushEngine {
  private isDrawing = false;
  private lastPoint: StrokePoint | null = null;
  private strokePoints: StrokePoint[] = [];
  private smoothedPoint: { x: number; y: number } | null = null;
  private currentStrokeAngle = 0;
  private strokeDistanceAccumulator = 0;
  private airbrushTimer: number | null = null;

  // Background Eraser initial sampled color
  private backgroundEraserSample: { r: number; g: number; b: number; a: number } | null = null;

  // History Brush snapshot canvas
  private historySnapshotCanvas: HTMLCanvasElement | null = null;

  // Active Mixer Brush loaded paint reservoir
  private mixerReservoir: { r: number; g: number; b: number; a: number } | null = null;

  public setHistorySnapshot(canvas: HTMLCanvasElement | null): void {
    this.historySnapshotCanvas = canvas;
  }

  public getHistorySnapshot(): HTMLCanvasElement | null {
    return this.historySnapshotCanvas;
  }

  public startStroke(
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask,
    docWidth: number,
    docHeight: number,
    toolType: string = 'brush'
  ): void {
    if (!layer.canvas || layer.locked || !layer.visible) return;
    this.isDrawing = true;
    this.lastPoint = point;
    this.strokePoints = [point];
    this.smoothedPoint = { x: point.x, y: point.y };
    this.strokeDistanceAccumulator = 0;

    // Sample background eraser center color on initial click
    if (toolType === 'background-eraser') {
      const ctx = layer.canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        const lx = Math.round(point.x - layer.x);
        const ly = Math.round(point.y - layer.y);
        if (lx >= 0 && lx < layer.width && ly >= 0 && ly < layer.height) {
          const pixel = ctx.getImageData(lx, ly, 1, 1).data;
          this.backgroundEraserSample = {
            r: pixel[0],
            g: pixel[1],
            b: pixel[2],
            a: pixel[3],
          };
        }
      }
    }

    // Mixer brush reservoir initialization
    if (toolType === 'mixer-brush') {
      const fg = hexToRgba(settings.foregroundColor);
      this.mixerReservoir = {
        r: fg.r,
        g: fg.g,
        b: fg.b,
        a: 255,
      };
    }

    this.processStrokeDabs(point, layer, settings, selection, docWidth, docHeight, toolType);
  }

  public continueStroke(
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask,
    docWidth: number,
    docHeight: number,
    toolType: string = 'brush'
  ): void {
    if (!this.isDrawing || !this.lastPoint || !layer.canvas) return;

    // Apply Brush Smoothing (Moving average stabilizer / Lazy Mouse)
    let activePoint = point;
    if (settings.brushSmoothing && settings.brushSmoothingFactor > 0) {
      const weight = Math.max(0.05, 1 - (settings.brushSmoothingFactor / 100) * 0.85);
      if (this.smoothedPoint) {
        this.smoothedPoint.x += (point.x - this.smoothedPoint.x) * weight;
        this.smoothedPoint.y += (point.y - this.smoothedPoint.y) * weight;
        activePoint = {
          x: this.smoothedPoint.x,
          y: this.smoothedPoint.y,
          pressure: point.pressure,
          tiltX: point.tiltX,
          tiltY: point.tiltY,
          time: point.time,
        };
      }
    }

    // Calculate stroke angle for "Brush Follow Direction" shape dynamic
    const dx = activePoint.x - this.lastPoint.x;
    const dy = activePoint.y - this.lastPoint.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 1) {
      this.currentStrokeAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
    }

    // Spacing calculation based on brush size and spacing percentage
    const currentSize = this.calculateDynamicSize(settings, activePoint.pressure);
    const spacingPercent = Math.max(5, settings.brushTip.spacing || 25) / 100;
    const stepSize = Math.max(1, currentSize * spacingPercent);

    if (dist >= stepSize) {
      const steps = Math.ceil(dist / stepSize);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const interpPoint: StrokePoint = {
          x: this.lastPoint.x + dx * t,
          y: this.lastPoint.y + dy * t,
          pressure: this.lastPoint.pressure + (activePoint.pressure - this.lastPoint.pressure) * t,
          tiltX: activePoint.tiltX,
          tiltY: activePoint.tiltY,
          time: activePoint.time,
        };
        this.processStrokeDabs(interpPoint, layer, settings, selection, docWidth, docHeight, toolType);
      }
      this.lastPoint = activePoint;
      this.strokePoints.push(activePoint);
    }
  }

  public endStroke(): void {
    this.isDrawing = false;
    this.lastPoint = null;
    this.strokePoints = [];
    this.smoothedPoint = null;
    this.backgroundEraserSample = null;
    if (this.airbrushTimer !== null) {
      clearInterval(this.airbrushTimer);
      this.airbrushTimer = null;
    }
  }

  /**
   * Process and execute brush dabs with Symmetry support
   */
  private processStrokeDabs(
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask,
    docWidth: number,
    docHeight: number,
    toolType: string
  ): void {
    const symmetry = settings.symmetry;

    if (!symmetry || symmetry.mode === 'none') {
      this.renderSingleDab(point, layer, settings, selection, toolType);
      return;
    }

    const cx = symmetry.centerX ?? docWidth / 2;
    const cy = symmetry.centerY ?? docHeight / 2;

    const points: StrokePoint[] = [point];

    if (symmetry.mode === 'vertical') {
      const mx = 2 * cx - point.x;
      points.push({ ...point, x: mx });
    } else if (symmetry.mode === 'horizontal') {
      const my = 2 * cy - point.y;
      points.push({ ...point, y: my });
    } else if (symmetry.mode === 'dual') {
      const mx = 2 * cx - point.x;
      const my = 2 * cy - point.y;
      points.push({ ...point, x: mx });
      points.push({ ...point, y: my });
      points.push({ ...point, x: mx, y: my });
    } else if (symmetry.mode === 'radial' || symmetry.mode === 'mandala') {
      const count = Math.max(2, symmetry.count || 8);
      const angleStep = (Math.PI * 2) / count;
      const relX = point.x - cx;
      const relY = point.y - cy;
      const baseRadius = Math.hypot(relX, relY);
      const baseAngle = Math.atan2(relY, relX);

      for (let i = 1; i < count; i++) {
        const theta = baseAngle + i * angleStep;
        points.push({
          ...point,
          x: cx + Math.cos(theta) * baseRadius,
          y: cy + Math.sin(theta) * baseRadius,
        });
      }

      if (symmetry.mode === 'mandala') {
        const mirroredAngle = -baseAngle;
        for (let i = 0; i < count; i++) {
          const theta = mirroredAngle + i * angleStep;
          points.push({
            ...point,
            x: cx + Math.cos(theta) * baseRadius,
            y: cy + Math.sin(theta) * baseRadius,
          });
        }
      }
    }

    for (const p of points) {
      this.renderSingleDab(p, layer, settings, selection, toolType);
    }
  }

  /**
   * Render individual dab with specific tool algorithms
   */
  private renderSingleDab(
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask,
    toolType: string
  ): void {
    if (!layer.canvas) return;
    const ctx = layer.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // 1. PENCIL TOOL (1-bit crisp pixel edge)
    if (toolType === 'pencil') {
      this.renderPencilDab(ctx, point, layer, settings, selection);
      return;
    }

    // 2. COLOR REPLACEMENT TOOL
    if (toolType === 'color-replace') {
      this.renderColorReplacementDab(ctx, point, layer, settings, selection);
      return;
    }

    // 3. MIXER BRUSH TOOL
    if (toolType === 'mixer-brush') {
      this.renderMixerBrushDab(ctx, point, layer, settings, selection);
      return;
    }

    // 4. BACKGROUND ERASER TOOL
    if (toolType === 'background-eraser') {
      this.renderBackgroundEraserDab(ctx, point, layer, settings, selection);
      return;
    }

    // 5. PATTERN STAMP TOOL
    if (toolType === 'pattern-stamp') {
      this.renderPatternStampDab(ctx, point, layer, settings, selection);
      return;
    }

    // 6. HISTORY BRUSH & ART HISTORY BRUSH
    if (toolType === 'history-brush') {
      this.renderHistoryBrushDab(ctx, point, layer, settings, selection);
      return;
    }
    if (toolType === 'art-history-brush') {
      this.renderArtHistoryBrushDab(ctx, point, layer, settings, selection);
      return;
    }

    // 7. STANDARD BRUSH & ERASER WITH FULL DYNAMICS
    this.renderDynamicBrushDab(ctx, point, layer, settings, selection, toolType === 'eraser');
  }

  /**
   * Standard dynamic brush with scattering, bristles, noise, wet edges, color dynamics
   */
  private renderDynamicBrushDab(
    ctx: CanvasRenderingContext2D,
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask,
    isEraser: boolean
  ): void {
    const localX = point.x - layer.x;
    const localY = point.y - layer.y;

    const baseSize = this.calculateDynamicSize(settings, point.pressure);
    const radius = Math.max(1, baseSize / 2);
    const hardness = Math.min(100, Math.max(0, settings.brushHardness)) / 100;
    const flow = Math.min(100, Math.max(1, settings.brushFlow)) / 100;
    const baseOpacity = (Math.min(100, Math.max(1, settings.brushOpacity)) / 100);

    // Compute Transfer dynamics (Opacity & Flow jitter)
    let finalOpacity = baseOpacity * flow;
    if (settings.transfer.enabled) {
      let opacityMod = 1;
      if (settings.transfer.opacityControl === 'pen-pressure') {
        opacityMod = point.pressure;
      }
      if (settings.transfer.opacityJitter > 0) {
        opacityMod *= (1 - Math.random() * (settings.transfer.opacityJitter / 100));
      }
      finalOpacity *= Math.max(0.05, opacityMod);
    }

    // Calculate dynamic angle
    let angle = (settings.brushTip.angle || 0) * (Math.PI / 180);
    if (settings.shapeDynamics.enabled) {
      if (settings.shapeDynamics.brushFollowDirection) {
        angle += (this.currentStrokeAngle * Math.PI) / 180;
      }
      if (settings.shapeDynamics.angleJitter > 0) {
        const jitter = (Math.random() * 2 - 1) * (settings.shapeDynamics.angleJitter / 100) * Math.PI;
        angle += jitter;
      }
    }

    // Calculate dynamic roundness
    let roundness = Math.max(0.05, (settings.brushTip.roundness || 100) / 100);
    if (settings.shapeDynamics.enabled && settings.shapeDynamics.roundnessJitter > 0) {
      const rj = Math.random() * (settings.shapeDynamics.roundnessJitter / 100);
      roundness = Math.max(
        (settings.shapeDynamics.minRoundness || 10) / 100,
        roundness * (1 - rj)
      );
    }

    // Calculate dynamic color
    const color = computeColorDynamics(
      settings.foregroundColor,
      settings.backgroundColor,
      settings.colorDynamics,
      point.pressure
    );

    // Calculate scattering offsets and counts
    let count = 1;
    let scatterDist = 0;
    if (settings.scattering.enabled) {
      count = Math.max(1, Math.round(settings.scattering.count + (Math.random() * 2 - 1) * (settings.scattering.countJitter / 100)));
      scatterDist = (settings.scattering.scatter / 100) * baseSize;
    }

    ctx.save();
    this.clipSelection(ctx, selection, layer);

    if (isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = this.mapBlendModeToCanvasComposite(settings.brushBlendMode || 'normal');
    }

    for (let c = 0; c < count; c++) {
      let dabX = localX;
      let dabY = localY;

      if (scatterDist > 0) {
        const sAngle = Math.random() * Math.PI * 2;
        const sRadius = Math.random() * scatterDist;
        dabX += Math.cos(sAngle) * sRadius;
        if (settings.scattering.bothAxes) {
          dabY += Math.sin(sAngle) * sRadius;
        }
      }

      ctx.save();
      ctx.translate(dabX, dabY);
      ctx.rotate(angle);
      ctx.scale(1, roundness);

      // Render selected tip shape
      this.drawTipShape(
        ctx,
        0,
        0,
        radius,
        hardness,
        finalOpacity,
        color.hex,
        settings.brushTip.tipType || 'round',
        settings.wetEdges,
        settings.noise
      );

      // Dual Brush overlay if enabled
      if (settings.dualBrush.enabled) {
        ctx.save();
        ctx.globalCompositeOperation = this.mapBlendModeToCanvasComposite(settings.dualBrush.mode || 'multiply');
        const dualRadius = Math.max(1, settings.dualBrush.size / 2);
        this.drawTipShape(
          ctx,
          0,
          0,
          dualRadius,
          0.8,
          finalOpacity * 0.7,
          color.hex,
          settings.dualBrush.tipType || 'round',
          false,
          false
        );
        ctx.restore();
      }

      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Draw tip shape profiles (Bristles, Calligraphy, Fan, Chalk, Splatter, Grass, Star...)
   */
  private drawTipShape(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    hardness: number,
    opacity: number,
    hexColor: string,
    tipType: BrushTipType,
    wetEdges: boolean,
    noise: boolean
  ): void {
    const rgba = hexToRgba(hexColor, opacity);

    // Wet Edges effect: darken perimeter and make center slightly more transparent
    const centerAlpha = wetEdges ? opacity * 0.65 : opacity;
    const edgeAlpha = wetEdges ? Math.min(1, opacity * 1.35) : opacity;

    switch (tipType) {
      case 'pencil-2b':
      case 'charcoal':
      case 'chalk': {
        // Grainy textured tip
        const particles = Math.max(8, Math.round(radius * 1.5));
        for (let i = 0; i < particles; i++) {
          const pr = Math.sqrt(Math.random()) * radius;
          const pa = Math.random() * Math.PI * 2;
          const px = x + Math.cos(pa) * pr;
          const py = y + Math.sin(pa) * pr;
          const pSize = Math.max(1, (radius * 0.15) * Math.random());
          const pAlpha = centerAlpha * (1 - pr / radius * (1 - hardness));
          ctx.fillStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${pAlpha})`;
          ctx.beginPath();
          ctx.arc(px, py, pSize, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'bristle': {
        // Clump of bristle filaments
        const bristleCount = Math.max(6, Math.round(radius * 0.8));
        for (let i = 0; i < bristleCount; i++) {
          const bx = x + (Math.random() * 2 - 1) * radius * 0.8;
          const by = y + (Math.random() * 2 - 1) * radius * 0.3;
          const br = Math.max(1, radius * 0.12 * Math.random());
          ctx.fillStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${centerAlpha * (0.5 + Math.random() * 0.5)})`;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'calligraphy': {
        // Chisel nib rectangle
        ctx.fillStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${edgeAlpha})`;
        ctx.beginPath();
        ctx.rect(x - radius, y - radius * 0.2, radius * 2, radius * 0.4);
        ctx.fill();
        break;
      }

      case 'fan': {
        // Fan arc strokes
        for (let a = -Math.PI / 4; a <= Math.PI / 4; a += Math.PI / 16) {
          const fx = x + Math.sin(a) * radius;
          const fy = y - Math.cos(a) * radius;
          ctx.strokeStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${centerAlpha})`;
          ctx.lineWidth = Math.max(1, radius * 0.08);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(fx, fy);
          ctx.stroke();
        }
        break;
      }

      case 'splatter': {
        // Main core + random splatter droplets
        const splats = Math.max(4, Math.round(radius * 0.5));
        for (let i = 0; i < splats; i++) {
          const sr = Math.random() * radius * 1.5;
          const sa = Math.random() * Math.PI * 2;
          const sx = x + Math.cos(sa) * sr;
          const sy = y + Math.sin(sa) * sr;
          const sSize = Math.max(0.8, (radius * 0.15) * Math.random());
          ctx.fillStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${centerAlpha * Math.random()})`;
          ctx.beginPath();
          ctx.arc(sx, sy, sSize, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'grass': {
        // Tuft of grass blades
        const blades = 5;
        for (let i = -2; i <= 2; i++) {
          ctx.strokeStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${centerAlpha})`;
          ctx.lineWidth = Math.max(1, radius * 0.1);
          ctx.beginPath();
          ctx.moveTo(x + i * (radius * 0.3), y + radius * 0.5);
          ctx.quadraticCurveTo(
            x + i * (radius * 0.4) + (Math.random() * 6 - 3),
            y - radius * 0.3,
            x + i * (radius * 0.6),
            y - radius
          );
          ctx.stroke();
        }
        break;
      }

      case 'star': {
        // 4-point star sparkle
        ctx.fillStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${edgeAlpha})`;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? radius : radius * 0.25;
          const a = (i * Math.PI) / 4;
          const px = x + Math.cos(a) * r;
          const py = y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'watercolor-wash': {
        // Soft wash with wet edges
        const grad = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius);
        grad.addColorStop(0, `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${centerAlpha * 0.7})`);
        grad.addColorStop(0.8, `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${centerAlpha * 0.9})`);
        grad.addColorStop(1, `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${edgeAlpha})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'round':
      default: {
        if (hardness >= 0.98) {
          ctx.fillStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${edgeAlpha})`;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(
            x,
            y,
            radius * hardness,
            x,
            y,
            radius
          );
          grad.addColorStop(0, `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${centerAlpha})`);
          if (wetEdges) {
            grad.addColorStop(0.85, `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${edgeAlpha})`);
          }
          grad.addColorStop(1, `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
    }

    // Noise Grain Overlay if enabled
    if (noise && radius > 3) {
      const noisePoints = Math.round(radius * 0.8);
      for (let n = 0; n < noisePoints; n++) {
        const nr = Math.random() * radius;
        const na = Math.random() * Math.PI * 2;
        const nx = x + Math.cos(na) * nr;
        const ny = y + Math.sin(na) * nr;
        const dark = Math.random() > 0.5;
        ctx.fillStyle = dark
          ? `rgba(0, 0, 0, ${opacity * 0.3})`
          : `rgba(255, 255, 255, ${opacity * 0.3})`;
        ctx.fillRect(nx, ny, 1, 1);
      }
    }
  }

  /**
   * Pencil Tool: 1-bit hard pixelated drawing with Bresenham crispness
   */
  private renderPencilDab(
    ctx: CanvasRenderingContext2D,
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask
  ): void {
    const localX = Math.round(point.x - layer.x);
    const localY = Math.round(point.y - layer.y);
    const size = Math.max(1, Math.round(settings.brushSize));
    const half = Math.floor(size / 2);

    ctx.save();
    this.clipSelection(ctx, selection, layer);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = settings.foregroundColor;
    ctx.fillRect(localX - half, localY - half, size, size);
    ctx.restore();
  }

  /**
   * Color Replacement Tool: Replaces Hue & Saturation while retaining Luminance
   */
  private renderColorReplacementDab(
    ctx: CanvasRenderingContext2D,
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask
  ): void {
    const localX = Math.round(point.x - layer.x);
    const localY = Math.round(point.y - layer.y);
    const radius = Math.max(2, Math.round(settings.brushSize / 2));

    const x0 = Math.max(0, localX - radius);
    const y0 = Math.max(0, localY - radius);
    const x1 = Math.min(layer.width, localX + radius);
    const y1 = Math.min(layer.height, localY + radius);
    const w = x1 - x0;
    const h = y1 - y0;

    if (w <= 0 || h <= 0) return;

    const imgData = ctx.getImageData(x0, y0, w, h);
    const data = imgData.data;
    const brushRgba = hexToRgba(settings.foregroundColor);

    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const curX = x0 + px;
        const curY = y0 + py;
        const dist = Math.hypot(curX - localX, curY - localY);
        if (dist <= radius) {
          const idx = (py * w + px) * 4;
          const targetA = data[idx + 3];
          if (targetA > 10) {
            const replaced = replaceColorPreservingLuminosity(
              data[idx],
              data[idx + 1],
              data[idx + 2],
              brushRgba.r,
              brushRgba.g,
              brushRgba.b
            );
            data[idx] = replaced.r;
            data[idx + 1] = replaced.g;
            data[idx + 2] = replaced.b;
          }
        }
      }
    }

    ctx.save();
    this.clipSelection(ctx, selection, layer);
    ctx.putImageData(imgData, x0, y0);
    ctx.restore();
  }

  /**
   * Mixer Brush Tool: Simulates wet paint mixing between canvas surface & reservoir
   */
  private renderMixerBrushDab(
    ctx: CanvasRenderingContext2D,
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask
  ): void {
    const localX = Math.round(point.x - layer.x);
    const localY = Math.round(point.y - layer.y);
    const radius = Math.max(2, Math.round(settings.brushSize / 2));

    const mixer = settings.mixerBrush;
    const wetRatio = (mixer.wet || 50) / 100;
    const mixRatio = (mixer.mix || 50) / 100;
    const flowRatio = (mixer.flow || 80) / 100;

    // Sample average surface color in dab area
    let sampledR = 255;
    let sampledG = 255;
    let sampledB = 255;
    if (localX >= 0 && localX < layer.width && localY >= 0 && localY < layer.height) {
      const p = ctx.getImageData(localX, localY, 1, 1).data;
      if (p[3] > 0) {
        sampledR = p[0];
        sampledG = p[1];
        sampledB = p[2];
      }
    }

    // Blend reservoir with surface
    const res = this.mixerReservoir || hexToRgba(settings.foregroundColor);
    const mixed = mixPaint(sampledR, sampledG, sampledB, res.r, res.g, res.b, 1 - mixRatio);

    // Update reservoir with wet pickup
    if (!mixer.cleanBrushAfterStroke) {
      this.mixerReservoir = {
        r: Math.round(res.r + (sampledR - res.r) * (wetRatio * 0.2)),
        g: Math.round(res.g + (sampledG - res.g) * (wetRatio * 0.2)),
        b: Math.round(res.b + (sampledB - res.b) * (wetRatio * 0.2)),
        a: 255,
      };
    }

    ctx.save();
    this.clipSelection(ctx, selection, layer);
    ctx.globalCompositeOperation = 'source-over';

    const grad = ctx.createRadialGradient(localX, localY, radius * 0.3, localX, localY, radius);
    grad.addColorStop(0, `rgba(${mixed.r}, ${mixed.g}, ${mixed.b}, ${flowRatio})`);
    grad.addColorStop(1, `rgba(${mixed.r}, ${mixed.g}, ${mixed.b}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(localX, localY, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Background Eraser Tool: Erases matching center-sample color with tolerance
   */
  private renderBackgroundEraserDab(
    ctx: CanvasRenderingContext2D,
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask
  ): void {
    if (!this.backgroundEraserSample) return;

    const localX = Math.round(point.x - layer.x);
    const localY = Math.round(point.y - layer.y);
    const radius = Math.max(2, Math.round(settings.brushSize / 2));
    const tolerance = settings.backgroundEraserTolerance || 32;

    const x0 = Math.max(0, localX - radius);
    const y0 = Math.max(0, localY - radius);
    const x1 = Math.min(layer.width, localX + radius);
    const y1 = Math.min(layer.height, localY + radius);
    const w = x1 - x0;
    const h = y1 - y0;

    if (w <= 0 || h <= 0) return;

    const imgData = ctx.getImageData(x0, y0, w, h);
    const data = imgData.data;
    const target = this.backgroundEraserSample;

    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const curX = x0 + px;
        const curY = y0 + py;
        const dist = Math.hypot(curX - localX, curY - localY);
        if (dist <= radius) {
          const idx = (py * w + px) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const colorDiff = Math.sqrt(
            (r - target.r) ** 2 +
            (g - target.g) ** 2 +
            (b - target.b) ** 2
          );

          if (colorDiff <= tolerance) {
            // Feather edge based on distance
            const factor = 1 - (dist / radius);
            data[idx + 3] = Math.round(data[idx + 3] * (1 - factor));
          }
        }
      }
    }

    ctx.save();
    this.clipSelection(ctx, selection, layer);
    ctx.putImageData(imgData, x0, y0);
    ctx.restore();
  }

  /**
   * Pattern Stamp Tool: Paints procedurally loaded patterns through brush tip mask
   */
  private renderPatternStampDab(
    ctx: CanvasRenderingContext2D,
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask
  ): void {
    const localX = point.x - layer.x;
    const localY = point.y - layer.y;
    const radius = Math.max(2, settings.brushSize / 2);
    const patternCanvas = getPatternCanvas(
      settings.patternStamp.patternId || 'dots',
      settings.patternStamp.scale || 100
    );

    const pattern = ctx.createPattern(patternCanvas, 'repeat');
    if (!pattern) return;

    ctx.save();
    this.clipSelection(ctx, selection, layer);
    ctx.globalAlpha = (settings.brushOpacity / 100) * (settings.brushFlow / 100);
    ctx.fillStyle = pattern;
    ctx.beginPath();
    ctx.arc(localX, localY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * History Brush: Restores pixel data from history snapshot
   */
  private renderHistoryBrushDab(
    ctx: CanvasRenderingContext2D,
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask
  ): void {
    if (!this.historySnapshotCanvas) return;
    const snapCtx = this.historySnapshotCanvas.getContext('2d', { willReadFrequently: true });
    if (!snapCtx) return;

    const localX = Math.round(point.x - layer.x);
    const localY = Math.round(point.y - layer.y);
    const radius = Math.max(2, Math.round(settings.brushSize / 2));

    const x0 = Math.max(0, localX - radius);
    const y0 = Math.max(0, localY - radius);
    const x1 = Math.min(layer.width, localX + radius);
    const y1 = Math.min(layer.height, localY + radius);
    const w = x1 - x0;
    const h = y1 - y0;

    if (w <= 0 || h <= 0) return;

    const currentData = ctx.getImageData(x0, y0, w, h);
    const snapData = snapCtx.getImageData(x0, y0, w, h);
    const opacity = (settings.brushOpacity / 100) * (settings.brushFlow / 100);

    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const curX = x0 + px;
        const curY = y0 + py;
        const dist = Math.hypot(curX - localX, curY - localY);
        if (dist <= radius) {
          const idx = (py * w + px) * 4;
          const factor = (1 - dist / radius) * opacity;
          currentData.data[idx] += (snapData.data[idx] - currentData.data[idx]) * factor;
          currentData.data[idx + 1] += (snapData.data[idx + 1] - currentData.data[idx + 1]) * factor;
          currentData.data[idx + 2] += (snapData.data[idx + 2] - currentData.data[idx + 2]) * factor;
          currentData.data[idx + 3] += (snapData.data[idx + 3] - currentData.data[idx + 3]) * factor;
        }
      }
    }

    ctx.save();
    this.clipSelection(ctx, selection, layer);
    ctx.putImageData(currentData, x0, y0);
    ctx.restore();
  }

  /**
   * Art History Brush: Paints stylized impressionist dabs & curls sampled from history
   */
  private renderArtHistoryBrushDab(
    ctx: CanvasRenderingContext2D,
    point: StrokePoint,
    layer: Layer,
    settings: ToolSettings,
    selection: SelectionMask
  ): void {
    const snapCanvas = this.historySnapshotCanvas || layer.canvas;
    if (!snapCanvas) return;
    const snapCtx = snapCanvas.getContext('2d', { willReadFrequently: true });
    if (!snapCtx) return;

    const localX = Math.round(point.x - layer.x);
    const localY = Math.round(point.y - layer.y);
    const area = settings.artHistory.area || 20;
    const style = settings.artHistory.style || 'tight-short';

    // Sample random point within area
    const sampleAngle = Math.random() * Math.PI * 2;
    const sampleDist = Math.random() * area;
    const sx = Math.max(0, Math.min(layer.width - 1, Math.round(localX + Math.cos(sampleAngle) * sampleDist)));
    const sy = Math.max(0, Math.min(layer.height - 1, Math.round(localY + Math.sin(sampleAngle) * sampleDist)));

    const pixel = snapCtx.getImageData(sx, sy, 1, 1).data;
    if (pixel[3] < 10) return;

    const rgba = `rgba(${pixel[0]}, ${pixel[1]}, ${pixel[2]}, ${(settings.brushOpacity / 100)})`;
    const dabLength = Math.max(4, settings.brushSize);

    ctx.save();
    this.clipSelection(ctx, selection, layer);
    ctx.fillStyle = rgba;
    ctx.strokeStyle = rgba;
    ctx.lineWidth = Math.max(1, settings.brushSize * 0.3);

    ctx.translate(sx, sy);

    if (style === 'dab') {
      ctx.beginPath();
      ctx.arc(0, 0, dabLength / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'curl') {
      ctx.beginPath();
      ctx.arc(0, 0, dabLength, 0, Math.PI * 1.25);
      ctx.stroke();
    } else {
      // Linear strokes with random angle
      const strokeAngle = Math.random() * Math.PI * 2;
      ctx.rotate(strokeAngle);
      ctx.beginPath();
      ctx.moveTo(-dabLength / 2, 0);
      ctx.lineTo(dabLength / 2, 0);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Calculate dynamic diameter from base size + pressure / jitter
   */
  private calculateDynamicSize(settings: ToolSettings, pressure = 1): number {
    let size = settings.brushSize;

    if (settings.pressureSizeEnabled || (settings.shapeDynamics.enabled && settings.shapeDynamics.control === 'pen-pressure')) {
      const minDia = (settings.shapeDynamics.minDiameter || 10) / 100;
      size = size * (minDia + (1 - minDia) * pressure);
    }

    if (settings.shapeDynamics.enabled && settings.shapeDynamics.sizeJitter > 0) {
      const jitter = Math.random() * (settings.shapeDynamics.sizeJitter / 100);
      size = Math.max(1, size * (1 - jitter));
    }

    return Math.max(1, size);
  }

  /**
   * Clip to active selection mask if present
   */
  private clipSelection(
    ctx: CanvasRenderingContext2D,
    selection: SelectionMask,
    layer: Layer
  ): void {
    if (!selection.active) return;

    if (selection.bounds) {
      ctx.beginPath();
      if (selection.type === 'ellipse') {
        ctx.ellipse(
          selection.bounds.x - layer.x + selection.bounds.width / 2,
          selection.bounds.y - layer.y + selection.bounds.height / 2,
          selection.bounds.width / 2,
          selection.bounds.height / 2,
          0,
          0,
          Math.PI * 2
        );
      } else {
        ctx.rect(
          selection.bounds.x - layer.x,
          selection.bounds.y - layer.y,
          selection.bounds.width,
          selection.bounds.height
        );
      }
      ctx.clip();
    }
  }

  /**
   * Erases contiguous or non-contiguous similar colors to transparency
   */
  public applyMagicEraser(
    layer: Layer,
    localX: number,
    localY: number,
    tolerance: number,
    contiguous: boolean,
    selection?: SelectionMask
  ): void {
    if (!layer.canvas || layer.locked || !layer.visible) return;
    const ctx = layer.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const width = layer.width;
    const height = layer.height;
    if (localX < 0 || localX >= width || localY < 0 || localY >= height) return;

    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    const startIdx = (localY * width + localX) * 4;
    const targetR = data[startIdx];
    const targetG = data[startIdx + 1];
    const targetB = data[startIdx + 2];
    const targetA = data[startIdx + 3];

    // Tolerance check
    const colorDist = (r: number, g: number, b: number, a: number) => {
      return Math.sqrt(
        (r - targetR) ** 2 +
          (g - targetG) ** 2 +
          (b - targetB) ** 2 +
          (a - targetA) ** 2
      );
    };

    const maxDist = (tolerance / 100) * 441.67; // max distance in 4D space

    if (contiguous) {
      // Flood fill BFS
      const visited = new Uint8Array(width * height);
      const queue: [number, number][] = [[localX, localY]];
      visited[localY * width + localX] = 1;

      while (queue.length > 0) {
        const [cx, cy] = queue.pop()!;
        const idx = (cy * width + cx) * 4;

        data[idx + 3] = 0; // Set alpha to 0

        const neighbors: [number, number][] = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];

        for (const [nx, ny] of neighbors) {
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const nPos = ny * width + nx;
            if (!visited[nPos]) {
              visited[nPos] = 1;
              const nIdx = nPos * 4;
              if (
                colorDist(data[nIdx], data[nIdx + 1], data[nIdx + 2], data[nIdx + 3]) <= maxDist
              ) {
                queue.push([nx, ny]);
              }
            }
          }
        }
      }
    } else {
      // Global non-contiguous erase
      for (let i = 0; i < data.length; i += 4) {
        if (colorDist(data[i], data[i + 1], data[i + 2], data[i + 3]) <= maxDist) {
          data[i + 3] = 0;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  private mapBlendModeToCanvasComposite(mode: BlendMode): GlobalCompositeOperation {
    switch (mode) {
      case 'multiply':
        return 'multiply';
      case 'screen':
        return 'screen';
      case 'overlay':
        return 'overlay';
      case 'darken':
        return 'darken';
      case 'lighten':
        return 'lighten';
      case 'color-dodge':
        return 'color-dodge';
      case 'color-burn':
        return 'color-burn';
      case 'hard-light':
        return 'hard-light';
      case 'soft-light':
        return 'soft-light';
      case 'difference':
        return 'difference';
      case 'exclusion':
        return 'exclusion';
      case 'hue':
        return 'hue';
      case 'saturation':
        return 'saturation';
      case 'color':
        return 'color';
      case 'luminosity':
        return 'luminosity';
      case 'clear':
        return 'destination-out';
      case 'behind':
        return 'destination-over';
      case 'normal':
      default:
        return 'source-over';
    }
  }
}

export const brushEngine = new BrushEngine();
