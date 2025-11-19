
import React, { useState, useMemo, useRef } from 'react';
import { PlotMode, DEFAULT_PALETTE, GeneratedPalette } from './types';
import { generateColorPoints } from './utils/colorUtils';
import { generateSmartPalette } from './utils/generationUtils';
import Controls from './components/Controls';
import SpectrumCanvas from './components/SpectrumCanvas';
import ResultsTable from './components/ResultsTable';
import { Pipette, Download } from 'lucide-react';

const App: React.FC = () => {
  const [rawInput, setRawInput] = useState<string>(DEFAULT_PALETTE);
  const [mode, setMode] = useState<PlotMode>(PlotMode.HS);
  const [fixedHue, setFixedHue] = useState<number>(0);
  
  // Void Map State
  const [showVoidMap, setShowVoidMap] = useState<boolean>(false);
  const [voidRadius, setVoidRadius] = useState<number>(60);
  
  // Generated Palette State
  const [generatedPalette, setGeneratedPalette] = useState<GeneratedPalette | null>(null);

  // Canvas Reference for export
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Memoize expensive parsing logic
  const points = useMemo(() => generateColorPoints(rawInput), [rawInput]);

  const handleExport = () => {
    if (canvasRef.current) {
      const link = document.createElement('a');
      link.download = `chroma-map-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = canvasRef.current.toDataURL('image/png');
      link.click();
    }
  };

  const handleGeneratePalette = () => {
    // Ensure void map is visible if user clicks generate
    if (!showVoidMap) setShowVoidMap(true);

    const result = generateSmartPalette(points, mode, fixedHue, voidRadius);
    setGeneratedPalette(result);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-12">
      
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Pipette className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 leading-none">ChromaMapper</h1>
              <p className="text-xs text-slate-500 font-medium mt-1">Professional HSV Spectrum Visualizer</p>
            </div>
          </div>
          <div className="hidden md:block">
            <a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">
              Documentation
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Controls (4 cols) */}
          <div className="lg:col-span-4 xl:col-span-3">
            <Controls 
              rawInput={rawInput}
              onInputChange={setRawInput}
              mode={mode}
              onModeChange={setMode}
              fixedHue={fixedHue}
              onHueChange={setFixedHue}
              plotCount={points.filter(p => p.isValid).length}
              showVoidMap={showVoidMap}
              onShowVoidMapChange={setShowVoidMap}
              voidRadius={voidRadius}
              onVoidRadiusChange={setVoidRadius}
              onGenerate={handleGeneratePalette}
              generatedPalette={generatedPalette}
            />
          </div>

          {/* Right Column: Visualizer & Data (8 cols) */}
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-8">
            
            {/* Top Row: Canvas Area */}
            <div className="bg-white p-1 rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center justify-center relative min-h-[500px]">
              
              {/* Export Button */}
              <div className="absolute top-4 right-4 z-10">
                <button 
                  onClick={handleExport}
                  className="flex items-center gap-2 px-3 py-2 bg-white/90 hover:bg-white border border-slate-200 rounded-lg shadow-sm text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-indigo-600 transition-all backdrop-blur-sm hover:shadow-md"
                  title="Save as PNG"
                >
                  <Download className="w-4 h-4" />
                  Export PNG
                </button>
              </div>
              
              <div className="p-4 w-full flex justify-center">
                <SpectrumCanvas 
                    ref={canvasRef}
                    mode={mode} 
                    points={points} 
                    fixedHue={fixedHue} 
                    width={500} 
                    height={500}
                    showVoidMap={showVoidMap}
                    voidRadius={voidRadius}
                />
              </div>
            </div>

            {/* Bottom Row: Table */}
            <div className="h-[400px]">
               <ResultsTable points={points} />
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
