/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CorrelationConfig, CorrelationResults } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { Dices, Sliders, Users, PlusCircle, Trash2, Eye, CheckSquare, Square } from 'lucide-react';

interface CorrelationControlsProps {
  config: CorrelationConfig;
  results: CorrelationResults;
  customPointCount: number;
  onChangeConfig: (updates: Partial<CorrelationConfig>) => void;
  onResampleData: () => void;
  onClearCustomPoints: () => void;
}

export const CorrelationControls: React.FC<CorrelationControlsProps> = ({
  config,
  results,
  customPointCount,
  onChangeConfig,
  onResampleData,
  onClearCustomPoints,
}) => {
  const { targetR, sampleSizeN, alpha, showRegressionLine, showResiduals } = config;

  return (
    <aside className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-4 sm:p-5 flex flex-col gap-5 sticky top-20 text-[#344b57]">
      {/* 1. Primary Data Randomization CTA */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#344b57] flex items-center gap-1.5">
            <Dices className="w-3.5 h-3.5 text-[#e28b1f]" />
            Generator próby losowej
          </span>
          <span className="text-xs font-semibold text-[#5a6c77] tabular-nums">
            <MathFormula math={`N = ${results.nTotal}`} />
          </span>
        </div>

        <button
          type="button"
          onClick={onResampleData}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-[#e28b1f] hover:bg-[#cf7a12] text-white transition-all shadow-2xs active:scale-[0.98] cursor-pointer"
        >
          <Dices className="w-4 h-4 text-white" />
          <span>Wylosuj nowe dane</span>
        </button>
      </div>

      <hr className="border-[#eef2f4]" />

      {/* 2. Correlation r Slider (Moves individual points smoothly) */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="target-r-slider" className="text-xs font-bold text-[#344b57] flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[#2a7b6f]" />
            <span>
              Korelacja próby bazowej (<MathFormula math="r" />):
            </span>
          </label>
          <span className="text-base font-extrabold text-[#1f2d35] font-mono tabular-nums">
            {targetR >= 0 ? `+${formatNum(targetR, 2)}` : formatNum(targetR, 2)}
          </span>
        </div>

        <input
          id="target-r-slider"
          type="range"
          min="-0.99"
          max="0.99"
          step="0.01"
          value={targetR}
          onChange={(e) => onChangeConfig({ targetR: parseFloat(e.target.value) })}
          className="w-full h-2 bg-[#dfe5e8] rounded-lg appearance-none cursor-pointer focus:outline-hidden accent-[#344b57]"
        />

        {/* Quick presets for r */}
        <div className="grid grid-cols-5 gap-1.5 mt-2">
          {[-0.8, -0.5, 0, 0.5, 0.8].map((rVal) => {
            const isSelected = Math.abs(targetR - rVal) < 0.015;
            return (
              <button
                key={`preset-r-${rVal}`}
                type="button"
                onClick={() => onChangeConfig({ targetR: rVal })}
                className={`py-1 rounded-lg text-[11px] font-mono font-semibold border transition-colors cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-[#344b57] border-[#344b57] text-white'
                    : 'bg-[#f4f6f7] border-[#dfe5e8] text-[#344b57] hover:bg-[#e8edf0]'
                }`}
              >
                {rVal > 0 ? `+${rVal.toFixed(1)}` : rVal.toFixed(1)}
              </button>
            );
          })}
        </div>

        <div className="mt-2 p-2 rounded-lg bg-[#f7f9fa] border border-[#dfe5e8] text-[11px] text-[#5a6c77] flex items-center justify-between gap-2 tabular-nums">
          <span>
            Empiryczne <MathFormula math="r" />:
          </span>
          <span className="font-semibold text-[#1f2d35]">
            <MathFormula math={`r = ${formatNum(results.r, 3)},\\; R^2 = ${(results.rSquared * 100).toFixed(1)}\\%`} />
          </span>
        </div>
      </div>

      <hr className="border-[#eef2f4]" />

      {/* 3. Declared Sample Size (n) */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="sample-n-slider" className="text-xs font-bold text-[#344b57] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#5a6c77]" />
            <span>
              Zdeklarowana liczebność (<MathFormula math="n" />):
            </span>
          </label>
          <span className="text-base font-extrabold text-[#1f2d35] font-mono tabular-nums">
            <MathFormula math={`n = ${sampleSizeN}`} />
          </span>
        </div>

        <input
          id="sample-n-slider"
          type="range"
          min="5"
          max="200"
          step="1"
          value={sampleSizeN}
          onChange={(e) => onChangeConfig({ sampleSizeN: parseInt(e.target.value, 10) })}
          className="w-full h-2 bg-[#dfe5e8] rounded-lg appearance-none cursor-pointer focus:outline-hidden accent-[#344b57]"
        />

        <div className="flex flex-wrap items-center gap-1 mt-2">
          {[10, 20, 35, 50, 100, 150].map((nVal) => {
            const isSelected = sampleSizeN === nVal;
            return (
              <button
                key={`preset-n-${nVal}`}
                type="button"
                onClick={() => onChangeConfig({ sampleSizeN: nVal })}
                className={`px-2 py-0.5 text-[11px] rounded-md font-mono font-semibold transition-colors cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-[#344b57] text-white'
                    : 'bg-[#f4f6f7] text-[#344b57] hover:bg-[#e8edf0]'
                }`}
              >
                {nVal}
              </button>
            );
          })}
        </div>

        <div className="mt-2 text-[11px] text-[#5a6c77] bg-[#f7f9fa] p-2 rounded-lg border border-[#dfe5e8] flex justify-between items-center tabular-nums">
          <span>
            Stopnie swobody (<MathFormula math="df = N - 2" />):
          </span>
          <strong className="text-[#1f2d35]">
            <MathFormula math={`df = ${results.df}`} />
          </strong>
        </div>
      </div>

      <hr className="border-[#eef2f4]" />

      {/* 4. Custom Points Management & Display Options */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#344b57] flex items-center gap-1.5">
            <PlusCircle className="w-3.5 h-3.5 text-[#e28b1f]" />
            Własne punkty na wykresie
          </span>
          <span className="text-xs font-mono font-bold text-[#9a5508] tabular-nums">
            {customPointCount} dod.
          </span>
        </div>

        <p className="text-[11px] leading-snug bg-[#fef5e7] border border-[#f4cc92] rounded-lg p-2.5 text-[#7c4306]">
          Kliknij dowolne miejsce na wykresie, aby dodać własny punkt. Przeciągnij dodany punkt myszką lub kliknij go, aby usunąć.
        </p>

        {customPointCount > 0 && (
          <button
            type="button"
            onClick={onClearCustomPoints}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold text-[#b91c1c] bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fca5a5] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Usuń własne punkty ({customPointCount})</span>
          </button>
        )}

        {/* Display toggles */}
        <div className="pt-1 space-y-1.5">
          <div className="text-[11px] font-bold text-[#5a6c77] flex items-center gap-1.5 mb-1">
            <Eye className="w-3.5 h-3.5" />
            Opcje wykresu i testu
          </div>

          <button
            type="button"
            onClick={() => onChangeConfig({ showRegressionLine: !showRegressionLine })}
            className="w-full flex items-center gap-2 p-2 rounded-lg bg-[#f7f9fa] hover:bg-[#eef2f4] border border-[#dfe5e8] text-xs font-medium text-[#344b57] transition-colors cursor-pointer text-left"
          >
            {showRegressionLine ? (
              <CheckSquare className="w-4 h-4 text-[#2a7b6f] shrink-0" />
            ) : (
              <Square className="w-4 h-4 text-[#8d9da6] shrink-0" />
            )}
            <span>Linia najlepszego dopasowania (MNK)</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeConfig({ showResiduals: !showResiduals })}
            className="w-full flex items-center gap-2 p-2 rounded-lg bg-[#f7f9fa] hover:bg-[#eef2f4] border border-[#dfe5e8] text-xs font-medium text-[#344b57] transition-colors cursor-pointer text-left"
          >
            {showResiduals ? (
              <CheckSquare className="w-4 h-4 text-[#2a7b6f] shrink-0" />
            ) : (
              <Square className="w-4 h-4 text-[#8d9da6] shrink-0" />
            )}
            <span>
              Pokaż reszty regresji (<MathFormula math="y_i - \hat{y}_i" />)
            </span>
          </button>
        </div>

        {/* Significance level alpha */}
        <div>
          <span className="block text-[11px] font-bold text-[#5a6c77] mb-1">
            Poziom istotności (<MathFormula math="\alpha" />):
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {([0.10, 0.05, 0.01] as const).map((aVal) => {
              const isSelected = alpha === aVal;
              return (
                <button
                  key={`alpha-${aVal}`}
                  type="button"
                  onClick={() => onChangeConfig({ alpha: aVal })}
                  className={`py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    isSelected
                      ? 'bg-[#344b57] border-[#344b57] text-white'
                      : 'bg-[#f4f6f7] border-[#dfe5e8] text-[#344b57] hover:bg-[#e8edf0]'
                  }`}
                >
                  <MathFormula math={`\\alpha = ${aVal.toFixed(2)}`} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
