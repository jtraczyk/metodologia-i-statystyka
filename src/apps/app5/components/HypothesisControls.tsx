/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HypothesisConfig, TestType, HypothesisDirection, ObservedSample } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { Sliders, Dices, RefreshCw, Zap, Gauge, ArrowRightLeft, ArrowUpRight } from 'lucide-react';

interface HypothesisControlsProps {
  config: HypothesisConfig;
  onChangeConfig: (updates: Partial<HypothesisConfig>) => void;
  onResample: () => void;
  observedSample: ObservedSample | null;
}

export const HypothesisControls: React.FC<HypothesisControlsProps> = ({
  config,
  onChangeConfig,
  onResample,
  observedSample,
}) => {
  const { testType, direction, cohensD, nPerGroup, alpha, showObservedSample } = config;

  return (
    <aside className="w-full bg-white rounded-xl border border-[#cfd8dd] shadow-2xs flex flex-col overflow-hidden text-[#344b57]">
      {/* SECTION 1: TYP TESTU I KIERUNEK HIPOTEZY */}
      <div className="p-4 border-b border-[#e2e7ea]">
        <label className="text-xs font-bold uppercase tracking-wider text-[#344b57] flex items-center gap-1.5 mb-2.5">
          <Zap className="w-3.5 h-3.5 text-[#ef9421]" />
          Typ testu i kierunek hipotezy
        </label>

        {/* Test Type: t-test vs z-test */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#f4f6f7] border border-[#dfe5e8] rounded-lg mb-3">
          <button
            type="button"
            onClick={() => onChangeConfig({ testType: 't-test' })}
            className={`py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer tabular-nums ${
              testType === 't-test'
                ? 'bg-[#344b57] text-white shadow-xs'
                : 'text-[#455a66] hover:text-[#1f2d35] hover:bg-white/60'
            }`}
          >
            Test <MathFormula math={`t\\;(df = ${2 * nPerGroup - 2})`} />
          </button>
          <button
            type="button"
            onClick={() => onChangeConfig({ testType: 'z-test' })}
            className={`py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
              testType === 'z-test'
                ? 'bg-[#344b57] text-white shadow-xs'
                : 'text-[#455a66] hover:text-[#1f2d35] hover:bg-white/60'
            }`}
          >
            Test <MathFormula math="z" /> (znane <MathFormula math="\sigma" />)
          </button>
        </div>

        {/* Direction: Two-sided vs One-sided */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-[#5a6c77]">
            Kierunek hipotezy alternatywnej <MathFormula math="H_1" />:
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#f4f6f7] border border-[#dfe5e8] rounded-lg text-xs">
            <button
              type="button"
              onClick={() => onChangeConfig({ direction: 'two-sided' })}
              className={`py-1.5 px-2 text-[11px] font-bold rounded-md transition-all cursor-pointer truncate ${
                direction === 'two-sided'
                  ? 'bg-white text-[#1f2d35] border border-[#cfd8dd] shadow-2xs'
                  : 'text-[#5a6c77] hover:text-[#1f2d35]'
              }`}
              title="Dwustronny: H1: μ1 ≠ μ2 (α podzielone po 2.5% na oba ogony)"
            >
              Dwustronny (≠)
            </button>
            <button
              type="button"
              onClick={() => onChangeConfig({ direction: 'greater' })}
              className={`py-1.5 px-2 text-[11px] font-bold rounded-md transition-all cursor-pointer truncate ${
                direction === 'greater'
                  ? 'bg-white text-[#1f2d35] border border-[#cfd8dd] shadow-2xs'
                  : 'text-[#5a6c77] hover:text-[#1f2d35]'
              }`}
              title="Jednostronny prawostronny: H1: μ2 > μ1 (całe α w prawym ogonie)"
            >
              Prawostronny (&gt;)
            </button>
            <button
              type="button"
              onClick={() => onChangeConfig({ direction: 'less' })}
              className={`py-1.5 px-2 text-[11px] font-bold rounded-md transition-all cursor-pointer truncate ${
                direction === 'less'
                  ? 'bg-white text-[#1f2d35] border border-[#cfd8dd] shadow-2xs'
                  : 'text-[#5a6c77] hover:text-[#1f2d35]'
              }`}
              title="Jednostronny lewostronny: H1: μ2 < μ1 (całe α w lewym ogonie)"
            >
              Lewostronny (&lt;)
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 2: WIELKOŚĆ EFEKTU (d COHENA) */}
      <div className="p-4 border-b border-[#e2e7ea]">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-bold text-[#1f2d35] flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-[#e28b1f]" />
            Wielkość efektu (d Cohena)
          </label>
          <span className="text-xs font-mono font-bold text-[#9a5508] px-2 py-0.5 bg-[#fef5e7] border border-[#f4cc92] rounded-md tabular-nums">
            d = {formatNum(cohensD, 2)}
          </span>
        </div>
        <input
          type="range"
          min="0.0"
          max="1.5"
          step="0.05"
          value={cohensD}
          onChange={(e) => onChangeConfig({ cohensD: parseFloat(e.target.value) })}
          className="w-full accent-[#ef9421] cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-[#6d7b83] mt-1 tabular-nums">
          <span>0.0 (Brak)</span>
          <span>0.2 (Mały)</span>
          <span>0.5 (Średni)</span>
          <span>0.8 (Duży)</span>
          <span>1.5</span>
        </div>

        {/* Quick Buttons for Cohens d */}
        <div className="grid grid-cols-4 gap-1.5 mt-2">
          {[
            { label: 'd = 0.0', val: 0.0 },
            { label: 'd = 0.2', val: 0.2 },
            { label: 'd = 0.5', val: 0.5 },
            { label: 'd = 0.8', val: 0.8 },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onChangeConfig({ cohensD: item.val })}
              className={`py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer tabular-nums ${
                Math.abs(cohensD - item.val) < 0.01
                  ? 'bg-[#344b57] text-white border-[#253640]'
                  : 'bg-[#f4f6f7] text-[#344b57] border-[#cfd8dd] hover:bg-[#e8edf0]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 3: LICZEBNOŚĆ PRÓBY (N NA GRUPĘ) */}
      <div className="p-4 border-b border-[#e2e7ea]">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-bold text-[#1f2d35]">
            Liczebność próby (n na grupę):
          </label>
          <span className="text-xs font-mono font-bold text-[#344b57] px-2 py-0.5 bg-[#f4f6f7] border border-[#cfd8dd] rounded-md tabular-nums">
            n = {nPerGroup} (łącznie N = {2 * nPerGroup})
          </span>
        </div>
        <input
          type="range"
          min="10"
          max="200"
          step="2"
          value={nPerGroup}
          onChange={(e) => onChangeConfig({ nPerGroup: parseInt(e.target.value, 10) })}
          className="w-full accent-[#344b57] cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-[#6d7b83] mt-1 tabular-nums">
          <span>10 (N=20)</span>
          <span>30 (N=60)</span>
          <span>86 (N=172)</span>
          <span>200 (N=400)</span>
        </div>

        {/* Quick Sample Sizes */}
        <div className="grid grid-cols-4 gap-1.5 mt-2">
          {[
            { label: 'n = 15', val: 15 },
            { label: 'n = 30', val: 30 },
            { label: 'n = 64', val: 64 },
            { label: 'n = 100', val: 100 },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onChangeConfig({ nPerGroup: item.val })}
              className={`py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer tabular-nums ${
                nPerGroup === item.val
                  ? 'bg-[#344b57] text-white border-[#253640]'
                  : 'bg-[#f4f6f7] text-[#344b57] border-[#cfd8dd] hover:bg-[#e8edf0]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 4: POZIOM ISTOTNOŚCI (ALFA) */}
      <div className="p-4 border-b border-[#e2e7ea]">
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-bold text-[#1f2d35]">
            Poziom istotności (Błąd I rodzaju α):
          </label>
          <span className="text-xs font-mono font-bold text-[#b91c1c] px-2 py-0.5 bg-[#fef2f2] rounded-md border border-[#fca5a5] tabular-nums">
            α = {alpha}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {[0.10, 0.05, 0.01, 0.001].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => onChangeConfig({ alpha: val })}
              className={`py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer tabular-nums ${
                alpha === val
                  ? 'bg-[#dc2626] text-white border-[#b91c1c] shadow-2xs'
                  : 'bg-[#f4f6f7] text-[#344b57] border-[#cfd8dd] hover:bg-[#e8edf0]'
              }`}
            >
              {val}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 5: SYMULACJA PRÓBY EMPIRYCZNEJ I WARTOŚĆ P */}
      <div className="p-4 flex flex-col gap-3 bg-[#f7f9fa]">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-[#1f2d35] flex items-center gap-1.5">
            <Dices className="w-3.5 h-3.5 text-[#2563eb]" />
            Eksperyment: losowa próba z populacji
          </label>
          <label className="flex items-center gap-1.5 text-xs font-medium text-[#455a66] cursor-pointer">
            <input
              type="checkbox"
              checked={showObservedSample}
              onChange={(e) => onChangeConfig({ showObservedSample: e.target.checked })}
              className="rounded accent-[#344b57] focus:ring-0 cursor-pointer"
            />
            <span>Pokaż na wykresie</span>
          </label>
        </div>

        {/* Resample Button */}
        <button
          type="button"
          onClick={onResample}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#e28b1f] hover:bg-[#cf7a12] text-white font-bold text-xs shadow-xs active:scale-[0.99] transition-all cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Wylosuj nową próbę empiryczną</span>
        </button>

        {/* Sample Statistics Display */}
        {observedSample && showObservedSample && (
          <div className="p-2.5 rounded-lg bg-white border border-[#cfd8dd] text-xs flex flex-col gap-1.5 tabular-nums">
            <div className="flex justify-between items-center text-[11px] text-[#5a6c77]">
              <span>
                Grupa 1: <MathFormula math={`\\bar{x}_1 = ${formatNum(observedSample.group1Mean, 2)}`} />
              </span>
              <span>
                Grupa 2: <MathFormula math={`\\bar{x}_2 = ${formatNum(observedSample.group2Mean, 2)}`} />
              </span>
            </div>
            <div className="flex justify-between items-center text-[11px] text-[#5a6c77]">
              <span>
                Różnica: <MathFormula math={`\\Delta\\bar{x} = ${formatNum(observedSample.diffMean, 2)}`} />
              </span>
              <span>
                Błąd <MathFormula math={`SE = ${formatNum(observedSample.seDiff, 3)}`} />
              </span>
            </div>
            <div className="pt-1 border-t border-[#e2e7ea] flex justify-between items-center font-semibold">
              <span className="text-[#1f2d35]">
                <MathFormula
                  math={`${testType === 'z-test' ? 'z' : 't'}_{\\text{obs}} = ${formatNum(observedSample.testStatistic, 3)}`}
                />
              </span>
              <span
                className={`px-2 py-0.5 rounded border ${
                  observedSample.isSignificant
                    ? 'bg-[#ecf7f4] text-[#1f5e54] border-[#84c5ba] font-bold'
                    : 'bg-[#f4f6f7] text-[#455a66] border-[#cfd8dd]'
                }`}
              >
                <MathFormula math={`p = ${formatNum(observedSample.pValue, 4)}`} />
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
