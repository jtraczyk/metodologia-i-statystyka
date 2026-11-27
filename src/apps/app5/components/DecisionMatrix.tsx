/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HypothesisCalculations, ObservedSample, HypothesisConfig } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { CheckCircle2, AlertOctagon, HelpCircle, ShieldCheck } from 'lucide-react';

interface DecisionMatrixProps {
  config: HypothesisConfig;
  calculations: HypothesisCalculations;
  observedSample: ObservedSample | null;
}

export const DecisionMatrix: React.FC<DecisionMatrixProps> = ({
  config,
  calculations,
  observedSample,
}) => {
  const { alphaActual, beta, power } = calculations;
  const { alpha } = config;

  return (
    <div className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-4 sm:p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-[#1f2d35] text-sm sm:text-base flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#344b57]" />
            Macierz decyzji statystycznych (Błędy I i II rodzaju)
          </h3>
          <p className="text-xs text-[#6d7b83] mt-0.5">
            Zestawienie decyzji badacza z obiektywnym stanem rzeczywistości w populacji
          </p>
        </div>

        {observedSample && (
          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 tabular-nums ${
              observedSample.isSignificant
                ? 'bg-[#ecf7f4] border-[#84c5ba] text-[#1f5e54]'
                : 'bg-[#f4f6f7] border-[#cfd8dd] text-[#344b57]'
            }`}
          >
            {observedSample.isSignificant ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2a7b6f]" />
                <span>
                  Wynik próby: Istotny (<MathFormula math={`p = ${formatNum(observedSample.pValue, 4)} < ${alpha}`} />) → Odrzucenie <MathFormula math="H_0" />
                </span>
              </>
            ) : (
              <>
                <AlertOctagon className="w-3.5 h-3.5 text-[#6d7b83]" />
                <span>
                  Wynik próby: Nieistotny (<MathFormula math={`p = ${formatNum(observedSample.pValue, 4)} \\ge ${alpha}`} />) → Brak podstaw
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* 2x2 Decision Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="p-2.5 bg-[#f4f6f7] border border-[#cfd8dd] text-left font-bold text-[#344b57] w-1/3">
                Rzeczywistość w populacji
              </th>
              <th className="p-2.5 bg-[#fafbfc] border border-[#cfd8dd] text-center font-bold text-[#1f2d35] w-1/3">
                Decyzja: Brak podstaw do odrzucenia <MathFormula math="H_0" />
                <div className="text-[10px] font-normal text-[#6d7b83]">(test nieistotny statystycznie)</div>
              </th>
              <th className="p-2.5 bg-[#fafbfc] border border-[#cfd8dd] text-center font-bold text-[#1f2d35] w-1/3">
                Decyzja: Odrzucenie <MathFormula math="H_0" /> na rzecz <MathFormula math="H_1" />
                <div className="text-[10px] font-normal text-[#6d7b83]">(test istotny statystycznie)</div>
              </th>
            </tr>
          </thead>
          <tbody>
            {/* ROW 1: H0 IS TRUE (Brak efektu) */}
            <tr>
              <td className="p-3 border border-[#cfd8dd] bg-[#f7f9fa] font-semibold text-[#344b57]">
                <div className="font-bold text-[#1f2d35]">
                  <MathFormula math="H_0" /> jest prawdziwa
                </div>
                <div className="text-[11px] text-[#6d7b83] font-normal">
                  Brak różnicy między średnimi (<MathFormula math="d = 0" />)
                </div>
              </td>
              {/* Correct retention 1 - alpha */}
              <td className="p-3 border border-[#cfd8dd] bg-[#f4f6f7]/70 hover:bg-[#e8edf0]/70 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[#344b57]">Prawidłowa decyzja</span>
                  <span className="text-[#5a6c77] text-[11px] tabular-nums">
                    <MathFormula math="1 - \alpha" />
                  </span>
                </div>
                <div className="text-base font-extrabold font-mono text-[#1f2d35] tabular-nums">
                  {((1 - alphaActual) * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-[#6d7b83] mt-1">Brak fałszywego alarmu</div>
              </td>
              {/* Type I Error alpha */}
              <td className="p-3 border border-[#cfd8dd] bg-[#fef2f2] hover:bg-[#fee2e2] transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[#b91c1c]">
                    Błąd I rodzaju (<MathFormula math="\alpha" />)
                  </span>
                  <span className="text-[#dc2626] text-[11px] tabular-nums">
                    <MathFormula math={`\\alpha = ${alphaActual}`} />
                  </span>
                </div>
                <div className="text-base font-extrabold font-mono text-[#b91c1c] tabular-nums">
                  {(alphaActual * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-[#991b1b] font-medium mt-1">
                  Fałszywy alarm: uznanie nieistniejącego efektu za prawdziwy
                </div>
              </td>
            </tr>

            {/* ROW 2: H1 IS TRUE (Efekt istnieje) */}
            <tr>
              <td className="p-3 border border-[#cfd8dd] bg-[#f7f9fa] font-semibold text-[#344b57]">
                <div className="font-bold text-[#1f2d35]">
                  <MathFormula math="H_1" /> jest prawdziwa
                </div>
                <div className="text-[11px] text-[#6d7b83] font-normal tabular-nums">
                  Różnica istnieje (<MathFormula math={`d = ${formatNum(config.cohensD, 2)}`} />)
                </div>
              </td>
              {/* Type II Error beta */}
              <td className="p-3 border border-[#cfd8dd] bg-[#fef5e7] hover:bg-[#fde9c9] transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[#9a5508]">
                    Błąd II rodzaju (<MathFormula math="\beta" />)
                  </span>
                  <span className="text-[#9a5508] text-[11px] tabular-nums">
                    <MathFormula math={`\\beta = ${formatNum(beta, 3)}`} />
                  </span>
                </div>
                <div className="text-base font-extrabold font-mono text-[#9a5508] tabular-nums">
                  {(beta * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-[#7c4306] font-medium mt-1">
                  Przeoczenie: brak wykrycia rzeczywistego efektu w populacji
                </div>
              </td>
              {/* Power 1 - beta */}
              <td className="p-3 border border-[#cfd8dd] bg-[#ecf7f4] hover:bg-[#d8efe9] transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[#1f5e54]">
                    Moc testu (<MathFormula math="1 - \beta" />)
                  </span>
                  <span className="font-mono text-[#2a7b6f] text-[11px]">Power</span>
                </div>
                <div className="text-base font-extrabold font-mono text-[#1f5e54] tabular-nums">
                  {(power * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-[#15453d] font-medium mt-1">
                  Trafna detekcja: prawidłowe odrzucenie fałszywej <MathFormula math="H_0" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Teaching Note */}
      <div className="p-3 rounded-xl bg-[#f4f6f7] border border-[#dfe5e8] text-xs text-[#455a66] flex items-start gap-2">
        <HelpCircle className="w-4 h-4 text-[#ef9421] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#1f2d35]">Dlaczego moc testu ma kluczowe znaczenie?</strong> W badaniach
          psychologicznych dąży się do osiągnięcia mocy testu na poziomie co najmniej <strong className="text-[#1f2d35]">80%</strong> (<MathFormula math="1 - \beta \ge 0{,}80" />).
          Gdy moc wynosi np. 30%, badacz w 70% przypadków przeoczy rzeczywisty efekt (popełni błąd II rodzaju),
          marnując czas i zasoby na badania ze zbyt małą próbą badawczą.
        </div>
      </div>
    </div>
  );
};
