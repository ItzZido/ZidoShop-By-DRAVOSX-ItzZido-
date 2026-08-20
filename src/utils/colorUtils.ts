// Color conversion, color dynamics, and blend mode utilities
import { BlendMode, ColorDynamics } from '../types';

export function hexToRgba(hex: string, alpha = 1): { r: number; g: number; b: number; a: number } {
  let c = hex.replace('#', '');
  if (c.length === 3) {
    c = c.split('').map((char) => char + char).join('');
  }
  const num = parseInt(c || '000000', 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
    a: Math.min(Math.max(alpha, 0), 1),
  };
}

export function rgbaToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => {
    const clamped = Math.min(255, Math.max(0, Math.round(n)));
    return clamped.toString(16).padStart(2, '0');
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (h >= 120 && h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    g = 0;
    b = c;
  } else if (h >= 300 && h < 360) {
    r = c;
    g = 0;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

export function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (max !== min) {
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, v: v * 100 };
}

export function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  v = Math.max(0, Math.min(100, v)) / 100;

  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (h >= 120 && h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    g = 0;
    b = c;
  } else if (h >= 300 && h < 360) {
    r = c;
    g = 0;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

/**
 * Color Replacement Tool:
 * Replaces hue and saturation of target pixel with brush color, preserving original luminosity.
 */
export function replaceColorPreservingLuminosity(
  targetR: number,
  targetG: number,
  targetB: number,
  brushR: number,
  brushG: number,
  brushB: number
): { r: number; g: number; b: number } {
  const targetHsl = rgbToHsl(targetR, targetG, targetB);
  const brushHsl = rgbToHsl(brushR, brushG, brushB);

  // Blend brush Hue & Saturation with target's original Luminosity
  return hslToRgb(brushHsl.h, brushHsl.s, targetHsl.l);
}

/**
 * Calculate dynamic color jitter based on Color Dynamics settings and pressure
 */
export function computeColorDynamics(
  fgHex: string,
  bgHex: string,
  colorDynamics: ColorDynamics,
  pressure = 1
): { r: number; g: number; b: number; hex: string } {
  if (!colorDynamics.enabled) {
    const base = hexToRgba(fgHex);
    return { r: base.r, g: base.g, b: base.b, hex: fgHex };
  }

  const fg = hexToRgba(fgHex);
  const bg = hexToRgba(bgHex);

  // 1. Foreground / Background blend jitter
  let blendRatio = 0;
  if (colorDynamics.foregroundBackgroundJitter > 0) {
    if (colorDynamics.control === 'pen-pressure') {
      blendRatio = (1 - pressure) * (colorDynamics.foregroundBackgroundJitter / 100);
    } else {
      blendRatio = Math.random() * (colorDynamics.foregroundBackgroundJitter / 100);
    }
  }

  let r = fg.r + (bg.r - fg.r) * blendRatio;
  let g = fg.g + (bg.g - fg.g) * blendRatio;
  let b = fg.b + (bg.b - fg.b) * blendRatio;

  // Convert to HSV for Hue, Saturation, Brightness jitters
  const hsv = rgbToHsv(r, g, b);

  if (colorDynamics.hueJitter > 0) {
    const hueDelta = (Math.random() * 2 - 1) * (colorDynamics.hueJitter / 100) * 180;
    hsv.h = (hsv.h + hueDelta + 360) % 360;
  }

  if (colorDynamics.saturationJitter > 0) {
    const satDelta = (Math.random() * 2 - 1) * colorDynamics.saturationJitter;
    hsv.s = Math.max(0, Math.min(100, hsv.s + satDelta));
  }

  if (colorDynamics.brightnessJitter > 0) {
    const briDelta = (Math.random() * 2 - 1) * colorDynamics.brightnessJitter;
    hsv.v = Math.max(0, Math.min(100, hsv.v + briDelta));
  }

  if (colorDynamics.purity !== 0) {
    hsv.s = Math.max(0, Math.min(100, hsv.s + colorDynamics.purity));
  }

  const rgb = hsvToRgb(hsv.h, hsv.s, hsv.v);
  return {
    r: rgb.r,
    g: rgb.g,
    b: rgb.b,
    hex: rgbaToHex(rgb.r, rgb.g, rgb.b),
  };
}

export function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  a1: number,
  r2: number,
  g2: number,
  b2: number,
  a2: number
): number {
  // Euclidean distance in RGBA space
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const da = (a1 - a2) * 255;
  return Math.sqrt(dr * dr + dg * dg + db * db + da * da);
}

/**
 * Mix two colors like wet oil paint (Mixer Brush)
 */
export function mixPaint(
  surfaceR: number,
  surfaceG: number,
  surfaceB: number,
  reservoirR: number,
  reservoirG: number,
  reservoirB: number,
  mixRatio: number // 0 (pure surface) to 1 (pure reservoir)
): { r: number; g: number; b: number } {
  return {
    r: Math.round(surfaceR + (reservoirR - surfaceR) * mixRatio),
    g: Math.round(surfaceG + (reservoirG - surfaceG) * mixRatio),
    b: Math.round(surfaceB + (reservoirB - surfaceB) * mixRatio),
  };
}
