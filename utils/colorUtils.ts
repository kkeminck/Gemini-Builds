import { RGB, HSV } from '../types';

// Converts a hex string to RGB object
export const hexToRgb = (hex: string): RGB | null => {
  const cleanHex = hex.replace('#', '').trim();
  if (!/^[0-9A-F]{3}$|^[0-9A-F]{6}$/i.test(cleanHex)) return null;

  let bigint: number;
  if (cleanHex.length === 3) {
    bigint = parseInt(
      cleanHex.split('').map((char) => char + char).join(''),
      16
    );
  } else {
    bigint = parseInt(cleanHex, 16);
  }

  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;

  return { r, g, b };
};

// Converts RGB to HSV
export const rgbToHsv = (r: number, g: number, b: number): HSV => {
  const rN = r / 255;
  const gN = g / 255;
  const bN = b / 255;

  const max = Math.max(rN, gN, bN);
  const min = Math.min(rN, gN, bN);
  const d = max - min;

  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (max !== min) {
    switch (max) {
      case rN:
        h = (gN - bN) / d + (gN < bN ? 6 : 0);
        break;
      case gN:
        h = (bN - rN) / d + 2;
        break;
      case bN:
        h = (rN - gN) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    v: Math.round(v * 100),
  };
};

// Converts HSV to RGB (used for drawing the background gradients)
export const hsvToRgb = (h: number, s: number, v: number): RGB => {
  const hN = h / 360;
  const sN = s / 100;
  const vN = v / 100;

  let r = 0, g = 0, b = 0;
  const i = Math.floor(hN * 6);
  const f = hN * 6 - i;
  const p = vN * (1 - sN);
  const q = vN * (1 - f * sN);
  const t = vN * (1 - (1 - f) * sN);

  switch (i % 6) {
    case 0: r = vN; g = t; b = p; break;
    case 1: r = q; g = vN; b = p; break;
    case 2: r = p; g = vN; b = t; break;
    case 3: r = p; g = q; b = vN; break;
    case 4: r = t; g = p; b = vN; break;
    case 5: r = vN; g = p; b = q; break;
  }

  return {
    r: Math.round(Math.min(255, Math.max(0, r * 255))),
    g: Math.round(Math.min(255, Math.max(0, g * 255))),
    b: Math.round(Math.min(255, Math.max(0, b * 255))),
  };
};

export const generateColorPoints = (input: string): import('../types').ColorPoint[] => {
  return input
    .split(/[\n,]+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((hexString, index) => {
      const rgb = hexToRgb(hexString);
      if (rgb) {
        const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
        return {
          id: `${index}-${hexString}`,
          originalHex: hexString,
          displayHex: hexString.startsWith('#') ? hexString.toUpperCase() : `#${hexString.toUpperCase()}`,
          rgb,
          hsv,
          isValid: true,
        };
      }
      return {
        id: `${index}-invalid`,
        originalHex: hexString,
        displayHex: '#000000',
        rgb: { r: 0, g: 0, b: 0 },
        hsv: { h: 0, s: 0, v: 0 },
        isValid: false,
      };
    });
};
