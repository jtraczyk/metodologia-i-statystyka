/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CorrelationConfig, CorrelationResults, CustomPoint, DataPoint } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { Calculator, ChevronDown, ChevronUp, Download, X } from 'lucide-react';

interface CorrelationStatsSummaryProps {
  config: CorrelationConfig;
  points: DataPoint[];
  customPoints: CustomPoint[];
  results: CorrelationResults;
  onRemoveCustomPoint: (id: string) => void;
}

export const CorrelationStatsSummary: React.FC<CorrelationStatsSummaryProps> = ({
  config,
  points,
  customPoints,
  results,
  onRemoveCustomPoint,
}) => {
  // Hidden by default per user requirement: "ukryj gdzieś procedurę obliczeniową dla r"
  const [isProcedureOpen, setIsProcedureOpen] = useState(false);

  const handleExportCsv = () => {
    if (points.length === 0) return;
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'ID,Typ,X,Y\n' +
      points
        .map(
          (p, idx) =>
            `${idx + 1},${p.isCustom ? 'Wlasny' : 'Losowy'},${p.x.toFixed(4)},${p.y.toFixed(4)}`
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Korelacja_N${results.nTotal}_r${results.r.toFixed(2)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const previewRows = points.slice(0, 6);
  const sumX = points.reduce((acc, p) => acc + p.x, 0);
  const sumY = points.reduce((acc, p) => acc + p.y, 0);
  const covXY = results.nTotal > 1 ? results.spXY / (results.nTotal - 1) : 0;

  return (
    <div className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-4 sm:p-5 flex flex-col gap-4 text-[#344b57]">
      {/* Summary Header & CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#1f2d35]">
            Podsumowanie statystyczne próby (<MathFormula math={`N = ${results.nTotal}`} />)
          </h3>
          <p className="text-xs text-[#5a6c77] tabular-nums">
            95% przedział ufności dla <MathFormula math="r" />:{' '}
            <MathFormula
              math={`[${formatNum(results.ciLower, 3)},\\; ${formatNum(results.ciUpper, 3)}]`}
            />{' '}
            · <MathFormula math={`\\alpha = ${config.alpha}`} />
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#cfd8dd] text-xs font-semibold text-[#344b57] hover:bg-[#f4f6f7] hover:text-[#1f2d35] transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#5a6c77]" />
          <span>Pobierz dane (CSV)</span>
        </button>
      </div>

      {/* Custom User Points Interactive List (if any added) */}
      {customPoints.length > 0 && (
        <div className="p-3 rounded-xl bg-[#fef5e7] border border-[#f4cc92] flex flex-col gap-2">
          <div className="text-xs font-bold text-[#7c4306]">
            Twoje dodane punkty ({customPoints.length}):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {customPoints.map((cp, idx) => (
              <button
                key={cp.id}
                type="button"
                onClick={() => onRemoveCustomPoint(cp.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#f4cc92] text-[11px] font-mono font-semibold text-[#7c4306] hover:bg-[#fef2f2] hover:border-[#fca5a5] hover:text-[#b91c1c] transition-colors cursor-pointer tabular-nums"
                title="Kliknij, aby usunąć ten punkt"
              >
                <span>
                  #{idx + 1}: ({formatNum(cp.x, 1)}, {formatNum(cp.y, 1)})
                </span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Hidden / Collapsible Step-by-Step Calculation Procedure for r */}
      <div className="rounded-xl border border-[#cfd8dd] overflow-hidden">
        <button
          type="button"
          onClick={() => setIsProcedureOpen((prev) => !prev)}
          aria-expanded={isProcedureOpen}
          className="w-full px-4 py-3 bg-[#f4f6f7] hover:bg-[#e8edf0] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Calculator className="w-4 h-4 text-[#344b57] shrink-0" />
            <div>
              <span className="text-xs sm:text-sm font-bold text-[#1f2d35]">
                Procedura obliczeniowa dla współczynnika <MathFormula math="r" /> i testu istotności (krok po kroku)
              </span>
              <span className="block text-[11px] text-[#5a6c77]">
                {isProcedureOpen
                  ? 'Kliknij, aby ukryć szczegółowe wyjaśnienie i podstawienia liczbowe'
                  : 'Rozwiń, aby prześledzić krok po kroku, jak z surowych punktów powstaje r, R², regresja i wartość p'}
              </span>
            </div>
          </div>
          {isProcedureOpen ? (
            <ChevronUp className="w-4 h-4 text-[#344b57] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#344b57] shrink-0" />
          )}
        </button>

        {isProcedureOpen && (
          <div className="p-4 sm:p-5 bg-white border-t border-[#dfe5e8] space-y-5 text-xs sm:text-[13px] text-[#455a66] leading-relaxed">
            {/* Step 1: Means & Center of the cloud */}
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Wyznaczenie średnich arytmetycznych (<MathFormula math="\bar{x},\; \bar{y}" />) — „środka ciężkości” danych
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                Zanim sprawdzimy, czy wyższym wynikom <MathFormula math="X" /> towarzyszą wyższe wyniki <MathFormula math="Y" />, musimy ustalić punkt odniesienia: co w naszej próbie oznacza „typowy” (przeciętny) wynik. Na wykresie punkt <MathFormula math="(\bar{x}, \bar{y})" /> wyznacza przecięcie dwóch przerywanych linii.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35]">
                  <MathFormula
                    displayMode
                    math={`\\bar{x} = \\frac{1}{N}\\sum_{i=1}^{N} x_i = \\frac{${formatNum(sumX, 2)}}{${results.nTotal}} = \\mathbf{${formatNum(results.meanX, 2)}}`}
                  />
                  <div className="text-[11px] text-[#5a6c77] text-center">
                    Odchylenie standardowe: <MathFormula math={`s_X = ${formatNum(results.sdX, 2)}`} />
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35]">
                  <MathFormula
                    displayMode
                    math={`\\bar{y} = \\frac{1}{N}\\sum_{i=1}^{N} y_i = \\frac{${formatNum(sumY, 2)}}{${results.nTotal}} = \\mathbf{${formatNum(results.meanY, 2)}}`}
                  />
                  <div className="text-[11px] text-[#5a6c77] text-center">
                    Odchylenie standardowe: <MathFormula math={`s_Y = ${formatNum(results.sdY, 2)}`} />
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Deviations & Signs Intuition + Full Table with Sum Row */}
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Odchylenia od średnich i iloczyny odchyleń — dlaczego mnożymy <MathFormula math="(x_i - \bar{x})(y_i - \bar{y})" />?
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                Dla każdej badanej osoby sprawdzamy, o ile jej wynik odbiega od średniej w grupie:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-[#ecf7f4] border border-[#84c5ba] text-[#15453d]">
                  <strong className="block mb-0.5">Zgodny kierunek (+):</strong>
                  Osoba ma wynik powyżej obu średnich (<MathFormula math="+ \cdot +" />) albo poniżej obu (<MathFormula math="- \cdot -" />). Iloczyn jest <strong>dodatni</strong> — ciągnie <MathFormula math="r" /> w górę.
                </div>
                <div className="p-2.5 rounded-lg bg-[#fef2f2] border border-[#fca5a5] text-[#991b1b]">
                  <strong className="block mb-0.5">Przeciwny kierunek (−):</strong>
                  Jedna zmienna powyżej średniej, druga poniżej (<MathFormula math="+ \cdot -" /> lub <MathFormula math="- \cdot +" />). Iloczyn jest <strong>ujemny</strong> — ciągnie <MathFormula math="r" /> w dół.
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#455a66]">
                  <strong className="block mb-0.5">Brak związku (≈ 0):</strong>
                  Gdy chmura punktów jest losowa, iloczyny dodatnie i ujemne wzajemnie się znoszą i ich suma oscyluje wokół zera.
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold text-[#344b57] mb-1.5">
                  Tabela robocza: pierwsze {previewRows.length} obserwacji oraz suma dla całej próby (<MathFormula math={`N = ${results.nTotal}`} />):
                </div>
                <div className="overflow-x-auto rounded-lg border border-[#cfd8dd] bg-white">
                  <table className="w-full text-[11px] font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="bg-[#f4f6f7] text-[#344b57] border-b border-[#cfd8dd]">
                        <th className="py-2 px-2.5 text-left font-sans">Osoba</th>
                        <th className="py-2 px-2.5 text-right">
                          <MathFormula math="x_i" />
                        </th>
                        <th className="py-2 px-2.5 text-right">
                          <MathFormula math="y_i" />
                        </th>
                        <th className="py-2 px-2.5 text-right">
                          <MathFormula math="x_i - \bar{x}" />
                        </th>
                        <th className="py-2 px-2.5 text-right">
                          <MathFormula math="y_i - \bar{y}" />
                        </th>
                        <th className="py-2 px-2.5 text-right">
                          <MathFormula math="(x_i - \bar{x})^2" />
                        </th>
                        <th className="py-2 px-2.5 text-right">
                          <MathFormula math="(y_i - \bar{y})^2" />
                        </th>
                        <th className="py-2 px-2.5 text-right">
                          <MathFormula math="(x_i - \bar{x})(y_i - \bar{y})" />
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((p, idx) => {
                        const dx = p.x - results.meanX;
                        const dy = p.y - results.meanY;
                        const prod = dx * dy;
                        return (
                          <tr
                            key={`proc-row-${p.id}`}
                            className="border-b border-[#eef2f4] hover:bg-[#fafbfc]"
                          >
                            <td className="py-1.5 px-2.5 text-[#5a6c77] font-sans">
                              #{idx + 1} {p.isCustom ? '(własny)' : ''}
                            </td>
                            <td className="py-1.5 px-2.5 text-right">{formatNum(p.x, 2)}</td>
                            <td className="py-1.5 px-2.5 text-right">{formatNum(p.y, 2)}</td>
                            <td className="py-1.5 px-2.5 text-right">{formatNum(dx, 2)}</td>
                            <td className="py-1.5 px-2.5 text-right">{formatNum(dy, 2)}</td>
                            <td className="py-1.5 px-2.5 text-right text-[#5a6c77]">{formatNum(dx * dx, 2)}</td>
                            <td className="py-1.5 px-2.5 text-right text-[#5a6c77]">{formatNum(dy * dy, 2)}</td>
                            <td
                              className={`py-1.5 px-2.5 text-right font-semibold ${
                                prod > 0 ? 'text-[#1f5e54]' : prod < 0 ? 'text-[#b91c1c]' : 'text-[#5a6c77]'
                              }`}
                            >
                              {prod > 0 ? `+${formatNum(prod, 2)}` : formatNum(prod, 2)}
                            </td>
                          </tr>
                        );
                      })}
                      {results.nTotal > previewRows.length && (
                        <tr className="border-b border-[#dfe5e8] bg-[#fafbfc] text-[#6d7b83]">
                          <td colSpan={8} className="py-1 px-2.5 text-center font-sans text-[10px]">
                            ... oraz pozostałe {results.nTotal - previewRows.length} obserwacji uwzględnionych w poniższej sumie ...
                          </td>
                        </tr>
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#f4f6f7] font-bold text-[#1f2d35] border-t border-[#cfd8dd]">
                        <td className="py-2 px-2.5 font-sans" colSpan={5}>
                          <MathFormula math={`\\sum_{i=1}^{${results.nTotal}}`} /> (Suma ze wszystkich {results.nTotal} obserwacji)
                        </td>
                        <td className="py-2 px-2.5 text-right">
                          <span className="block text-[9.5px] font-sans font-normal text-[#5a6c77]">
                            <MathFormula math="SS_X" />
                          </span>
                          {formatNum(results.ssX, 1)}
                        </td>
                        <td className="py-2 px-2.5 text-right">
                          <span className="block text-[9.5px] font-sans font-normal text-[#5a6c77]">
                            <MathFormula math="SS_Y" />
                          </span>
                          {formatNum(results.ssY, 1)}
                        </td>
                        <td className="py-2 px-2.5 text-right text-[#15453d] bg-[#ecf7f4]">
                          <span className="block text-[9.5px] font-sans font-normal text-[#1f5e54]">
                            <MathFormula math="SP_{XY}" />
                          </span>
                          {results.spXY > 0 ? `+${formatNum(results.spXY, 1)}` : formatNum(results.spXY, 1)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            {/* Step 3 & Step 4: SS, SP, Covariance and Normalization into Pearson r */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <h4 className="font-bold text-[#1f2d35] text-sm">
                    Sumy kwadratów (<MathFormula math="SS" />) i suma iloczynów (<MathFormula math="SP_{XY}" />)
                  </h4>
                </div>
                <p className="text-xs text-[#455a66]">
                  <MathFormula math="SS_X" /> i <MathFormula math="SS_Y" /> mierzą całkowitą zmienność każdej zmiennej z osobna, a <MathFormula math="SP_{XY}" /> mierzy ich współzmienność (licznik kowariancji).
                </p>
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1">
                  <MathFormula
                    displayMode
                    math={`SS_X = \\sum (x_i - \\bar{x})^2 = ${formatNum(results.ssX, 2)}`}
                  />
                  <MathFormula
                    displayMode
                    math={`SS_Y = \\sum (y_i - \\bar{y})^2 = ${formatNum(results.ssY, 2)}`}
                  />
                  <MathFormula
                    displayMode
                    math={`SP_{XY} = \\sum (x_i - \\bar{x})(y_i - \\bar{y}) = ${formatNum(results.spXY, 2)}`}
                  />
                  <div className="text-[11px] text-[#5a6c77] text-center pt-1 border-t border-[#eef2f4]">
                    Kowariancja próby:{' '}
                    <MathFormula
                      math={`\\text{cov}(X,Y) = \\frac{SP_{XY}}{N - 1} = \\frac{${formatNum(results.spXY, 1)}}{${results.nTotal - 1}} = ${formatNum(covXY, 2)}`}
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#ecf7f4] border border-[#84c5ba] space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-[#2a7b6f] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    4
                  </span>
                  <h4 className="font-bold text-[#15453d] text-sm">
                    Standaryzacja — obliczenie współczynnika <MathFormula math="r" /> Pearsona
                  </h4>
                </div>
                <p className="text-xs text-[#15453d]">
                  Sama kowariancja zależy od jednostek pomiaru (np. centymetry vs metry). Dzieląc <MathFormula math="SP_{XY}" /> przez <MathFormula math="\sqrt{SS_X \cdot SS_Y}" />, usuwamy jednostki i zamykamy wynik w stałej skali <MathFormula math="[-1,\; +1]" />:
                </p>
                <div className="p-2.5 rounded-lg bg-white border border-[#84c5ba] text-[#15453d] space-y-1.5">
                  <MathFormula
                    displayMode
                    math={`r = \\frac{SP_{XY}}{\\sqrt{SS_X \\cdot SS_Y}} = \\frac{\\text{cov}(X,Y)}{s_X \\cdot s_Y}`}
                  />
                  <MathFormula
                    displayMode
                    math={`r = \\frac{${formatNum(results.spXY, 2)}}{\\sqrt{${formatNum(results.ssX, 1)} \\cdot ${formatNum(results.ssY, 1)}}} = \\mathbf{${formatNum(results.r, 4)}}`}
                  />
                  <div className="text-[11px] text-[#1f5e54] text-center pt-1 border-t border-[#d8efe9]">
                    Współczynnik determinacji:{' '}
                    <MathFormula
                      math={`R^2 = r^2 = (${formatNum(results.r, 3)})^2 = ${formatNum(results.rSquared, 4)} \\; (${(results.rSquared * 100).toFixed(1)}\\%)`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Step 5 & Step 6: OLS Regression and Significance Test */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-xl bg-[#fef5e7] border border-[#f4cc92] space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-[#e28b1f] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    5
                  </span>
                  <h4 className="font-bold text-[#7c4306] text-sm">
                    Linia najlepszego dopasowania (regresja MNK)
                  </h4>
                </div>
                <p className="text-xs text-[#7c4306]">
                  Prosta regresji <MathFormula math="\hat{y} = b_0 + b_1 x" /> przechodzi przez punkt średnich <MathFormula math="(\bar{x}, \bar{y})" /> i minimalizuje sumę kwadratów pionowych odchyleń (reszt). Nachylenie <MathFormula math="b_1" /> informuje, o ile jednostek zmienia się <MathFormula math="\hat{y}" />, gdy <MathFormula math="x" /> wzrośnie o 1.
                </p>
                <div className="p-2.5 rounded-lg bg-white border border-[#f4cc92] text-[#7c4306] space-y-1">
                  <MathFormula
                    displayMode
                    math={`b_1 = \\frac{SP_{XY}}{SS_X} = \\frac{${formatNum(results.spXY, 2)}}{${formatNum(results.ssX, 2)}} = \\mathbf{${formatNum(results.slope, 3)}}`}
                  />
                  <MathFormula
                    displayMode
                    math={`b_0 = \\bar{y} - b_1 \\bar{x} = ${formatNum(results.meanY, 2)} - (${formatNum(results.slope, 3)}) \\cdot ${formatNum(results.meanX, 2)} = \\mathbf{${formatNum(results.intercept, 2)}}`}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#cfd8dd] space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    6
                  </span>
                  <h4 className="font-bold text-[#1f2d35] text-sm">
                    Test istotności statystycznej (<MathFormula math="t" /> oraz <MathFormula math="p" /> dla <MathFormula math="N" />)
                  </h4>
                </div>
                <p className="text-xs text-[#455a66]">
                  Sprawdzamy hipotezę zerową <MathFormula math="H_0: \rho = 0" /> (brak korelacji w populacji). Im większa liczebność <MathFormula math="N" />, tym większa wartość statystyki <MathFormula math="t" /> przy tym samym <MathFormula math="r" /> i tym łatwiej uzyskać <MathFormula math={`p < ${config.alpha}`} />.
                </p>
                <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1">
                  <MathFormula
                    displayMode
                    math={`t = r \\sqrt{\\frac{N - 2}{1 - r^2}} = ${formatNum(results.r, 3)} \\sqrt{\\frac{${results.df}}{1 - ${formatNum(results.rSquared, 4)}}} = \\mathbf{${formatNum(results.tStat, 3)}}`}
                  />
                  <div className="text-[11px] text-center font-semibold pt-1 border-t border-[#eef2f4]">
                    <MathFormula
                      math={`df = N - 2 = ${results.df},\\quad ${
                        results.pValue < 0.0001
                          ? 'p < 0.0001'
                          : `p = ${formatNum(results.pValue, 4)}`
                      }`}
                    />{' '}
                    <span className={results.isSignificant ? 'text-[#1f5e54]' : 'text-[#5a6c77]'}>
                      ({results.isSignificant ? 'odrzucamy H₀' : 'brak podstaw do odrzucenia H₀'})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
