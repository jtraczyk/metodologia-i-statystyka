/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { HypothesisCalculations, HypothesisConfig, ObservedSample } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { Calculator, ChevronDown, ChevronUp } from 'lucide-react';

interface HypothesisProcedureProps {
  config: HypothesisConfig;
  calculations: HypothesisCalculations;
  observedSample: ObservedSample | null;
}

export const HypothesisProcedure: React.FC<HypothesisProcedureProps> = ({
  config,
  calculations,
  observedSample,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const { testType, direction, cohensD, nPerGroup, alpha } = config;
  const { df, nonCentralityParam, criticalValues, beta, power } = calculations;
  const isZTest = testType === 'z-test';
  const statSymbol = isZTest ? 'z' : 't';
  const distSymbol = isZTest ? 'Z' : `T_{${df}}`;

  const critDisplay =
    direction === 'two-sided' && criticalValues.upper !== undefined
      ? `\\pm ${formatNum(criticalValues.upper, 3)}`
      : direction === 'greater' && criticalValues.upper !== undefined
      ? `+${formatNum(criticalValues.upper, 3)}`
      : criticalValues.lower !== undefined
      ? formatNum(criticalValues.lower, 3)
      : '–';

  const h1Latex =
    direction === 'two-sided'
      ? 'H_1: \\mu_1 \\ne \\mu_2'
      : direction === 'greater'
      ? 'H_1: \\mu_2 > \\mu_1'
      : 'H_1: \\mu_2 < \\mu_1';

  const pFormulaLatex = observedSample
    ? direction === 'two-sided'
      ? `p = 2\\cdot P\\left(${distSymbol} \\ge |${formatNum(observedSample.testStatistic, 3)}|\\right) = \\mathbf{${
          observedSample.pValue < 0.0001 ? '< 0.0001' : formatNum(observedSample.pValue, 4)
        }}`
      : direction === 'greater'
      ? `p = P\\left(${distSymbol} \\ge ${formatNum(observedSample.testStatistic, 3)}\\right) = \\mathbf{${
          observedSample.pValue < 0.0001 ? '< 0.0001' : formatNum(observedSample.pValue, 4)
        }}`
      : `p = P\\left(${distSymbol} \\le ${formatNum(observedSample.testStatistic, 3)}\\right) = \\mathbf{${
          observedSample.pValue < 0.0001 ? '< 0.0001' : formatNum(observedSample.pValue, 4)
        }}`
    : '';

  const powerFormulaLatex = isZTest
    ? direction === 'two-sided' && criticalValues.upper !== undefined && criticalValues.lower !== undefined
      ? `1 - \\beta = P(Z > ${formatNum(criticalValues.upper, 2)} - ${formatNum(nonCentralityParam, 2)}) + P(Z < ${formatNum(criticalValues.lower, 2)} - ${formatNum(nonCentralityParam, 2)})`
      : direction === 'greater' && criticalValues.upper !== undefined
      ? `1 - \\beta = P\\left(Z > ${formatNum(criticalValues.upper, 2)} - ${formatNum(nonCentralityParam, 2)}\\right) = 1 - \\Phi(${formatNum(criticalValues.upper - nonCentralityParam, 2)})`
      : criticalValues.lower !== undefined
      ? `1 - \\beta = P\\left(Z < ${formatNum(criticalValues.lower, 2)} - ${formatNum(nonCentralityParam, 2)}\\right) = \\Phi(${formatNum(criticalValues.lower - nonCentralityParam, 2)})`
      : ''
    : direction === 'two-sided'
    ? `1 - \\beta = P\\left(|T_{\\text{niecentr.}}(df=${df},\\; \\delta=${formatNum(nonCentralityParam, 2)})| > ${formatNum(criticalValues.upper, 2)}\\right)`
    : direction === 'greater'
    ? `1 - \\beta = P\\left(T_{\\text{niecentr.}}(df=${df},\\; \\delta=${formatNum(nonCentralityParam, 2)}) > ${formatNum(criticalValues.upper, 2)}\\right)`
    : `1 - \\beta = P\\left(T_{\\text{niecentr.}}(df=${df},\\; \\delta=${formatNum(nonCentralityParam, 2)}) < ${formatNum(criticalValues.lower, 2)}\\right)`;

  return (
    <div className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs overflow-hidden text-[#344b57]">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full px-4 sm:px-5 py-3.5 bg-[#f4f6f7] hover:bg-[#e8edf0] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <Calculator className="w-4 h-4 text-[#344b57] shrink-0" />
          <div>
            <span className="text-xs sm:text-sm font-bold text-[#1f2d35]">
              Procedura obliczeniowa dla testu <MathFormula math={statSymbol} /> i mocy testu (krok po kroku)
            </span>
            <span className="block text-[11px] text-[#5a6c77]">
              {isOpen
                ? 'Kliknij, aby ukryć wzory i podstawienia liczbowe'
                : 'Rozwiń, aby prześledzić krok po kroku obliczenia błędu SE, statystyki t/z, wartości p oraz parametru δ i mocy'}
            </span>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-[#344b57] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#344b57] shrink-0" />
        )}
      </button>

      {isOpen && (
        <div className="p-4 sm:p-5 bg-white border-t border-[#dfe5e8] space-y-4 text-xs sm:text-[13px] text-[#455a66] leading-relaxed">
          {/* Step 1 & Step 2: Sample means & SE */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* Step 1 */}
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Statystyki opisowe i różnica średnich (<MathFormula math="\Delta\bar{x}" />)
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                Z populacji o założonej wielkości efektu <MathFormula math={`d = ${formatNum(cohensD, 2)}`} /> losujemy dwie niezależne próby po{' '}
                <MathFormula math={`n_1 = n_2 = ${nPerGroup}`} /> osób i porównujemy ich średnie:
              </p>

              {observedSample ? (
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1.5">
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-[#5a6c77] text-center">
                    <div className="p-1.5 rounded bg-[#fafbfc] border border-[#eef2f4]">
                      <div className="font-semibold text-[#344b57]">Grupa 1 (kontrolna)</div>
                      <MathFormula math={`\\bar{x}_1 = ${formatNum(observedSample.group1Mean, 2)},\\; s_1 = ${formatNum(observedSample.group1SD, 2)}`} />
                    </div>
                    <div className="p-1.5 rounded bg-[#fafbfc] border border-[#eef2f4]">
                      <div className="font-semibold text-[#344b57]">Grupa 2 (eksperymentalna)</div>
                      <MathFormula math={`\\bar{x}_2 = ${formatNum(observedSample.group2Mean, 2)},\\; s_2 = ${formatNum(observedSample.group2SD, 2)}`} />
                    </div>
                  </div>
                  <MathFormula
                    displayMode
                    math={`\\Delta\\bar{x} = \\bar{x}_2 - \\bar{x}_1 = ${formatNum(observedSample.group2Mean, 2)} - (${formatNum(observedSample.group1Mean, 2)}) = \\mathbf{${formatNum(observedSample.diffMean, 3)}}`}
                  />
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-xs text-[#5a6c77]">
                  Wylosuj próbę empiryczną w panelu po lewej, aby zobaczyć obliczenia na danych z próby.
                </div>
              )}
            </div>

            {/* Step 2 */}
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  {isZTest ? (
                    <>
                      Błąd standardowy różnicy średnich (<MathFormula math="SE" />) dla znanego <MathFormula math="\sigma" />
                    </>
                  ) : (
                    <>
                      Wariancja łączona (<MathFormula math="s_p" />) i błąd standardowy (<MathFormula math="SE" />)
                    </>
                  )}
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                {isZTest ? (
                  <>
                    W teście <MathFormula math="z" /> zakładamy, że odchylenie standardowe w populacji jest znane (<MathFormula math="\sigma = 1" />), więc nie szacujemy go z próby.
                  </>
                ) : (
                  <>
                    W teście <MathFormula math="t" /> dla prób niezależnych nie znamy <MathFormula math="\sigma" />, dlatego łączymy odchylenia standardowe <MathFormula math="s_1, s_2" /> obu grup w jedno oszacowanie <MathFormula math="s_p" />.
                  </>
                )}
              </p>

              {observedSample && (
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1">
                  {!isZTest && (
                    <MathFormula
                      displayMode
                      math={`s_p = \\sqrt{\\frac{(n_1 - 1)s_1^2 + (n_2 - 1)s_2^2}{n_1 + n_2 - 2}} = \\sqrt{\\frac{${nPerGroup - 1}\\cdot ${formatNum(observedSample.group1SD, 2)}^2 + ${nPerGroup - 1}\\cdot ${formatNum(observedSample.group2SD, 2)}^2}{${df}}} = \\mathbf{${formatNum(observedSample.pooledSD, 3)}}`}
                    />
                  )}
                  <MathFormula
                    displayMode
                    math={
                      isZTest
                        ? `SE = \\sigma\\sqrt{\\frac{1}{n_1} + \\frac{1}{n_2}} = 1\\cdot\\sqrt{\\frac{2}{${nPerGroup}}} = \\mathbf{${formatNum(observedSample.seDiff, 3)}}`
                        : `SE = s_p\\sqrt{\\frac{1}{n_1} + \\frac{1}{n_2}} = ${formatNum(observedSample.pooledSD, 3)}\\cdot\\sqrt{\\frac{2}{${nPerGroup}}} = \\mathbf{${formatNum(observedSample.seDiff, 3)}}`
                    }
                  />
                </div>
              )}
            </div>
          </div>

          {/* Step 3 & Step 4: Test Statistic & Critical Value + p-value */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* Step 3 */}
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Statystyka testowa (<MathFormula math={`${statSymbol}_{\\text{obs}}`} />) — stosunek sygnału do szumu
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                Dzielimy zaobserwowaną różnicę średnich (sygnał) przez jej błąd standardowy (szum losowy). Wynik mówi, o ile błędów standardowych próba oddaliła się od zera (<MathFormula math="H_0" />).
              </p>
              {observedSample && (
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1">
                  <MathFormula
                    displayMode
                    math={`${statSymbol}_{\\text{obs}} = \\frac{\\bar{x}_2 - \\bar{x}_1}{SE} = \\frac{${formatNum(observedSample.diffMean, 3)}}{${formatNum(observedSample.seDiff, 3)}} = \\mathbf{${formatNum(observedSample.testStatistic, 3)}}`}
                  />
                  {!isZTest && (
                    <div className="text-[11px] text-[#5a6c77] text-center pt-1 border-t border-[#eef2f4]">
                      Stopnie swobody: <MathFormula math={`df = n_1 + n_2 - 2 = ${nPerGroup} + ${nPerGroup} - 2 = ${df}`} />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 4 */}
            <div
              className={`p-4 rounded-xl border space-y-2 ${
                observedSample?.isSignificant
                  ? 'bg-[#ecf7f4] border-[#84c5ba]'
                  : 'bg-[#fef2f2]/60 border-[#fca5a5]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-md text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                    observedSample?.isSignificant ? 'bg-[#2a7b6f]' : 'bg-[#b91c1c]'
                  }`}
                >
                  4
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Wartość krytyczna, wartość <MathFormula math="p" /> i decyzja wobec <MathFormula math="H_0" />
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                Testujemy <MathFormula math="H_0: \mu_1 = \mu_2" /> przeciwko <MathFormula math={h1Latex} /> na poziomie{' '}
                <MathFormula math={`\\alpha = ${alpha}`} />. Obszar krytyczny na osi odcina wartość{' '}
                <MathFormula math={`${statSymbol}_{\\text{kryt}} = ${critDisplay}`} />.
              </p>
              {observedSample && (
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1">
                  <MathFormula displayMode math={pFormulaLatex} />
                  <div
                    className={`text-[11px] text-center font-semibold pt-1 border-t border-[#eef2f4] ${
                      observedSample.isSignificant ? 'text-[#1f5e54]' : 'text-[#991b1b]'
                    }`}
                  >
                    {observedSample.isSignificant ? (
                      <>
                        Ponieważ <MathFormula math={`p < \\alpha\\;(${alpha})`} />, odrzucamy <MathFormula math="H_0" /> na rzecz <MathFormula math="H_1" />.
                      </>
                    ) : (
                      <>
                        Ponieważ <MathFormula math={`p \\ge \\alpha\\;(${alpha})`} />, brak podstaw do odrzucenia <MathFormula math="H_0" />.
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Step 5 & Step 6: Theoretical Non-Centrality Delta & Power (1 - Beta) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* Step 5 */}
            <div className="p-4 rounded-xl bg-[#fef5e7] border border-[#f4cc92] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#e28b1f] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  5
                </span>
                <h4 className="font-bold text-[#7c4306] text-sm">
                  Przesunięcie krzywej <MathFormula math="H_1" /> — parametr niecentralności (<MathFormula math="\delta" />)
                </h4>
              </div>
              <p className="text-xs text-[#7c4306]">
                Rozkład <MathFormula math="H_0" /> leży zawsze w punkcie <MathFormula math="0" />, natomiast środek rozkładu <MathFormula math="H_1" /> przesuwa się o parametr niecentralności <MathFormula math="\delta" />. Zależy on zarówno od prawdziwej wielkości efektu <MathFormula math="d" />, jak i od liczebności grup <MathFormula math="n" />:
              </p>
              <div className="p-2.5 rounded-lg bg-white border border-[#f4cc92] text-[#7c4306] space-y-1">
                <MathFormula
                  displayMode
                  math={`\\delta = d\\sqrt{\\frac{n_1 \\cdot n_2}{n_1 + n_2}} = d\\sqrt{\\frac{n}{2}}`}
                />
                <MathFormula
                  displayMode
                  math={`\\delta = ${formatNum(cohensD, 2)} \\cdot \\sqrt{\\frac{${nPerGroup}}{2}} = ${formatNum(cohensD, 2)} \\cdot ${formatNum(Math.sqrt(nPerGroup / 2), 3)} = \\mathbf{${formatNum(nonCentralityParam, 3)}}`}
                />
              </div>
            </div>

            {/* Step 6 */}
            <div className="p-4 rounded-xl bg-[#ecf7f4] border border-[#84c5ba] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#2a7b6f] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  6
                </span>
                <h4 className="font-bold text-[#15453d] text-sm">
                  Moc statystyczna (<MathFormula math="1 - \beta" />) i błąd II rodzaju (<MathFormula math="\beta" />)
                </h4>
              </div>
              <p className="text-xs text-[#15453d]">
                Moc testu to pole pod krzywą <MathFormula math="H_1" /> znajdujące się w strefie odrzucenia <MathFormula math="H_0" /> (poza wartością krytyczną). Pozostała część pod <MathFormula math="H_1" /> tworzy błąd II rodzaju <MathFormula math="\beta" />:
              </p>
              <div className="p-2.5 rounded-lg bg-white border border-[#84c5ba] text-[#15453d] space-y-1">
                <MathFormula displayMode math={powerFormulaLatex} />
                <div className="text-[11px] text-center pt-1 border-t border-[#d8efe9] flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                  <span>
                    <MathFormula math={`\\text{Moc} = 1 - \\beta = \\mathbf{${formatNum(power, 3)}\\;(${(power * 100).toFixed(1)}\\%)}`} />
                  </span>
                  <span className="text-[#9a5508]">
                    <MathFormula math={`\\beta = 1 - \\text{Moc} = \\mathbf{${formatNum(beta, 3)}\\;(${(beta * 100).toFixed(1)}\\%)}`} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
