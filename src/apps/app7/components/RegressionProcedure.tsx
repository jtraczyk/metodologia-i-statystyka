/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RegressionAnalysis, RegressionConfig } from '../types';
import { formatApaP, formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { Calculator, ChevronDown, ChevronUp } from 'lucide-react';

interface RegressionProcedureProps {
  config: RegressionConfig;
  analysis: RegressionAnalysis;
}

export const RegressionProcedure: React.FC<RegressionProcedureProps> = ({
  config,
  analysis,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const isMultiple = config.mode === 'multiple';
  const active = analysis.activeModel;
  const p1 = active.predictors[0];
  const p2 = active.predictors[1];

  const equationLatex = isMultiple && p2
    ? `\\hat{Y} = ${formatNum(active.interceptB0, 2)} ${p1.b >= 0 ? '+' : '-'} ${formatNum(Math.abs(p1.b), 2)}X_1 ${p2.b >= 0 ? '+' : '-'} ${formatNum(Math.abs(p2.b), 2)}X_2`
    : `\\hat{Y} = ${formatNum(active.interceptB0, 2)} ${p1.b >= 0 ? '+' : '-'} ${formatNum(Math.abs(p1.b), 2)}X_1`;

  const xtx = active.xtxMatrix;
  const xty = active.xtyVector;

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
              Procedura obliczeniowa regresji MNK (krok po kroku w LaTeX)
            </span>
            <span className="block text-[11px] text-[#5a6c77]">
              {isOpen
                ? 'Kliknij, aby ukryć równania normalne, macierze i podstawienia'
                : 'Rozwiń, aby prześledzić krok po kroku wyznaczenie B, β, sr², R², VIF oraz testu F i t'}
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
          {/* Step 1 & Step 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* Step 1: Descriptive Stats & Zero-Order Correlations */}
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Statystyki opisowe i korelacje zero-rzędowe (<MathFormula math="N" /> = {analysis.nTotal})
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                Zanim wyznaczymy płaszczyznę lub linię regresji, obliczamy średnie, odchylenia standardowe oraz korelacje Pearsona między zmiennymi:
              </p>
              <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1">
                <MathFormula
                  displayMode
                  math={`\\bar{x}_1 = ${formatNum(analysis.meanX1, 2)}\\;(s_1 = ${formatNum(analysis.sdX1, 2)}),\\quad \\bar{y} = ${formatNum(analysis.meanY, 2)}\\;(s_Y = ${formatNum(analysis.sdY, 2)})`}
                />
                {isMultiple && (
                  <MathFormula
                    displayMode
                    math={`\\bar{x}_2 = ${formatNum(analysis.meanX2, 2)}\\;(s_2 = ${formatNum(analysis.sdX2, 2)}),\\quad r_{X_1, X_2} = ${formatNum(analysis.r12, 3)}`}
                  />
                )}
                <div className="text-[11px] text-center text-[#5a6c77] pt-1 border-t border-[#eef2f4]">
                  Korelacje z <MathFormula math="Y" />:{' '}
                  <MathFormula
                    math={
                      isMultiple
                        ? `r_{X_1,Y} = ${formatNum(analysis.r1y, 3)},\\quad r_{X_2,Y} = ${formatNum(analysis.r2y, 3)}`
                        : `r_{X_1,Y} = ${formatNum(analysis.r1y, 3)}`
                    }
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Normal Equations (OLS) */}
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Metoda najmniejszych kwadratów (MNK) — równania normalne
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                Minimalizujemy sumę kwadratów reszt <MathFormula math="SS_{\text{res}} = \sum (y_i - \hat{y}_i)^2" />, rozwiązując układ równań macierzowych:
              </p>
              <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1 overflow-x-auto">
                <MathFormula
                  displayMode
                  math="\mathbf{\hat{b}} = (X^T X)^{-1} X^T y"
                />
                {isMultiple && xtx.length === 3 ? (
                  <MathFormula
                    displayMode
                    math={`\\begin{bmatrix} ${xtx[0][0].toFixed(0)} & ${xtx[0][1].toFixed(0)} & ${xtx[0][2].toFixed(0)} \\\\ ${xtx[1][0].toFixed(0)} & ${xtx[1][1].toFixed(0)} & ${xtx[1][2].toFixed(0)} \\\\ ${xtx[2][0].toFixed(0)} & ${xtx[2][1].toFixed(0)} & ${xtx[2][2].toFixed(0)} \\end{bmatrix}^{-1} \\begin{bmatrix} ${xty[0].toFixed(0)} \\\\ ${xty[1].toFixed(0)} \\\\ ${xty[2].toFixed(0)} \\end{bmatrix} = \\begin{bmatrix} ${formatNum(active.interceptB0, 2)} \\\\ ${formatNum(p1.b, 2)} \\\\ ${formatNum(p2.b, 2)} \\end{bmatrix}`}
                  />
                ) : (
                  <MathFormula
                    displayMode
                    math={`b_1 = r_{X_1,Y}\\cdot\\frac{s_Y}{s_{X_1}} = ${formatNum(p1.b, 3)},\\qquad b_0 = \\bar{y} - b_1\\bar{x}_1 = ${formatNum(active.interceptB0, 2)}`}
                  />
                )}
                <div className="text-[11px] text-center font-semibold text-[#1f5e54] pt-1 border-t border-[#eef2f4]">
                  Równanie modelu: <MathFormula math={equationLatex} />
                </div>
              </div>
            </div>
          </div>

          {/* Step 3 & Step 4 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* Step 3: Standardized Beta, Semi-Partial sr^2 & VIF */}
            <div className="p-4 rounded-xl bg-[#ecf7f4] border border-[#84c5ba] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#2a7b6f] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <h4 className="font-bold text-[#15453d] text-sm">
                  Wagi (<MathFormula math="\beta" />), korelacja semicząstkowa (<MathFormula math="sr, sr^2" />) i <MathFormula math="\text{VIF}" />
                </h4>
              </div>
              <p className="text-xs text-[#15453d]">
                Współczynnik <MathFormula math="\beta_k = B_k \cdot \frac{s_{X_k}}{s_Y}" /> porównuje siłę efektów w jednostkach <MathFormula math="SD" />, korelacja semicząstkowa <MathFormula math="sr_k" /> mierzy związek <MathFormula math="Y" /> z unikalną częścią <MathFormula math="X_k" />, a <MathFormula math="sr_k^2" /> oznacza unikalny przyrost <MathFormula math="R^2" />:
              </p>
              <div className="p-2.5 rounded-lg bg-white border border-[#84c5ba] text-[#15453d] space-y-1">
                {active.predictors.map((p) => (
                  <MathFormula
                    key={`proc-beta-${p.key}`}
                    displayMode
                    math={`\\beta_{${p.key === 'x1' ? '1' : '2'}} = ${formatNum(p.b, 3)}\\cdot\\frac{${formatNum(p.key === 'x1' ? analysis.sdX1 : analysis.sdX2, 2)}}{${formatNum(analysis.sdY, 2)}} = \\mathbf{${formatNum(p.beta, 3)}},\\; sr_{${p.key === 'x1' ? '1' : '2'}} = \\mathbf{${formatNum(p.sr, 3)}},\\; sr_{${p.key === 'x1' ? '1' : '2'}}^2 = \\frac{t^2(1-R^2)}{df_{\\text{res}}} = \\mathbf{${formatNum(p.srSquared, 3)}}`}
                  />
                ))}
                {isMultiple && (
                  <div className="text-[11px] text-center pt-1 border-t border-[#d8efe9]">
                    <MathFormula
                      math={`\\text{Tolerancja} = 1 - r_{12}^2 = ${formatNum(p1.tolerance, 3)},\\quad \\text{VIF} = \\frac{1}{1 - r_{12}^2} = \\mathbf{${formatNum(p1.vif, 2)}}`}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Step 4: Model Fit R^2, Adj R^2, F-test */}
            <div className="p-4 rounded-xl bg-[#fef5e7] border border-[#f4cc92] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#e28b1f] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  4
                </span>
                <h4 className="font-bold text-[#7c4306] text-sm">
                  Dopasowanie modelu (<MathFormula math="R^2" />, skoryg. <MathFormula math="R^2" />) i test <MathFormula math="F" />
                </h4>
              </div>
              <p className="text-xs text-[#7c4306]">
                Dzielimy całkowitą zmienność <MathFormula math="SS_{\text{tot}}" /> na część wyjaśnioną przez model (<MathFormula math="SS_{\text{reg}}" />) i błąd (<MathFormula math="SS_{\text{res}}" />). Skorygowane <MathFormula math="R^2" /> nakłada karę za liczbę predyktorów <MathFormula math="k" />:
              </p>
              <div className="p-2.5 rounded-lg bg-white border border-[#f4cc92] text-[#7c4306] space-y-1">
                <MathFormula
                  displayMode
                  math={`R^2 = \\frac{SS_{\\text{reg}}}{SS_{\\text{tot}}} = \\frac{${formatNum(active.ssReg, 1)}}{${formatNum(active.ssTotal, 1)}} = \\mathbf{${formatNum(active.rSquared, 3)}},\\quad R_{\\text{skoryg.}}^2 = 1 - \\frac{(1 - R^2)(N - 1)}{N - k - 1} = \\mathbf{${formatNum(active.adjRSquared, 3)}}`}
                />
                <MathFormula
                  displayMode
                  math={`F(${active.df1},\\;${active.df2}) = \\frac{SS_{\\text{reg}}/k}{SS_{\\text{res}}/(N - k - 1)} = \\mathbf{${formatNum(active.fStat, 2)}},\\quad p\\;${active.fPValue < 0.001 ? '< .001' : `= ${formatApaP(active.fPValue)}`}`}
                />
              </div>
            </div>
          </div>

          {/* Step 5 & Step 6 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* Step 5: t-tests and 95% CI */}
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  5
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Testy istotności <MathFormula math="t" /> dla współczynników i <MathFormula math="95\%\,\text{CI}" />
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                Błąd standardowy <MathFormula math="SE(B_k) = \sqrt{MS_{\text{res}} \cdot (X^T X)^{-1}_{kk}}" /> rośnie wraz z szumem i współliniowością (<MathFormula math="\text{VIF}" />), co wpływa na statystykę <MathFormula math="t_k = \frac{B_k}{SE(B_k)}" />:
              </p>
              <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1">
                {active.predictors.map((p) => (
                  <MathFormula
                    key={`proc-t-${p.key}`}
                    displayMode
                    math={`t_{${p.key === 'x1' ? '1' : '2'}} = \\frac{${formatNum(p.b, 3)}}{${formatNum(p.seB, 3)}} = \\mathbf{${formatNum(p.tStat, 2)}},\\; p\\;${p.pValue < 0.001 ? '< .001' : `= ${formatApaP(p.pValue)}`},\\; 95\\%\\text{CI} = [${formatNum(p.ciLow, 2)},\\,${formatNum(p.ciHigh, 2)}]`}
                  />
                ))}
              </div>
            </div>

            {/* Step 6: Hierarchical Delta R^2, Cook's Distance & Assumptions */}
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#344b57] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  6
                </span>
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Przyrost <MathFormula math="\Delta R^2" />, Cook (<MathFormula math="D_i" />) i założenia
                </h4>
              </div>
              <p className="text-xs text-[#455a66]">
                Badamy przyrost <MathFormula math="\Delta R^2" />, wpływ obserwacji (<MathFormula math={`D_i > ${formatNum(analysis.cooksThreshold, 2)}`} />, próg przesiewowy{' '}
                <MathFormula math={`4/(N-k-1) = ${formatNum(analysis.cooksScreeningThreshold, 3)}`} />) oraz założenia liniowości (RESET) i homoskedastyczności (Breusch–Pagan):
              </p>
              <div className="p-2.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35] space-y-1">
                <MathFormula
                  displayMode
                  math={`\\Delta R^2 = ${formatNum(analysis.model2.rSquared, 3)} - ${formatNum(analysis.model1.rSquared, 3)} = \\mathbf{${formatNum(analysis.deltaR2, 3)}},\\qquad D_i = \\frac{e_i^2}{(k+1)\\,MS_{\\text{res}}}\\cdot\\frac{h_i}{(1 - h_i)^2},\\; \\max(D_i) = \\mathbf{${formatNum(analysis.maxCooksD, 3)}}`}
                />
                <MathFormula
                  displayMode
                  math={`\\text{RESET:}\\; F(${analysis.assumptions.resetDf1},${analysis.assumptions.resetDf2}) = ${formatNum(analysis.assumptions.resetF, 2)}\\;(p\\;${analysis.assumptions.resetP < 0.001 ? '< .001' : `= ${formatApaP(analysis.assumptions.resetP)}`}),\\quad \\text{BP:}\\; \\chi^2(${analysis.assumptions.bpDf}) = ${formatNum(analysis.assumptions.bpChi2, 2)}\\;(p\\;${analysis.assumptions.bpP < 0.001 ? '< .001' : `= ${formatApaP(analysis.assumptions.bpP)}`})`}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
