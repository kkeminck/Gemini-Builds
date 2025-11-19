
export enum PlotMode {
  HS = 'HS', // Hue vs Saturation
  HV = 'HV', // Hue vs Value
  SV = 'SV', // Saturation vs Value
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSV {
  h: number; // 0-360
  s: number; // 0-100
  v: number; // 0-100
}

export interface ColorPoint {
  id: string;
  originalHex: string; // The input string
  displayHex: string; // The formatted hex
  rgb: RGB;
  hsv: HSV;
  isValid: boolean;
}

export interface GeneratedPalette {
  colors: {
    hex: string;
    hsv: HSV;
    note: string;
  }[];
  type: string;
}

export const DEFAULT_PALETTE = `#007bff
#28a745
#dc3545
#ffc107
#6c757d
#333333
#cccccc
#ff00ff`;
