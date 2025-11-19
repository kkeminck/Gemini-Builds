
import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { ColorPoint, PlotMode } from '../types';
import { hsvToRgb } from '../utils/colorUtils';

interface SpectrumCanvasProps {
  mode: PlotMode;
  points: ColorPoint[];
  fixedHue: number;
  width?: number;
  height?: number;
  showVoidMap: boolean;
  voidRadius: number;
}

const SpectrumCanvas = forwardRef<HTMLCanvasElement, SpectrumCanvasProps>(({
  mode,
  points,
  fixedHue,
  width = 500,
  height = 500,
  showVoidMap,
  voidRadius,
}, ref) => {
  const internalCanvasRef = useRef<HTMLCanvasElement>(null);

  useImperativeHandle(ref, () => internalCanvasRef.current!);

  useEffect(() => {
    const canvas = internalCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Handle High DPI screens
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    
    // CSS size for layout
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const drawBackground = () => {
      const imgData = ctx.createImageData(width, height);
      const data = imgData.data;

      const widthInv = 1 / width;
      const heightInv = 1 / height;

      for (let y = 0; y < height; y++) {
        const yNorm = y * heightInv; 
        
        for (let x = 0; x < width; x++) {
          const xNorm = x * widthInv;

          let h = 0, s = 0, v = 0;

          if (mode === PlotMode.HS) {
            h = xNorm * 360;
            s = (1 - yNorm) * 100;
            v = 100;
          } else if (mode === PlotMode.HV) {
            h = xNorm * 360;
            s = 100;
            v = (1 - yNorm) * 100;
          } else if (mode === PlotMode.SV) {
            h = fixedHue;
            s = xNorm * 100;
            v = (1 - yNorm) * 100;
          }

          const { r, g, b } = hsvToRgb(h, s, v);

          const index = (y * width + x) * 4;
          data[index] = r;
          data[index + 1] = g;
          data[index + 2] = b;
          data[index + 3] = 255; 
        }
      }
      
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = width;
      tempCanvas.height = height;
      const tempCtx = tempCanvas.getContext('2d');
      if (tempCtx) {
        tempCtx.putImageData(imgData, 0, 0);
        ctx.drawImage(tempCanvas, 0, 0, width, height);
      }
    };

    const drawVoidMap = () => {
        if (!showVoidMap) return;

        // Create an offscreen canvas for the mask
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = width;
        maskCanvas.height = height;
        const maskCtx = maskCanvas.getContext('2d');

        if (maskCtx) {
            // INVERTED VOID MAP LOGIC:
            // Goal: Obscure the "used" areas (clusters around points) with a semi-opaque layer,
            // leaving the "unused" areas (the void) clear to show the vibrant spectrum.
            
            // 1. Draw the shape of the "used" areas (Union of point radii)
            // We draw opaque black circles first to create the geometry.
            maskCtx.fillStyle = '#000000';
            
            points.filter(p => p.isValid).forEach(({ hsv }) => {
                let x = 0, y = 0;
                let shouldDraw = true;
                
                if (mode === PlotMode.HS) {
                    x = (hsv.h / 360) * width;
                    y = height - (hsv.s / 100) * height;
                } else if (mode === PlotMode.HV) {
                    x = (hsv.h / 360) * width;
                    y = height - (hsv.v / 100) * height;
                } else if (mode === PlotMode.SV) {
                    // Only include points near this Hue slice
                    const dist = Math.abs(hsv.h - fixedHue);
                    const wrapDist = 360 - dist;
                    const effectiveDist = Math.min(dist, wrapDist);
                    
                    if (effectiveDist > 15) shouldDraw = false;
                    
                    x = (hsv.s / 100) * width;
                    y = height - (hsv.v / 100) * height;
                }

                if (shouldDraw) {
                    maskCtx.beginPath();
                    maskCtx.arc(x, y, voidRadius, 0, 2 * Math.PI);
                    maskCtx.fill();
                }
            });

            // 2. Color the shape
            // Use 'source-in' to replace the black pixels with our mask color (frosted white).
            // Everything else (transparent background) remains transparent.
            maskCtx.globalCompositeOperation = 'source-in';
            maskCtx.fillStyle = 'rgba(255, 255, 255, 0.92)'; // High opacity white to hide the spectrum under used areas
            maskCtx.fillRect(0, 0, width, height);

            // 3. Draw the resulting mask onto the main canvas
            ctx.save();
            // Add a drop shadow to give the mask some depth/separation from the void
            ctx.shadowColor = 'rgba(0,0,0,0.15)';
            ctx.shadowBlur = 12;
            ctx.drawImage(maskCanvas, 0, 0);
            ctx.restore();
        }
    };

    const drawPoints = () => {
      ctx.lineWidth = 2;
      const radius = 6;

      points.filter(p => p.isValid).forEach(({ displayHex, hsv }) => {
        let x = 0, y = 0;
        let shouldDraw = true;
        
        if (mode === PlotMode.HS) {
            x = (hsv.h / 360) * width;
            y = height - (hsv.s / 100) * height;
        } else if (mode === PlotMode.HV) {
            x = (hsv.h / 360) * width;
            y = height - (hsv.v / 100) * height;
        } else if (mode === PlotMode.SV) {
            const dist = Math.abs(hsv.h - fixedHue);
            const wrapDist = 360 - dist;
            const effectiveDist = Math.min(dist, wrapDist);
            
            if (effectiveDist > 15) {
                if (effectiveDist > 30) shouldDraw = false;
                else ctx.globalAlpha = 0.2;
            }
            
            x = (hsv.s / 100) * width;
            y = height - (hsv.v / 100) * height;
        }

        if (shouldDraw) {
            ctx.shadowColor = "rgba(0,0,0,0.5)";
            ctx.shadowBlur = 4;
            
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, 2 * Math.PI);
            ctx.fillStyle = displayHex;
            ctx.fill();
            
            ctx.shadowBlur = 0;
            ctx.strokeStyle = hsv.v > 60 ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.8)';
            ctx.stroke();
            
            ctx.globalAlpha = 1.0;
        }
      });
    };

    drawBackground();
    drawVoidMap(); // Draw mask
    drawPoints();  // Draw points on top

  }, [mode, points, fixedHue, width, height, showVoidMap, voidRadius]);

  return (
    <canvas 
      ref={internalCanvasRef} 
      className="rounded-xl shadow-lg border border-slate-200 cursor-crosshair bg-white touch-none w-full h-auto max-w-[500px]"
    />
  );
});

SpectrumCanvas.displayName = 'SpectrumCanvas';

export default SpectrumCanvas;
