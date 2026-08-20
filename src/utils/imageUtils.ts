import { Layer, BlendMode } from '../types';
import { hexToRgba } from './colorUtils';

export function createBlankCanvas(
  width: number,
  height: number,
  fillColor?: string
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width));
  canvas.height = Math.max(1, Math.floor(height));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx && fillColor && fillColor !== 'transparent') {
    ctx.fillStyle = fillColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

export function cloneCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const target = document.createElement('canvas');
  target.width = source.width;
  target.height = source.height;
  const ctx = target.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.drawImage(source, 0, 0);
  }
  return target;
}

/**
 * Flood Fill algorithm for Paint Bucket and Magic Wand selection
 */
export function floodFill(
  canvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  fillColor: string,
  tolerance = 32,
  contiguous = true,
  selectionCanvas?: HTMLCanvasElement
): void {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;
  startX = Math.floor(startX);
  startY = Math.floor(startY);

  if (startX < 0 || startX >= width || startY < 0 || startY >= height) return;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Optional selection mask restriction
  let maskData: Uint8ClampedArray | null = null;
  if (selectionCanvas) {
    const sCtx = selectionCanvas.getContext('2d', { willReadFrequently: true });
    if (sCtx) {
      maskData = sCtx.getImageData(0, 0, width, height).data;
    }
  }

  const startIndex = (startY * width + startX) * 4;
  const targetR = data[startIndex];
  const targetG = data[startIndex + 1];
  const targetB = data[startIndex + 2];
  const targetA = data[startIndex + 3];

  const fillRgba = hexToRgba(fillColor);
  const fillR = fillRgba.r;
  const fillG = fillRgba.g;
  const fillB = fillRgba.b;
  const fillA = Math.round(fillRgba.a * 255);

  // If clicking on same color and opacity
  if (
    Math.abs(targetR - fillR) <= tolerance &&
    Math.abs(targetG - fillG) <= tolerance &&
    Math.abs(targetB - fillB) <= tolerance &&
    Math.abs(targetA - fillA) <= tolerance
  ) {
    return;
  }

  const matchColor = (index: number): boolean => {
    // If mask is present, only match if mask pixel is active
    if (maskData && maskData[index + 3] < 128) {
      return false;
    }
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const a = data[index + 3];

    const diff = Math.sqrt(
      (r - targetR) ** 2 +
      (g - targetG) ** 2 +
      (b - targetB) ** 2 +
      ((a - targetA) * 0.5) ** 2
    );
    return diff <= tolerance;
  };

  if (!contiguous) {
    // Fill all matching pixels on entire canvas
    for (let i = 0; i < data.length; i += 4) {
      if (matchColor(i)) {
        data[i] = fillR;
        data[i + 1] = fillG;
        data[i + 2] = fillB;
        data[i + 3] = fillA;
      }
    }
    ctx.putImageData(imageData, 0, 0);
    return;
  }

  // Contiguous Queue-based flood fill
  const visited = new Uint8Array(width * height);
  const queue: [number, number][] = [[startX, startY]];
  visited[startY * width + startX] = 1;

  while (queue.length > 0) {
    const [x, y] = queue.pop()!;
    const idx = (y * width + x) * 4;

    data[idx] = fillR;
    data[idx + 1] = fillG;
    data[idx + 2] = fillB;
    data[idx + 3] = fillA;

    const neighbors: [number, number][] = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ];

    for (const [nx, ny] of neighbors) {
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const nIndex = ny * width + nx;
        if (!visited[nIndex]) {
          visited[nIndex] = 1;
          const pIdx = nIndex * 4;
          if (matchColor(pIdx)) {
            queue.push([nx, ny]);
          }
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Generate a binary selection mask from magic wand click
 */
export function generateMagicWandMask(
  canvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  tolerance = 32,
  contiguous = true
): HTMLCanvasElement {
  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const mCtx = mask.getContext('2d', { willReadFrequently: true });
  const srcCtx = canvas.getContext('2d', { willReadFrequently: true });
  if (!mCtx || !srcCtx) return mask;

  const width = canvas.width;
  const height = canvas.height;
  startX = Math.floor(startX);
  startY = Math.floor(startY);

  if (startX < 0 || startX >= width || startY < 0 || startY >= height) return mask;

  const srcData = srcCtx.getImageData(0, 0, width, height).data;
  const maskImg = mCtx.createImageData(width, height);
  const maskData = maskImg.data;

  const startIdx = (startY * width + startX) * 4;
  const targetR = srcData[startIdx];
  const targetG = srcData[startIdx + 1];
  const targetB = srcData[startIdx + 2];
  const targetA = srcData[startIdx + 3];

  const matchColor = (idx: number): boolean => {
    const r = srcData[idx];
    const g = srcData[idx + 1];
    const b = srcData[idx + 2];
    const a = srcData[idx + 3];
    const diff = Math.sqrt(
      (r - targetR) ** 2 +
      (g - targetG) ** 2 +
      (b - targetB) ** 2 +
      ((a - targetA) * 0.5) ** 2
    );
    return diff <= tolerance;
  };

  if (!contiguous) {
    for (let i = 0; i < srcData.length; i += 4) {
      if (matchColor(i)) {
        maskData[i] = 255;
        maskData[i + 1] = 255;
        maskData[i + 2] = 255;
        maskData[i + 3] = 255;
      }
    }
    mCtx.putImageData(maskImg, 0, 0);
    return mask;
  }

  const visited = new Uint8Array(width * height);
  const queue: [number, number][] = [[startX, startY]];
  visited[startY * width + startX] = 1;

  while (queue.length > 0) {
    const [x, y] = queue.pop()!;
    const idx = (y * width + x) * 4;
    maskData[idx] = 255;
    maskData[idx + 1] = 255;
    maskData[idx + 2] = 255;
    maskData[idx + 3] = 255;

    const neighbors: [number, number][] = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ];

    for (const [nx, ny] of neighbors) {
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const nIndex = ny * width + nx;
        if (!visited[nIndex]) {
          visited[nIndex] = 1;
          if (matchColor(nIndex * 4)) {
            queue.push([nx, ny]);
          }
        }
      }
    }
  }

  mCtx.putImageData(maskImg, 0, 0);
  return mask;
}

/**
 * Composite entire layer stack into a single canvas for export or rendering
 */
export function compositeLayers(
  layers: Layer[],
  width: number,
  height: number,
  backgroundColor = 'transparent'
): HTMLCanvasElement {
  const output = document.createElement('canvas');
  output.width = width;
  output.height = height;
  const ctx = output.getContext('2d', { willReadFrequently: true });
  if (!ctx) return output;

  // Background
  if (backgroundColor && backgroundColor !== 'transparent') {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  // Draw layers from bottom to top
  for (const layer of layers) {
    if (!layer.visible) continue;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity / 100));
    ctx.globalCompositeOperation = getCanvasCompositeOperation(layer.blendMode);

    ctx.translate(layer.x + layer.width / 2, layer.y + layer.height / 2);
    if (layer.rotation) {
      ctx.rotate((layer.rotation * Math.PI) / 180);
    }
    ctx.translate(-layer.width / 2, -layer.height / 2);

    if (layer.type === 'raster' && layer.canvas) {
      ctx.drawImage(layer.canvas, 0, 0, layer.width, layer.height);
    } else if (layer.type === 'text' && layer.text) {
      ctx.font = `${layer.fontStyle || 'normal'} ${layer.fontWeight || 'normal'} ${layer.fontSize || 32}px ${layer.fontFamily || 'Inter, sans-serif'}`;
      ctx.fillStyle = layer.textColor || '#000000';
      ctx.textBaseline = 'top';
      ctx.textAlign = (layer.textAlign || 'left') as CanvasTextAlign;
      
      const lines = layer.text.split('\n');
      const lineHeight = (layer.fontSize || 32) * (layer.lineHeight || 1.2);
      const textX = layer.textAlign === 'center' ? layer.width / 2 : layer.textAlign === 'right' ? layer.width : 0;
      
      lines.forEach((line, index) => {
        ctx.fillText(line, textX, index * lineHeight);
      });
    }

    ctx.restore();
  }

  return output;
}

export function getCanvasCompositeOperation(blendMode: BlendMode): GlobalCompositeOperation {
  switch (blendMode) {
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
    case 'normal':
    default:
      return 'source-over';
  }
}
