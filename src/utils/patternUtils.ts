// Procedural Pattern generator for Pattern Stamp Tool and Texture dynamics

export interface PatternDefinition {
  id: string;
  name: string;
  nameAr: string;
  category: 'Geometric' | 'Textures' | 'Artistic';
  canvas: HTMLCanvasElement;
}

const patternCache: Map<string, HTMLCanvasElement> = new Map();

export function getPatternCanvas(patternId: string, scale = 1): HTMLCanvasElement {
  const cacheKey = `${patternId}_${scale}`;
  if (patternCache.has(cacheKey)) {
    return patternCache.get(cacheKey)!;
  }

  const baseSize = Math.max(8, Math.round(32 * (scale / 100)));
  const canvas = document.createElement('canvas');
  canvas.width = baseSize;
  canvas.height = baseSize;
  const ctx = canvas.getContext('2d');

  if (!ctx) return canvas;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, baseSize, baseSize);

  switch (patternId) {
    case 'dots': {
      ctx.fillStyle = '#222222';
      const r = Math.max(1.5, baseSize * 0.15);
      ctx.beginPath();
      ctx.arc(baseSize / 2, baseSize / 2, r, 0, Math.PI * 2);
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.arc(baseSize, 0, r, 0, Math.PI * 2);
      ctx.arc(0, baseSize, r, 0, Math.PI * 2);
      ctx.arc(baseSize, baseSize, r, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'grid': {
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = Math.max(1, baseSize * 0.05);
      ctx.strokeRect(0, 0, baseSize, baseSize);
      break;
    }
    case 'carbon': {
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(0, 0, baseSize, baseSize);
      ctx.fillStyle = '#333333';
      ctx.fillRect(0, 0, baseSize / 2, baseSize / 2);
      ctx.fillRect(baseSize / 2, baseSize / 2, baseSize / 2, baseSize / 2);
      ctx.fillStyle = '#444444';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(baseSize / 2, baseSize / 2);
      ctx.moveTo(baseSize / 2, baseSize / 2);
      ctx.lineTo(baseSize, baseSize);
      ctx.stroke();
      break;
    }
    case 'diagonal': {
      ctx.strokeStyle = '#222222';
      ctx.lineWidth = Math.max(1.5, baseSize * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, baseSize);
      ctx.lineTo(baseSize, 0);
      ctx.moveTo(-baseSize / 2, baseSize / 2);
      ctx.lineTo(baseSize / 2, -baseSize / 2);
      ctx.moveTo(baseSize / 2, baseSize * 1.5);
      ctx.lineTo(baseSize * 1.5, baseSize / 2);
      ctx.stroke();
      break;
    }
    case 'checker': {
      ctx.fillStyle = '#111111';
      ctx.fillRect(0, 0, baseSize / 2, baseSize / 2);
      ctx.fillRect(baseSize / 2, baseSize / 2, baseSize / 2, baseSize / 2);
      break;
    }
    case 'weave': {
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(0, 0, baseSize, baseSize);
      ctx.strokeStyle = '#999999';
      ctx.lineWidth = Math.max(1, baseSize * 0.06);
      for (let i = 0; i < baseSize; i += baseSize / 4) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, baseSize);
        ctx.moveTo(0, i);
        ctx.lineTo(baseSize, i);
        ctx.stroke();
      }
      break;
    }
    case 'noise': {
      const imgData = ctx.createImageData(baseSize, baseSize);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const val = Math.floor(Math.random() * 255);
        imgData.data[i] = val;
        imgData.data[i + 1] = val;
        imgData.data[i + 2] = val;
        imgData.data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
      break;
    }
    case 'stars': {
      ctx.fillStyle = '#0a0a14';
      ctx.fillRect(0, 0, baseSize, baseSize);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 8; i++) {
        const sx = Math.random() * baseSize;
        const sy = Math.random() * baseSize;
        const sr = Math.random() * (baseSize * 0.06) + 0.5;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'wood': {
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(0, 0, baseSize, baseSize);
      ctx.strokeStyle = '#5c3a1e';
      ctx.lineWidth = Math.max(1, baseSize * 0.05);
      for (let y = 0; y < baseSize; y += baseSize / 5) {
        ctx.beginPath();
        ctx.moveTo(0, y + Math.sin(y) * 2);
        ctx.bezierCurveTo(baseSize * 0.33, y + 4, baseSize * 0.66, y - 4, baseSize, y + 2);
        ctx.stroke();
      }
      break;
    }
    case 'floral': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, baseSize, baseSize);
      ctx.fillStyle = '#e11d48';
      const cx = baseSize / 2;
      const cy = baseSize / 2;
      const r = baseSize * 0.2;
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(0, 0, baseSize / 2, baseSize / 2);
      break;
    }
  }

  patternCache.set(cacheKey, canvas);
  return canvas;
}

export const AVAILABLE_PATTERNS = [
  { id: 'dots', name: 'Polka Dots', nameAr: 'نقاط دائرية', category: 'Geometric' },
  { id: 'grid', name: 'Fine Grid', nameAr: 'شبكة مربعات', category: 'Geometric' },
  { id: 'carbon', name: 'Carbon Fiber', nameAr: 'ألياف الكربون', category: 'Textures' },
  { id: 'diagonal', name: 'Diagonal Pinstripes', nameAr: 'خطوط مائلة', category: 'Geometric' },
  { id: 'checker', name: 'Checkerboard', nameAr: 'رقعة الشطرنج', category: 'Geometric' },
  { id: 'weave', name: 'Canvas Weave', nameAr: 'نسيج القماش', category: 'Textures' },
  { id: 'noise', name: 'Film Grain Noise', nameAr: 'حبيبات التشويش', category: 'Textures' },
  { id: 'stars', name: 'Stardust Constellation', nameAr: 'نجوم وفضاء', category: 'Artistic' },
  { id: 'wood', name: 'Wood Grain', nameAr: 'نقش الخشب', category: 'Textures' },
  { id: 'floral', name: 'Floral Damask', nameAr: 'نقش الورود', category: 'Artistic' },
] as const;
