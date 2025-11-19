import { ColorPoint, HSV, PlotMode } from '../types';
import { hsvToRgb } from './colorUtils';

const CANVAS_SIZE = 500;

// Helper to convert RGB object to Hex string
const rgbToHex = (r: number, g: number, b: number): string => {
  const toHex = (c: number) => {
    const hex = Math.round(c).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

export interface GeneratedColor {
  hex: string;
  hsv: HSV;
  note: string;
}

// Calculates the visual distance in pixels on the 500x500 canvas
const getVisualDistance = (hsv1: HSV, hsv2: HSV, mode: PlotMode): number => {
  let x1 = 0, y1 = 0, x2 = 0, y2 = 0;

  if (mode === PlotMode.HS) {
    // X = Hue, Y = Saturation
    x1 = (hsv1.h / 360) * CANVAS_SIZE;
    y1 = CANVAS_SIZE - (hsv1.s / 100) * CANVAS_SIZE;
    x2 = (hsv2.h / 360) * CANVAS_SIZE;
    y2 = CANVAS_SIZE - (hsv2.s / 100) * CANVAS_SIZE;
  } else if (mode === PlotMode.HV) {
    // X = Hue, Y = Value
    x1 = (hsv1.h / 360) * CANVAS_SIZE;
    y1 = CANVAS_SIZE - (hsv1.v / 100) * CANVAS_SIZE;
    x2 = (hsv2.h / 360) * CANVAS_SIZE;
    y2 = CANVAS_SIZE - (hsv2.v / 100) * CANVAS_SIZE;
  } else if (mode === PlotMode.SV) {
    // X = Saturation, Y = Value
    x1 = (hsv1.s / 100) * CANVAS_SIZE;
    y1 = CANVAS_SIZE - (hsv1.v / 100) * CANVAS_SIZE;
    x2 = (hsv2.s / 100) * CANVAS_SIZE;
    y2 = CANVAS_SIZE - (hsv2.v / 100) * CANVAS_SIZE;
  }
  
  return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
};

// Validates if a candidate point is visually "allowed":
// 1. Must be outside 'radiusPx' of ALL existing points (Void Check).
// 2. Must be outside a separation radius of ALL currently generated points (Self-Collision Check).
const isPositionValid = (
  candidate: HSV,
  existingPoints: ColorPoint[],
  currentPalette: GeneratedColor[],
  mode: PlotMode,
  fixedHue: number,
  radiusPx: number
): boolean => {
  
  // 1. Check against existing dataset (The Void Check)
  for (const p of existingPoints) {
    if (!p.isValid) continue;

    // SV Mode Filter: Ignore points visually far from current hue slice
    if (mode === PlotMode.SV) {
      const distHue = Math.abs(p.hsv.h - fixedHue);
      const effectiveDist = Math.min(distHue, 360 - distHue);
      if (effectiveDist > 15) continue;
    }

    const dist = getVisualDistance(candidate, p.hsv, mode);
    if (dist < radiusPx) return false; // Collision with used area
  }

  // 2. Check against newly generated points (Self-Collision Check)
  // This ensures the palette colors are distinct from each other
  for (const p of currentPalette) {
    const dist = getVisualDistance(candidate, p.hsv, mode);
    
    // We use a separation radius. 
    // It can be the same as the void radius, or slightly smaller to allow clustering if desired.
    // Here we enforce decent separation (min 40px or 80% of void radius)
    const separation = Math.max(40, radiusPx * 0.8);
    
    if (dist < separation) return false; // Collision with another generated color
  }

  return true;
};

export const generateSmartPalette = (
  existingPoints: ColorPoint[],
  mode: PlotMode,
  fixedHue: number,
  radiusPx: number
): { colors: GeneratedColor[], type: string } => {
  
  const makeColor = (h: number, s: number, v: number, note: string): GeneratedColor => {
    const hNorm = ((h % 360) + 360) % 360;
    const rgb = hsvToRgb(hNorm, s, v);
    return {
      hex: rgbToHex(rgb.r, rgb.g, rgb.b),
      hsv: { h: hNorm, s, v },
      note
    };
  };

  // 1. Find a valid "Seed" in the void
  let seedHSV: HSV | null = null;
  let attempts = 0;
  const MAX_ATTEMPTS = 2000;

  while (!seedHSV && attempts < MAX_ATTEMPTS) {
    attempts++;
    const cand: HSV = { h: 0, s: 0, v: 0 };
    
    if (mode === PlotMode.HS) {
      cand.h = Math.random() * 360;
      cand.s = 10 + Math.random() * 90;
      cand.v = 100;
    } else if (mode === PlotMode.HV) {
      cand.h = Math.random() * 360;
      cand.s = 100;
      cand.v = 20 + Math.random() * 80;
    } else {
      cand.h = fixedHue;
      cand.s = Math.random() * 100;
      cand.v = Math.random() * 100;
    }

    if (isPositionValid(cand, existingPoints, [], mode, fixedHue, radiusPx)) {
      seedHSV = cand;
    }
  }

  if (!seedHSV) {
    return { colors: [], type: 'No Void Space Found' };
  }

  const seedColor = makeColor(seedHSV.h, seedHSV.s, seedHSV.v, 'Seed (Void)');
  const baseH = seedHSV.h;

  // 2. Attempt Strategies
  // We check if the harmony points also land in valid void space.
  
  // Strategy A: Split Complementary
  // (Base, Base+150, Base+210, Base+30)
  if (mode !== PlotMode.SV) {
    const p = [seedColor];
    const candidates = [
      { h: baseH + 150, s: seedHSV.s, v: seedHSV.v, note: 'Split Comp 1' },
      { h: baseH + 210, s: seedHSV.s, v: seedHSV.v, note: 'Split Comp 2' },
      { h: baseH + 30,  s: seedHSV.s, v: seedHSV.v, note: 'Analogous Accent' }
    ];

    let valid = true;
    for (const c of candidates) {
      const cHSV = { h: ((c.h % 360)+360)%360, s: c.s, v: c.v };
      if (isPositionValid(cHSV, existingPoints, p, mode, fixedHue, radiusPx)) {
        p.push(makeColor(c.h, c.s, c.v, c.note));
      } else {
        valid = false;
        break;
      }
    }

    if (valid && p.length === 4) {
      return { colors: p, type: 'Split Complementary' };
    }
  }

  // Strategy B: Analogous
  // (Base, Base+30, Base-30, Base+60)
  if (mode !== PlotMode.SV) {
    const p = [seedColor];
    const candidates = [
      { h: baseH + 30, s: seedHSV.s, v: seedHSV.v, note: 'Analogous +30' },
      { h: baseH - 30, s: seedHSV.s, v: seedHSV.v, note: 'Analogous -30' },
      { h: baseH + 60, s: seedHSV.s, v: seedHSV.v, note: 'Analogous +60' }
    ];

    let valid = true;
    for (const c of candidates) {
      const cHSV = { h: ((c.h % 360)+360)%360, s: c.s, v: c.v };
      if (isPositionValid(cHSV, existingPoints, p, mode, fixedHue, radiusPx)) {
        p.push(makeColor(c.h, c.s, c.v, c.note));
      } else {
        valid = false;
        break;
      }
    }

    if (valid && p.length === 4) {
      return { colors: p, type: 'Analogous' };
    }
  }

  // Strategy C: Triadic
  // (Base, Base+120, Base+240, Base-30)
  if (mode !== PlotMode.SV) {
    const p = [seedColor];
    const candidates = [
      { h: baseH + 120, s: seedHSV.s, v: seedHSV.v, note: 'Triad 1' },
      { h: baseH + 240, s: seedHSV.s, v: seedHSV.v, note: 'Triad 2' },
      { h: baseH - 30,  s: seedHSV.s, v: seedHSV.v, note: 'Accent' }
    ];

    let valid = true;
    for (const c of candidates) {
      const cHSV = { h: ((c.h % 360)+360)%360, s: c.s, v: c.v };
      if (isPositionValid(cHSV, existingPoints, p, mode, fixedHue, radiusPx)) {
        p.push(makeColor(c.h, c.s, c.v, c.note));
      } else {
        valid = false;
        break;
      }
    }

    if (valid && p.length === 4) {
      return { colors: p, type: 'Triadic' };
    }
  }

  // Fallback Strategy: Random Walk in Void
  // If structured harmonies are blocked by used space, find any 3 distinct points that fit in the void.
  const fallbackPalette = [seedColor];
  attempts = 0;
  
  while (fallbackPalette.length < 4 && attempts < 2000) {
    attempts++;
    const cand: HSV = { h: 0, s: 0, v: 0 };

    if (mode === PlotMode.HS) {
      cand.h = Math.random() * 360;
      cand.s = 10 + Math.random() * 90;
      cand.v = 100;
    } else if (mode === PlotMode.HV) {
      cand.h = Math.random() * 360;
      cand.s = 100;
      cand.v = 20 + Math.random() * 80;
    } else {
      cand.h = fixedHue;
      cand.s = Math.random() * 100;
      cand.v = Math.random() * 100;
    }

    if (isPositionValid(cand, existingPoints, fallbackPalette, mode, fixedHue, radiusPx)) {
      fallbackPalette.push(makeColor(cand.h, cand.s, cand.v, 'Void Discovery'));
    }
  }

  return { colors: fallbackPalette, type: 'Void Exploration' };
};
