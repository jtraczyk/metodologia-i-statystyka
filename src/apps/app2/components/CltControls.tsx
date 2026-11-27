import React from 'react';
import {
  PopulationConfig,
  PopulationType,
  CltDisplaySettings,
} from '../types';
import {
  Play,
  Pause,
  RotateCcw,
  Sliders,
  Sparkles,
  Zap,
  Eye,
  Layers,
} from 'lucide-react';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';

interface CltControlsProps {
  population: PopulationConfig;
  onChangePopulation: (updates: Partial<PopulationConfig>) => void;
  sampleSizeN: number;
  onChangeSampleSizeN: (n: number) => void;
  displaySettings: CltDisplaySettings;
  onUpdateDisplaySettings: (updates: Partial<CltDisplaySettings>) => void;
  onSampleOne: () => void;
  onSampleBatch: (count: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onClearSamples: () => void;
  isAnimating: boolean;
  kSamples: number;
  meanOfMeans?: number;
  sdOfMeans?: number;
}

export const CltControls: React.FC<CltControlsProps> = ({
  population,
  onChangePopulation,
  sampleSizeN,
  onChangeSampleSizeN,
  displaySettings,
  onUpdateDisplaySettings,
  onSampleOne,
  onSampleBatch,
  isPlaying,
  onTogglePlay,
  onClearSamples,
  isAnimating,
  kSamples,
  meanOfMeans,
  sdOfMeans,
}) => {
  const theoreticalSE = population.sd / Math.sqrt(sampleSizeN);

  return (
    <aside className="bg-white rounded-xl border border-[#cfd8dd] shadow-xs p-4 sm:p-5 flex flex-col gap-5 sticky top-20 text-[#344b57]">
      {/* 1. PRIMARY SAMPLING ACTIONS */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[#1f2d35] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#ef9421]" />
            Menu losowania prób
          </label>
          <span className="text-xs font-semibold text-[#5a6c77]">
            Liczba wylosowanych prób: <strong className="text-[#1f2d35] font-mono tabular-nums text-sm">{kSamples}</strong>
          </span>
        </div>

        {/* Big Single Sample Button */}
        <button
          type="button"
          onClick={onSampleOne}
          disabled={isAnimating && !isPlaying}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm text-white shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 bg-[#344b57] hover:bg-[#253640]"
          title="Pobierz 1 próbkę z animacją uśredniania i spadania punktu do dolnego rozkładu"
        >
          <Sparkles className="w-4 h-4 text-[#ef9421]" />
          <span>Pobierz 1 próbkę</span>
          <span className="text-xs font-normal opacity-80">(animacja)</span>
        </button>

        {/* Batch Buttons Grid */}
        <div className="grid grid-cols-4 gap-1.5 mt-2">
          {[5, 30, 100, 1000].map((batchSize) => (
            <button
              key={`batch-btn-${batchSize}`}
              type="button"
              onClick={() => onSampleBatch(batchSize)}
              disabled={isAnimating && !isPlaying}
              className="flex items-center justify-center py-2 rounded-lg font-bold text-xs font-mono tabular-nums bg-[#f4f6f7] hover:bg-[#e8edf0] border border-[#cfd8dd] text-[#344b57] transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-50"
              title={`Pobierz ${batchSize} prób z animowanym spadaniem punktów na dolny wykres`}
            >
              +{batchSize}
            </button>
          ))}
        </div>

        {/* Auto Continuous Play & Clear Buttons */}
        <div className="flex items-center justify-between gap-2 mt-2.5 pt-2.5 border-t border-[#e2e7ea]">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
              isPlaying
                ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-white border-[#b91c1c]'
                : 'bg-[#f4f6f7] hover:bg-[#e8edf0] text-[#344b57] border-[#cfd8dd]'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="truncate">{isPlaying ? 'Zatrzymaj' : 'Ciągłe losowanie'}</span>
          </button>

          <button
            type="button"
            onClick={onClearSamples}
            disabled={kSamples === 0}
            className="flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold text-[#5a6c77] hover:text-[#1f2d35] bg-[#f4f6f7] hover:bg-[#e8edf0] border border-[#cfd8dd] transition-colors cursor-pointer disabled:opacity-40"
            title="Usuń dotychczas wylosowane próby (K = 0)"
          >
            <RotateCcw className="w-3 h-3 text-[#6d7b83]" />
            <span>Wyczyść</span>
          </button>
        </div>
      </div>

      <hr className="border-[#e2e7ea]" />

      {/* 2. SAMPLE SIZE (N) */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="sample-size-slider" className="text-xs font-bold text-[#1f2d35] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#344b57]" />
            <span>
              Wielkość próby (<MathFormula math="n" />):
            </span>
          </label>
          <span className="text-base font-extrabold text-[#1f2d35] tabular-nums">
            <MathFormula math={`n = ${sampleSizeN}`} />
          </span>
        </div>

        <input
          id="sample-size-slider"
          type="range"
          min="2"
          max="100"
          value={sampleSizeN}
          onChange={(e) => onChangeSampleSizeN(parseInt(e.target.value, 10))}
          className="w-full h-2 bg-[#cfd8dd] rounded-lg appearance-none cursor-pointer focus:outline-hidden accent-[#344b57]"
        />

        {/* Quick select buttons */}
        <div className="flex flex-wrap items-center gap-1 mt-2">
          {[2, 5, 10, 25, 30, 50, 100].map((nVal) => {
            const isSelected = sampleSizeN === nVal;
            return (
              <button
                key={`preset-n-${nVal}`}
                type="button"
                onClick={() => onChangeSampleSizeN(nVal)}
                className={`px-2 py-0.5 text-[11px] rounded-md font-mono tabular-nums font-semibold transition-colors cursor-pointer border ${
                  isSelected
                    ? 'bg-[#344b57] text-white border-[#253640]'
                    : 'bg-[#f4f6f7] text-[#344b57] border-[#dfe5e8] hover:bg-[#e8edf0]'
                }`}
              >
                {nVal}
              </button>
            );
          })}
        </div>

        <div className="mt-2 text-[11px] text-[#7c4306] bg-[#fef5e7] p-2 rounded-lg border border-[#f4cc92] flex items-center justify-between gap-2">
          <span>Teoretyczny błąd:</span>
          <strong className="tabular-nums text-[#9a5508]">
            <MathFormula math={`SE = \\frac{\\sigma}{\\sqrt{n}} = ${formatNum(theoreticalSE, 2)}`} />
          </strong>
        </div>
      </div>

      <hr className="border-[#e2e7ea]" />

      {/* 3. POPULATION SHAPE & PARAMETERS */}
      <div>
        <label className="text-xs font-bold text-[#1f2d35] mb-1.5 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-[#344b57]" />
          Rozkład populacji:
        </label>
        <div className="grid grid-cols-2 gap-1.5 mb-3">
          {[
            { id: 'normal', name: 'Normalny' },
            { id: 'skewed', name: 'Prawoskośny' },
            { id: 'uniform', name: 'Jednostajny' },
            { id: 'bimodal', name: 'Dwumodalny' },
          ].map((shape) => {
            const active = population.type === shape.id;
            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => onChangePopulation({ type: shape.id as PopulationType })}
                className={`px-2.5 py-1.5 text-xs rounded-lg border text-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#344b57] border-[#253640] text-white font-bold'
                    : 'bg-[#fafbfc] border-[#cfd8dd] text-[#344b57] font-medium hover:bg-[#f4f6f7]'
                }`}
              >
                {shape.name}
              </button>
            );
          })}
        </div>

        {/* Population Sliders */}
        <div className="space-y-2.5">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-[#5a6c77]">
                Średnia (<MathFormula math="\mu" />):
              </span>
              <span className="font-bold font-mono tabular-nums text-[#1f2d35]">{formatNum(population.mean, 1)}</span>
            </div>
            <input
              type="range"
              min="20"
              max="80"
              step="1"
              value={population.mean}
              onChange={(e) => onChangePopulation({ mean: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-[#cfd8dd] rounded-lg appearance-none cursor-pointer focus:outline-hidden accent-[#344b57]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-[#5a6c77]">
                Odchylenie (<MathFormula math="\sigma" />):
              </span>
              <span className="font-bold font-mono tabular-nums text-[#1f2d35]">{formatNum(population.sd, 1)}</span>
            </div>
            <input
              type="range"
              min="5"
              max="20"
              step="0.5"
              value={population.sd}
              onChange={(e) => onChangePopulation({ sd: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-[#cfd8dd] rounded-lg appearance-none cursor-pointer focus:outline-hidden accent-[#344b57]"
            />
          </div>
        </div>
      </div>

      <hr className="border-[#e2e7ea]" />

      {/* 4. DISPLAY OPTIONS */}
      <div>
        <label className="text-xs font-bold text-[#1f2d35] mb-1.5 flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-[#344b57]" />
          Elementy wykresu:
        </label>
        <div className="flex flex-col gap-1.5 text-xs text-[#344b57]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={displaySettings.showTheoreticalCurve}
              onChange={(e) => onUpdateDisplaySettings({ showTheoreticalCurve: e.target.checked })}
              className="rounded accent-[#344b57]"
            />
            <span>Krzywa teoretyczna CTG</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={displaySettings.showStandardErrorBands}
              onChange={(e) => onUpdateDisplaySettings({ showStandardErrorBands: e.target.checked })}
              className="rounded accent-[#344b57]"
            />
            <span>
              Pasma błędu standardowego (<MathFormula math="\pm 1\,SE,\; \pm 2\,SE" />)
            </span>
          </label>
        </div>
      </div>
    </aside>
  );
};
