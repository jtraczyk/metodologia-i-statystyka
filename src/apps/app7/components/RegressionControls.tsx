/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { RegressionAnalysis, RegressionConfig } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import {
  Dices,
  Sliders,
  Users,
  PlusCircle,
  Trash2,
  Eye,
  CheckSquare,
  Square,
  AlertTriangle,
  Tag,
  Box,
  TrendingUp,
} from 'lucide-react';

interface RegressionControlsProps {
  config: RegressionConfig;
  analysis: RegressionAnalysis;
  customPointCount: number;
  onChangeConfig: (updates: Partial<RegressionConfig>) => void;
  onResampleData: () => void;
  onAddOutlierPreset: () => void;
  onClearCustomPoints: () => void;
}

export const RegressionControls: React.FC<RegressionControlsProps> = ({
  config,
  analysis,
  customPointCount,
  onChangeConfig,
  onResampleData,
  onAddOutlierPreset,
  onClearCustomPoints,
}) => {
  const {
    mode,
    x1Label,
    x2Label,
    yLabel,
    sampleSizeN,
    slope1,
    slope2,
    predictorCorr,
    noiseSD,
    alpha,
    showResiduals,
    showPlane,
    highlightInfluential,
    customPointY,
  } = config;

  const isMultiple = mode === 'multiple';
  const vif = analysis.model2.predictors[0]?.vif ?? 1;
  const highVif = isMultiple && vif >= 5;

  return (
    <aside className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-4 sm:p-5 flex flex-col gap-4 sticky top-20 text-[#344b57]">
      {/* 1. Mode Switch: 1 Predictor (2D) vs 2 Predictors (3D) */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#344b57] block mb-2">
          Model regresji
        </span>
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#f4f6f7] border border-[#dfe5e8] rounded-lg">
          <button
            type="button"
            onClick={() => onChangeConfig({ mode: 'simple' })}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'simple'
                ? 'bg-[#344b57] text-white shadow-2xs'
                : 'text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span>1 predyktor (2D)</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeConfig({ mode: 'multiple' })}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'multiple'
                ? 'bg-[#344b57] text-white shadow-2xs'
                : 'text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span>2 predyktory (3D)</span>
          </button>
        </div>
      </div>

      {/* 2. Editable Variable Names */}
      <div className="space-y-2 p-3 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8]">
        <div className="text-xs font-bold text-[#344b57] flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-[#2a7b6f]" />
          <span>Nazwy zmiennych w badaniu</span>
        </div>

        <div className="space-y-1.5 text-xs">
          <div>
            <label htmlFor="var-x1" className="block text-[11px] font-semibold text-[#5a6c77] mb-0.5">
              Predyktor <MathFormula math="X_1" />:
            </label>
            <input
              id="var-x1"
              type="text"
              maxLength={32}
              value={x1Label}
              onChange={(e) => onChangeConfig({ x1Label: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#cfd8dd] text-xs font-medium text-[#1f2d35] focus:outline-none focus:ring-2 focus:ring-[#ef9421]"
            />
          </div>

          {isMultiple && (
            <div>
              <label htmlFor="var-x2" className="block text-[11px] font-semibold text-[#5a6c77] mb-0.5">
                Predyktor <MathFormula math="X_2" />:
              </label>
              <input
                id="var-x2"
                type="text"
                maxLength={32}
                value={x2Label}
                onChange={(e) => onChangeConfig({ x2Label: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#cfd8dd] text-xs font-medium text-[#1f2d35] focus:outline-none focus:ring-2 focus:ring-[#ef9421]"
              />
            </div>
          )}

          <div>
            <label htmlFor="var-y" className="block text-[11px] font-semibold text-[#5a6c77] mb-0.5">
              Zmienna wyjaśniana <MathFormula math="Y" />:
            </label>
            <input
              id="var-y"
              type="text"
              maxLength={32}
              value={yLabel}
              onChange={(e) => onChangeConfig({ yLabel: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#cfd8dd] text-xs font-medium text-[#1f2d35] focus:outline-none focus:ring-2 focus:ring-[#ef9421]"
            />
          </div>
        </div>
      </div>

      {/* 3. Resample CTA + Sample Size N */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#344b57] flex items-center gap-1.5">
            <Dices className="w-3.5 h-3.5 text-[#e28b1f]" />
            Próba badawcza
          </span>
          <span className="text-xs font-semibold text-[#5a6c77] tabular-nums">
            <MathFormula math={`N = ${analysis.nTotal}`} />
          </span>
        </div>

        <button
          type="button"
          onClick={onResampleData}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-[#e28b1f] hover:bg-[#cf7a12] text-white transition-all shadow-2xs active:scale-[0.98] cursor-pointer"
        >
          <Dices className="w-4 h-4 text-white" />
          <span>Wylosuj nową próbę</span>
        </button>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="reg-n-slider" className="text-xs font-bold text-[#344b57] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#5a6c77]" />
              <span>
                Liczebność próby (<MathFormula math="n" />):
              </span>
            </label>
            <span className="text-sm font-extrabold text-[#1f2d35] font-mono tabular-nums">
              {sampleSizeN}
            </span>
          </div>
          <input
            id="reg-n-slider"
            type="range"
            min="15"
            max="150"
            step="5"
            value={sampleSizeN}
            onChange={(e) => onChangeConfig({ sampleSizeN: parseInt(e.target.value, 10) })}
            className="w-full h-2 bg-[#dfe5e8] rounded-lg appearance-none cursor-pointer accent-[#344b57]"
          />
          <div className="flex flex-wrap items-center gap-1 mt-1.5">
            {[20, 35, 45, 75, 120].map((nVal) => (
              <button
                key={`n-${nVal}`}
                type="button"
                onClick={() => onChangeConfig({ sampleSizeN: nVal })}
                className={`px-2 py-0.5 text-[11px] rounded-md font-mono font-semibold transition-colors cursor-pointer tabular-nums ${
                  sampleSizeN === nVal
                    ? 'bg-[#344b57] text-white'
                    : 'bg-[#f4f6f7] text-[#344b57] hover:bg-[#e8edf0]'
                }`}
              >
                {nVal}
              </button>
            ))}
          </div>
        </div>
      </div>

      <hr className="border-[#eef2f4]" />

      {/* 4. Population Slopes, Collinearity, and Noise Sliders */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-[#344b57] flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-[#2a7b6f]" />
          <span>Parametry zależności i szumu</span>
        </div>

        {/* Slope 1 */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="slope-x1" className="text-xs font-semibold text-[#344b57] truncate pr-2">
              Efekt <MathFormula math="X_1" /> (<MathFormula math="\beta_1" />):
            </label>
            <span className="text-xs font-mono font-bold text-[#1f2d35] tabular-nums">
              {slope1 >= 0 ? `+${formatNum(slope1, 2)}` : formatNum(slope1, 2)}
            </span>
          </div>
          <input
            id="slope-x1"
            type="range"
            min="-0.90"
            max="0.90"
            step="0.05"
            value={slope1}
            onChange={(e) => onChangeConfig({ slope1: parseFloat(e.target.value) })}
            className="w-full h-2 bg-[#dfe5e8] rounded-lg appearance-none cursor-pointer accent-[#344b57]"
          />
        </div>

        {/* Slope 2 & Collinearity (2 predictors only) */}
        {isMultiple && (
          <>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="slope-x2" className="text-xs font-semibold text-[#344b57] truncate pr-2">
                  Efekt <MathFormula math="X_2" /> (<MathFormula math="\beta_2" />):
                </label>
                <span className="text-xs font-mono font-bold text-[#1f2d35] tabular-nums">
                  {slope2 >= 0 ? `+${formatNum(slope2, 2)}` : formatNum(slope2, 2)}
                </span>
              </div>
              <input
                id="slope-x2"
                type="range"
                min="-0.90"
                max="0.90"
                step="0.05"
                value={slope2}
                onChange={(e) => onChangeConfig({ slope2: parseFloat(e.target.value) })}
                className="w-full h-2 bg-[#dfe5e8] rounded-lg appearance-none cursor-pointer accent-[#2a7b6f]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="pred-corr" className="text-xs font-semibold text-[#344b57]">
                  Korelacja predyktorów (<MathFormula math="r_{X_1,X_2}" />):
                </label>
                <span
                  className={`text-xs font-mono font-bold tabular-nums ${
                    highVif ? 'text-[#b91c1c]' : 'text-[#1f2d35]'
                  }`}
                >
                  {predictorCorr >= 0 ? `+${formatNum(predictorCorr, 2)}` : formatNum(predictorCorr, 2)}
                </span>
              </div>
              <input
                id="pred-corr"
                type="range"
                min="-0.92"
                max="0.92"
                step="0.02"
                value={predictorCorr}
                onChange={(e) => onChangeConfig({ predictorCorr: parseFloat(e.target.value) })}
                className="w-full h-2 bg-[#dfe5e8] rounded-lg appearance-none cursor-pointer accent-[#e28b1f]"
              />
              {highVif && (
                <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-[#fef2f2] border border-[#fca5a5] text-[11px] text-[#991b1b] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#dc2626]" />
                  <span>
                    Wysoka współliniowość (<MathFormula math={`\\text{VIF} = ${formatNum(vif, 2)}`} />)!
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {/* Residual Noise SD */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="noise-sd" className="text-xs font-semibold text-[#344b57]">
              Błąd losowy / szum (<MathFormula math="\sigma_\varepsilon" />):
            </label>
            <span className="text-xs font-mono font-bold text-[#1f2d35] tabular-nums">
              {formatNum(noiseSD, 0)}
            </span>
          </div>
          <input
            id="noise-sd"
            type="range"
            min="2"
            max="22"
            step="1"
            value={noiseSD}
            onChange={(e) => onChangeConfig({ noiseSD: parseInt(e.target.value, 10) })}
            className="w-full h-2 bg-[#dfe5e8] rounded-lg appearance-none cursor-pointer accent-[#5a6c77]"
          />
        </div>
      </div>

      <hr className="border-[#eef2f4]" />

      {/* 5. Custom Data Points & Display Toggles */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#344b57] flex items-center gap-1.5">
            <PlusCircle className="w-3.5 h-3.5 text-[#e28b1f]" />
            <span>Własne obserwacje</span>
          </span>
          <span className="text-xs font-mono font-bold text-[#9a5508] tabular-nums">
            {customPointCount} dod.
          </span>
        </div>

        {isMultiple ? (
          <div className="p-2.5 rounded-lg bg-[#fef5e7] border border-[#f4cc92] space-y-2">
            <p className="text-[11px] text-[#7c4306] leading-snug">
              Kliknij w siatkę podstawy wykresu 3D, aby dodać punkt na ustalonej wysokości <MathFormula math="Y" />:
            </p>
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#7c4306] mb-1">
                <span>
                  Wysokość nowego punktu (<MathFormula math="Y" />):
                </span>
                <span className="font-mono font-bold tabular-nums">{customPointY}</span>
              </div>
              <input
                type="range"
                min="5"
                max="95"
                step="1"
                value={customPointY}
                onChange={(e) => onChangeConfig({ customPointY: parseInt(e.target.value, 10) })}
                className="w-full h-1.5 bg-[#f4cc92] rounded-lg appearance-none cursor-pointer accent-[#e28b1f]"
              />
            </div>
          </div>
        ) : (
          <p className="text-[11px] leading-snug bg-[#fef5e7] border border-[#f4cc92] rounded-lg p-2.5 text-[#7c4306]">
            Kliknij puste pole wykresu 2D, aby dodać punkt. Przeciągnij punkt własny lub kliknij go, aby usunąć.
          </p>
        )}

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onAddOutlierPreset}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold text-[#7c4306] bg-[#fef5e7] hover:bg-[#fde9cb] border border-[#f4cc92] transition-colors cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Dodaj punkt wpływowy (outlier)</span>
          </button>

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
        </div>

        {/* Display Options */}
        <div className="pt-1 space-y-1.5">
          <div className="text-[11px] font-bold text-[#5a6c77] flex items-center gap-1.5 mb-1">
            <Eye className="w-3.5 h-3.5" />
            <span>Opcje wykresu</span>
          </div>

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
              Pokaż reszty (<MathFormula math="y_i - \hat{y}_i" />)
            </span>
          </button>

          {isMultiple && (
            <button
              type="button"
              onClick={() => onChangeConfig({ showPlane: !showPlane })}
              className="w-full flex items-center gap-2 p-2 rounded-lg bg-[#f7f9fa] hover:bg-[#eef2f4] border border-[#dfe5e8] text-xs font-medium text-[#344b57] transition-colors cursor-pointer text-left"
            >
              {showPlane ? (
                <CheckSquare className="w-4 h-4 text-[#2a7b6f] shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-[#8d9da6] shrink-0" />
              )}
              <span>Pokaż płaszczyznę MNK</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onChangeConfig({ highlightInfluential: !highlightInfluential })}
            className="w-full flex items-center gap-2 p-2 rounded-lg bg-[#f7f9fa] hover:bg-[#eef2f4] border border-[#dfe5e8] text-xs font-medium text-[#344b57] transition-colors cursor-pointer text-left"
          >
            {highlightInfluential ? (
              <CheckSquare className="w-4 h-4 text-[#dc2626] shrink-0" />
            ) : (
              <Square className="w-4 h-4 text-[#8d9da6] shrink-0" />
            )}
            <span>
              Wyróżnij wpływowe (<MathFormula math={`D_i > ${formatNum(analysis.cooksThreshold, 2)}`} />)
            </span>
          </button>
        </div>

        {/* Alpha Level */}
        <div>
          <span className="block text-[11px] font-bold text-[#5a6c77] mb-1">
            Poziom istotności (<MathFormula math="\alpha" />):
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {([0.05, 0.01, 0.001] as const).map((aVal) => (
              <button
                key={`alpha-${aVal}`}
                type="button"
                onClick={() => onChangeConfig({ alpha: aVal })}
                className={`py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                  alpha === aVal
                    ? 'bg-[#344b57] border-[#344b57] text-white'
                    : 'bg-[#f4f6f7] border-[#dfe5e8] text-[#344b57] hover:bg-[#e8edf0]'
                }`}
              >
                <MathFormula math={`\\alpha = ${aVal}`} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
