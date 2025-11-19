
import React from 'react';
import { PlotMode, GeneratedPalette } from '../types';
import { Layers, Sun, Palette, Map as MapIcon, Info, Sparkles, Copy, Check } from 'lucide-react';

interface ControlsProps {
  rawInput: string;
  onInputChange: (val: string) => void;
  mode: PlotMode;
  onModeChange: (mode: PlotMode) => void;
  fixedHue: number;
  onHueChange: (hue: number) => void;
  plotCount: number;
  showVoidMap: boolean;
  onShowVoidMapChange: (show: boolean) => void;
  voidRadius: number;
  onVoidRadiusChange: (radius: number) => void;
  onGenerate: () => void;
  generatedPalette: GeneratedPalette | null;
}

const Controls: React.FC<ControlsProps> = ({
  rawInput,
  onInputChange,
  mode,
  onModeChange,
  fixedHue,
  onHueChange,
  plotCount,
  showVoidMap,
  onShowVoidMapChange,
  voidRadius,
  onVoidRadiusChange,
  onGenerate,
  generatedPalette,
}) => {
  const [copiedHex, setCopiedHex] = React.useState<string | null>(null);

  const handleCopy = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 2000);
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Text Area Input */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-3">
          <label htmlFor="hexInput" className="flex items-center gap-2 text-sm font-bold text-slate-700 uppercase tracking-wider">
            <Palette className="w-4 h-4" />
            Input Colors
          </label>
          <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
            {plotCount} detected
          </span>
        </div>
        <textarea
          id="hexInput"
          value={rawInput}
          onChange={(e) => onInputChange(e.target.value)}
          rows={8}
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm text-slate-800 placeholder-slate-400 transition-all resize-none"
          placeholder={`#007bff\n#28a745\n...`}
        />
        <p className="mt-2 text-xs text-slate-500">
          Enter Hex codes (one per line). Invalid codes will be ignored.
        </p>
      </div>

      {/* Visualization Settings */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex-1 flex flex-col gap-6">
        
        {/* Projection Modes */}
        <div>
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Layers className="w-4 h-4" />
            Projection Mode
            </h3>
            
            <div className="space-y-3">
            <label className={`flex items-center p-3 rounded-lg border cursor-pointer transition-all ${mode === PlotMode.HS ? 'bg-indigo-50 border-indigo-300 ring-1 ring-indigo-300' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input 
                type="radio" 
                name="plotMode" 
                value={PlotMode.HS} 
                checked={mode === PlotMode.HS}
                onChange={() => onModeChange(PlotMode.HS)}
                className="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                />
                <div className="ml-3">
                <span className="block text-sm font-medium text-slate-900">Hue vs. Saturation</span>
                <span className="block text-xs text-slate-500">Standard color wheel slice.</span>
                </div>
            </label>

            <label className={`flex items-center p-3 rounded-lg border cursor-pointer transition-all ${mode === PlotMode.HV ? 'bg-indigo-50 border-indigo-300 ring-1 ring-indigo-300' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input 
                type="radio" 
                name="plotMode" 
                value={PlotMode.HV} 
                checked={mode === PlotMode.HV}
                onChange={() => onModeChange(PlotMode.HV)}
                className="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                />
                <div className="ml-3">
                <span className="block text-sm font-medium text-slate-900">Hue vs. Brightness</span>
                <span className="block text-xs text-slate-500">Rainbow waterfall.</span>
                </div>
            </label>

            <label className={`flex items-center p-3 rounded-lg border cursor-pointer transition-all ${mode === PlotMode.SV ? 'bg-indigo-50 border-indigo-300 ring-1 ring-indigo-300' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input 
                type="radio" 
                name="plotMode" 
                value={PlotMode.SV} 
                checked={mode === PlotMode.SV}
                onChange={() => onModeChange(PlotMode.SV)}
                className="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                />
                <div className="ml-3">
                <span className="block text-sm font-medium text-slate-900">Saturation vs. Brightness</span>
                <span className="block text-xs text-slate-500">Shades & Tints slice.</span>
                </div>
            </label>
            </div>

            {/* Hue Slider (Conditional) */}
            <div className={`mt-4 overflow-hidden transition-all duration-300 ${mode === PlotMode.SV ? 'opacity-100 max-h-32' : 'opacity-0 max-h-0'}`}>
            <div className="flex justify-between items-end mb-2">
                <label htmlFor="hueRange" className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                    <Sun className="w-3 h-3" />
                    Slice Hue Angle
                </label>
                <span className="text-indigo-600 font-mono font-bold text-sm bg-indigo-50 px-2 py-0.5 rounded">
                    {fixedHue}°
                </span>
            </div>
            <input 
                type="range" 
                id="hueRange"
                min="0" 
                max="360" 
                value={fixedHue} 
                onChange={(e) => onHueChange(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                style={{
                    background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)'
                }}
            />
            </div>
        </div>

        <hr className="border-slate-100" />

        {/* Generative Analysis Tools */}
        <div>
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <MapIcon className="w-4 h-4" />
                Gap Analysis
            </h3>
            
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-5">
                <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">Show Void Map</span>
                    <button 
                        onClick={() => onShowVoidMapChange(!showVoidMap)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${showVoidMap ? 'bg-indigo-600' : 'bg-slate-300'}`}
                    >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showVoidMap ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </div>

                <div className={`transition-all duration-300 ${showVoidMap ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                    <div className="flex justify-between items-end mb-2">
                        <label className="text-xs font-semibold text-slate-500">Influence Radius</label>
                        <span className="text-xs text-slate-700 font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">{voidRadius}px</span>
                    </div>
                    <input 
                        type="range" 
                        min="10" 
                        max="120" 
                        step="5"
                        value={voidRadius}
                        onChange={(e) => onVoidRadiusChange(Number(e.target.value))}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                    <p className="text-[10px] text-slate-400 mt-2 flex gap-1">
                        <Info className="w-3 h-3 shrink-0" />
                        Obscures used color clusters to reveal available spectrum gaps.
                    </p>

                    <button
                      onClick={onGenerate}
                      className="mt-5 w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                    >
                      <Sparkles className="w-4 h-4 text-indigo-300" />
                      Generate Void Palette
                    </button>

                    {generatedPalette && generatedPalette.colors.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-slate-200 animate-in fade-in slide-in-from-top-2">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold text-slate-600 uppercase">Proposed {generatedPalette.type}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {generatedPalette.colors.map((col, idx) => (
                            <div key={idx} className="flex items-center bg-white border border-slate-200 p-1 rounded-md gap-2 group hover:border-indigo-300 transition-colors">
                                <div className="w-8 h-8 rounded bg-slate-100 shadow-inner" style={{ backgroundColor: col.hex }} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-mono font-medium text-slate-800 truncate">{col.hex}</p>
                                    <p className="text-[10px] text-slate-400 truncate">{col.note}</p>
                                </div>
                                <button 
                                  onClick={() => handleCopy(col.hex)}
                                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-indigo-600"
                                >
                                  {copiedHex === col.hex ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};

export default Controls;
