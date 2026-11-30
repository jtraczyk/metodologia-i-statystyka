/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  AssumptionPattern,
  CooksRule,
  RegressionAnalysis,
  RegressionConfig,
} from '../types';
import { formatApaP, formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { ResidualNormalityAnimator } from './ResidualNormalityAnimator';
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  Activity,
  ShieldAlert,
  LineChart,
} from 'lucide-react';

interface DiagnosticsDeckProps {
  config: RegressionConfig;
  analysis: RegressionAnalysis;
  onChangeConfig: (updates: Partial<RegressionConfig>) => void;
  onRemoveCustomPoint: (id: string) => void;
}

type DiagTab = 'weights' | 'collinearity' | 'assumptions' | 'residuals';

export const DiagnosticsDeck: React.FC<DiagnosticsDeckProps> = ({
  config,
  analysis,
  onChangeConfig,
  onRemoveCustomPoint,
}) => {
  const [activeTab, setActiveTab] = useState<DiagTab>('weights');

  const isMultiple = config.mode === 'multiple';
  const m1 = analysis.model1;
  const m2 = analysis.model2;
  const active = analysis.activeModel;
  const { assumptions } = analysis;

  const vif = m2.predictors[0]?.vif ?? 1;
  const tolerance = m2.predictors[0]?.tolerance ?? 1;
  const seInflation = Math.sqrt(vif);

  // Residual plot domain (Residuals vs Fitted)
  const predVals = analysis.diagnostics.map((d) => d.yHat);
  const resVals = analysis.diagnostics.map((d) => d.residual);
  const minPred = Math.min(...predVals, 10);
  const maxPred = Math.max(...predVals, 90);
  const maxAbsRes = Math.max(15, ...resVals.map((r) => Math.abs(r))) * 1.15;

  const rWidth = 580;
  const rHeight = 246;
  const rMargin = { top: 20, right: 20, bottom: 44, left: 56 };
  const rPlotW = rWidth - rMargin.left - rMargin.right;
  const rPlotH = rHeight - rMargin.top - rMargin.bottom;

  const rxScale = (v: number) =>
    rMargin.left + ((v - minPred) / Math.max(1, maxPred - minPred)) * rPlotW;
  const ryScale = (v: number) =>
    rMargin.top + rPlotH / 2 - (v / maxAbsRes) * (rPlotH / 2);

  const linearityLoessPath =
    assumptions.linearityLoess.length > 1
      ? assumptions.linearityLoess
          .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${rxScale(pt.x).toFixed(1)} ${ryScale(pt.y).toFixed(1)}`)
          .join(' ')
      : '';

  // Scale-Location plot domain (sqrt(|stdResidual|) vs Fitted)
  const sqrtResVals = analysis.diagnostics.map((d) => d.sqrtAbsStdResidual);
  const maxSqrtRes = Math.max(1.8, ...sqrtResVals) * 1.12;
  const syScale = (v: number) =>
    rMargin.top + rPlotH - (Math.min(maxSqrtRes, Math.max(0, v)) / maxSqrtRes) * rPlotH;

  const scaleLocLoessPath =
    assumptions.scaleLocationLoess.length > 1
      ? assumptions.scaleLocationLoess
          .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${rxScale(pt.x).toFixed(1)} ${syScale(pt.y).toFixed(1)}`)
          .join(' ')
      : '';

  const sharedVariance = isMultiple
    ? Math.max(
        0,
        m2.rSquared - m2.predictors.reduce((acc, p) => acc + p.srSquared, 0)
      )
    : 0;

  const anyAssumptionViolated =
    assumptions.linearityViolated ||
    assumptions.homoscedasticityViolated ||
    assumptions.normalityViolated;

  const cooksRuleOptions: { id: CooksRule; label: string }[] = [
    { id: '0.5', label: 'D > 0,5' },
    { id: '1.0', label: 'D > 1,0' },
    { id: '4_df', label: '4/(N−k−1)' },
  ];

  const patternOptions: { id: AssumptionPattern; label: string }[] = [
    { id: 'standard', label: 'Dane wzorcowe (liniowe)' },
    { id: 'nonlinear', label: 'Testuj nieliniowość (U)' },
    { id: 'heteroscedastic', label: 'Testuj heteroskedastyczność' },
    { id: 'skewed_residuals', label: 'Testuj skośność reszt' },
  ];

  return (
    <div className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-4 sm:p-5 flex flex-col gap-4 text-[#344b57]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#1f2d35]">
            Diagnostyka i założenia modelu
          </h3>
          <p className="text-xs text-[#6d7b83]">
            Wagi <MathFormula math="\beta" />, wkład <MathFormula math="sr^2" />, współliniowość <MathFormula math="\text{VIF}" />, testowanie liniowości, homoskedastyczności i normalności reszt oraz Cook’s D
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#f4f6f7] border border-[#dfe5e8] text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('weights')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'weights'
                ? 'bg-[#344b57] text-white shadow-2xs'
                : 'text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Wagi β, sr, sr² i ΔR²</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('collinearity')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'collinearity'
                ? 'bg-[#344b57] text-white shadow-2xs'
                : 'text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Współliniowość (VIF)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('assumptions')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'assumptions'
                ? 'bg-[#344b57] text-white shadow-2xs'
                : anyAssumptionViolated
                ? 'text-[#b91c1c] hover:text-[#991b1b]'
                : 'text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            <LineChart className="w-3.5 h-3.5" />
            <span>
              Założenia modelu{anyAssumptionViolated ? ' (!)' : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('residuals')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'residuals'
                ? 'bg-[#344b57] text-white shadow-2xs'
                : 'text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>
              Reszty i Cook ({analysis.influentialCount})
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: Weights Beta, sr^2, and Hierarchical Model 1 vs Model 2 */}
      {activeTab === 'weights' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Hierarchical Model Comparison */}
            <div className="p-3.5 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2.5">
              <div className="text-xs font-bold text-[#1f2d35]">
                Porównanie hierarchiczne: 1 vs 2 predyktory
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between text-[11px] mb-1 tabular-nums">
                    <span>
                      Model 1 (<MathFormula math="X_1" />):
                    </span>
                    <strong className="font-mono text-[#344b57]">
                      R² = {(m1.rSquared * 100).toFixed(1)}% (skoryg. {(m1.adjRSquared * 100).toFixed(1)}%)
                    </strong>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#e2e7ea] overflow-hidden">
                    <div
                      className="h-full bg-[#344b57] transition-all"
                      style={{ width: `${Math.min(100, m1.rSquared * 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1 tabular-nums">
                    <span>
                      Model 2 (<MathFormula math="X_1 + X_2" />):
                    </span>
                    <strong className="font-mono text-[#1f5e54]">
                      R² = {(m2.rSquared * 100).toFixed(1)}% (skoryg. {(m2.adjRSquared * 100).toFixed(1)}%)
                    </strong>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#e2e7ea] overflow-hidden flex">
                    <div
                      className="h-full bg-[#344b57]"
                      style={{ width: `${Math.min(100, m1.rSquared * 100)}%` }}
                    />
                    <div
                      className="h-full bg-[#2a7b6f]"
                      style={{ width: `${Math.min(100 - m1.rSquared * 100, analysis.deltaR2 * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#dfe5e8] text-[11px] text-[#455a66] tabular-nums">
                Dodanie drugiego predyktora (<strong className="text-[#1f2d35]">{config.x2Label}</strong>) zwiększa wyjaśnioną wariancję o{' '}
                <strong className="text-[#1f5e54]">
                  <MathFormula math={`\\Delta R^2 = ${(analysis.deltaR2 * 100).toFixed(1)}\\%`} />
                </strong>{' '}
                (<MathFormula math={`\\Delta F(${analysis.deltaDf1}, ${analysis.deltaDf2}) = ${formatNum(analysis.deltaF, 2)},\\; p ${analysis.deltaP < 0.001 ? '< .001' : `= ${formatApaP(analysis.deltaP)}`}`} />).
              </div>
            </div>

            {/* Unique vs Shared Variance Breakdown + Semipartial r Interpretation */}
            <div className="p-3.5 rounded-xl bg-[#ecf7f4]/60 border border-[#84c5ba] space-y-2.5">
              <div className="text-xs font-bold text-[#15453d]">
                Korelacja semicząstkowa (<MathFormula math="sr" />) i wkład unikalny (<MathFormula math="sr^2" />)
              </div>
              <div className="space-y-1.5 text-xs">
                {active.predictors.map((p) => (
                  <div
                    key={`wk-${p.key}`}
                    className="p-2.5 rounded-lg bg-white border border-[#cfe8e3] flex items-center justify-between gap-2 tabular-nums"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#1f2d35] truncate">{p.label}</div>
                      <div className="text-[11px] text-[#5a6c77]">
                        <MathFormula math={`r = ${formatNum(p.zeroOrderR, 2)},\\; \\beta = ${formatNum(p.beta, 2)}`} />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-right">
                      <div>
                        <div className="font-mono font-extrabold text-[#344b57]">
                          {p.sr >= 0 ? `+${formatNum(p.sr, 3)}` : formatNum(p.sr, 3)}
                        </div>
                        <div className="text-[10px] text-[#5a6c77]">
                          semicz. <MathFormula math="sr" />
                        </div>
                      </div>
                      <div className="pl-2.5 border-l border-[#e2e7ea]">
                        <div className="font-mono font-extrabold text-[#1f5e54]">
                          {(p.srSquared * 100).toFixed(1)}%
                        </div>
                        <div className="text-[10px] text-[#5a6c77]">
                          unikalne <MathFormula math="sr^2" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {isMultiple && (
                  <div className="p-2 rounded-lg bg-[#fef5e7] border border-[#f4cc92] flex items-center justify-between text-[11px] text-[#7c4306] tabular-nums">
                    <span>Wariancja wspólna (nakładanie się <MathFormula math="X_1" /> i <MathFormula math="X_2" />):</span>
                    <strong className="font-mono">{(sharedVariance * 100).toFixed(1)}%</strong>
                  </div>
                )}
              </div>

              <div className="p-2.5 rounded-lg bg-white/85 border border-[#cfe8e3] text-[11px] text-[#15453d] leading-relaxed space-y-1">
                <div>
                  <strong>Jak interpretować <MathFormula math="sr" />?</strong> Korelacja semicząstkowa (<MathFormula math="sr" />, w SPSS: <em>Part</em>) mierzy siłę i kierunek związku między <MathFormula math="Y" /> a <strong>unikalną częścią</strong> predyktora (po odfiltrowaniu wpływu drugiego predyktora wyłącznie z tego <MathFormula math="X" />).
                </div>
                {isMultiple && active.predictors[0] && active.predictors[1] ? (
                  <div>
                    Dla <strong>{active.predictors[0].label}</strong>: korelacja prosta wynosi{' '}
                    <MathFormula math={`r = ${formatNum(active.predictors[0].zeroOrderR, 2)}`} />, a po kontroli{' '}
                    <strong>{active.predictors[1].label}</strong> spada/zmienia się do{' '}
                    <MathFormula math={`sr = ${formatNum(active.predictors[0].sr, 2)}`} /> — jej kwadrat (
                    <MathFormula math={`sr^2 = ${(active.predictors[0].srSquared * 100).toFixed(1)}\\%`} />) to dokładny przyrost <MathFormula math="R^2" />, jaki wnosi ten predyktor ponad drugi.
                  </div>
                ) : (
                  <div>
                    W modelu z jednym predyktorem nie kontrolujemy innych zmiennych, więc korelacja semicząstkowa jest równa zwykłej korelacji Pearsona (<MathFormula math="sr = r" />), a <MathFormula math="sr^2 = R^2" />.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Multicollinearity Diagnostics (VIF & Tolerance) */}
      {activeTab === 'collinearity' && (
        <div className="space-y-3">
          {!isMultiple ? (
            <div className="p-4 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] text-xs text-[#455a66]">
              W regresji prostej (z 1 predyktorem) problem współliniowości nie występuje (<MathFormula math="\text{VIF} = 1{,}00,\; \text{Tolerancja} = 1{,}00" />). Przełącz model na <strong>2 predyktory (3D)</strong> i przesuń suwak <MathFormula math="r_{X_1,X_2}" />, aby zobaczyć wpływ współliniowości.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] tabular-nums">
                <div className="text-[11px] font-bold text-[#5a6c77]">Korelacja predyktorów</div>
                <div className="text-xl font-extrabold font-mono text-[#1f2d35] mt-0.5">
                  <MathFormula math={`r_{12} = ${formatNum(analysis.r12, 3)}`} />
                </div>
                <div className="text-[11px] text-[#5a6c77] mt-1">
                  Wspólna wariancja predyktorów: {(analysis.r12 * analysis.r12 * 100).toFixed(1)}%
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] tabular-nums">
                <div className="text-[11px] font-bold text-[#5a6c77]">Tolerancja (<MathFormula math="1 - r_{12}^2" />)</div>
                <div className="text-xl font-extrabold font-mono text-[#1f2d35] mt-0.5">
                  {formatNum(tolerance, 3)}
                </div>
                <div className="text-[11px] text-[#5a6c77] mt-1">
                  {(tolerance * 100).toFixed(1)}% unikalnej informacji w każdym predyktorze
                </div>
              </div>

              <div
                className={`p-3.5 rounded-xl border tabular-nums ${
                  vif >= 5
                    ? 'bg-[#fef2f2] border-[#fca5a5]'
                    : vif >= 2.5
                    ? 'bg-[#fef5e7] border-[#f4cc92]'
                    : 'bg-[#ecf7f4] border-[#84c5ba]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>Wskaźnik VIF</span>
                  {vif >= 5 ? (
                    <span className="flex items-center gap-1 text-[#b91c1c]">
                      <AlertTriangle className="w-3.5 h-3.5" /> Wysoka
                    </span>
                  ) : vif >= 2.5 ? (
                    <span className="text-[#9a5508]">Umiarkowana</span>
                  ) : (
                    <span className="flex items-center gap-1 text-[#1f5e54]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Bezpieczna
                    </span>
                  )}
                </div>
                <div className="text-xl font-extrabold font-mono text-[#1f2d35] mt-0.5">
                  {formatNum(vif, 2)}
                </div>
                <div className="text-[11px] text-[#455a66] mt-1">
                  <MathFormula math={`SE(B)`} /> rośnie <strong>{formatNum(seInflation, 2)}×</strong> względem predyktorów niezależnych.
                </div>
              </div>
            </div>
          )}

          {isMultiple && (
            <p className="text-xs text-[#455a66] bg-[#f7f9fa] p-3 rounded-xl border border-[#dfe5e8] leading-relaxed">
              <strong className="text-[#1f2d35]">Wskazówka metodologiczna:</strong> W badaniach psychologicznych{' '}
              <MathFormula math="\text{VIF} \ge 5" /> (lub <MathFormula math="\text{Tolerancja} < 0{,}20" />) sygnalizuje silną współliniowość. Powoduje ona gwałtowny wzrost błędu standardowego (<MathFormula math="SE\,B" />), utratę istotności statystycznej predyktorów mimo wysokiego <MathFormula math="R^2" /> całego modelu, a nawet niestabilność znaków współczynników <MathFormula math="B" />.
            </p>
          )}
        </div>
      )}

      {/* TAB 3: Linearity (Ramsey RESET) & Homoscedasticity (Breusch-Pagan) */}
      {activeTab === 'assumptions' && (
        <div className="space-y-3.5">
          {/* Interactive Pattern Simulator Strip */}
          <div className="p-2.5 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#344b57]">
              Symulacja założeń na próbie:
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {patternOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeConfig({ assumptionPattern: opt.id })}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    config.assumptionPattern === opt.id
                      ? opt.id === 'standard'
                        ? 'bg-[#2a7b6f] text-white'
                        : 'bg-[#e28b1f] text-white'
                      : 'bg-white border border-[#cfd8dd] text-[#455a66] hover:bg-[#eef2f4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Formal Statistical Test Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Linearity: Ramsey RESET */}
            <div
              className={`p-3.5 rounded-xl border space-y-1.5 tabular-nums ${
                assumptions.linearityViolated
                  ? 'bg-[#fef2f2] border-[#fca5a5]'
                  : 'bg-[#ecf7f4]/70 border-[#84c5ba]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1f2d35]">
                  1. Liniowość (RESET Ramseya)
                </span>
                {assumptions.linearityViolated ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#b91c1c] shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5" /> Naruszone
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1f5e54] shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Spełnione
                  </span>
                )}
              </div>

              <div className="text-[13px] font-extrabold font-mono text-[#1f2d35]">
                <MathFormula
                  math={`F(${assumptions.resetDf1},\\,${assumptions.resetDf2}) = ${formatNum(assumptions.resetF, 2)},\\; p\\;${
                    assumptions.resetP < 0.001 ? '< .001' : `= ${formatApaP(assumptions.resetP)}`
                  }`}
                />
              </div>

              <p className="text-[11px] text-[#455a66] leading-snug">
                {assumptions.linearityViolated
                  ? 'Wykryto istotną krzywiznę (ŷ², ŷ³). Prosta lub płaszczyzna nie oddaje kształtu zależności.'
                  : 'Brak podstaw do odrzucenia liniowości (krzywa LOESS układa się blisko e = 0).'}
              </p>
            </div>

            {/* Homoscedasticity: Koenker Breusch-Pagan */}
            <div
              className={`p-3.5 rounded-xl border space-y-1.5 tabular-nums ${
                assumptions.homoscedasticityViolated
                  ? 'bg-[#fef2f2] border-[#fca5a5]'
                  : 'bg-[#ecf7f4]/70 border-[#84c5ba]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1f2d35]">
                  2. Homosked. (Breusch–Pagan)
                </span>
                {assumptions.homoscedasticityViolated ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#b91c1c] shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5" /> Naruszone
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1f5e54] shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Spełnione
                  </span>
                )}
              </div>

              <div className="text-[13px] font-extrabold font-mono text-[#1f2d35] flex flex-wrap items-center justify-between gap-1">
                <MathFormula
                  math={`\\chi^2(${assumptions.bpDf}) = ${formatNum(assumptions.bpChi2, 2)},\\; p\\;${
                    assumptions.bpP < 0.001 ? '< .001' : `= ${formatApaP(assumptions.bpP)}`
                  }`}
                />
              </div>

              <p className="text-[11px] text-[#455a66] leading-snug">
                {assumptions.homoscedasticityViolated
                  ? 'Wariancja reszt zmienia się wzdłuż ŷ („lejek”). Błędy SE B i wartości p mogą być zniekształcone.'
                  : 'Rozrzut reszt pozostaje zbliżony w całym zakresie prognoz ŷ (stała wariancja błędu).'}
              </p>
            </div>

            {/* Normality of Residuals: Shapiro-Wilk */}
            <div
              className={`p-3.5 rounded-xl border space-y-1.5 tabular-nums ${
                assumptions.normalityViolated
                  ? 'bg-[#fef2f2] border-[#fca5a5]'
                  : 'bg-[#ecf7f4]/70 border-[#84c5ba]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1f2d35]">
                  3. Normalność reszt (Shapiro–Wilk)
                </span>
                {assumptions.normalityViolated ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#b91c1c] shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5" /> Naruszone
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1f5e54] shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Spełnione
                  </span>
                )}
              </div>

              <div className="text-[13px] font-extrabold font-mono text-[#1f2d35]">
                <MathFormula
                  math={`W = ${formatNum(assumptions.shapiroW, 3)},\\; p\\;${
                    assumptions.shapiroP < 0.001 ? '< .001' : `= ${formatApaP(assumptions.shapiroP)}`
                  }`}
                />
              </div>

              <p className="text-[11px] text-[#455a66] leading-snug">
                {assumptions.normalityViolated
                  ? `Rozkład reszt odbiega od normy (skośność = ${formatNum(assumptions.residualSkewness, 2)}). W małych próbach wpływa to na przedziały ufności i testy t/F.`
                  : `Brak podstaw do odrzucenia normalności reszt (skośność = ${formatNum(assumptions.residualSkewness, 2)}, punkty na wykresie Q–Q blisko linii 45°).`}
              </p>
            </div>
          </div>

          {/* 2 Diagnostic Plots Side-by-Side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* Plot 1: Residuals vs Fitted + LOESS */}
            <div className="p-2.5 rounded-xl bg-[#fafbfc] border border-[#dfe5e8]">
              <div className="text-[11px] font-bold text-[#344b57] mb-1 px-1 flex justify-between">
                <span>
                  Liniowość: <MathFormula math="e_i" /> vs <MathFormula math="\hat{y}_i" />
                </span>
                <span className="text-[#e28b1f] font-semibold">Linia = trend LOESS</span>
              </div>
              <svg viewBox={`0 0 ${rWidth} ${rHeight}`} className="w-full h-auto block">
                <rect
                  x={rMargin.left}
                  y={rMargin.top}
                  width={rPlotW}
                  height={rPlotH}
                  fill="#ffffff"
                  stroke="#dfe5e8"
                />
                <line
                  x1={rMargin.left}
                  y1={ryScale(0)}
                  x2={rMargin.left + rPlotW}
                  y2={ryScale(0)}
                  stroke="#344b57"
                  strokeWidth="1.3"
                  strokeDasharray="4 3"
                />
                {analysis.diagnostics.map((d) => (
                  <circle
                    key={`ass-lin-${d.id}`}
                    cx={rxScale(d.yHat)}
                    cy={ryScale(d.residual)}
                    r={d.isCustom ? 4.4 : 3.4}
                    fill={d.isCustom ? '#e28b1f' : '#344b57'}
                    fillOpacity="0.78"
                    stroke="#ffffff"
                    strokeWidth="0.9"
                  />
                ))}
                {linearityLoessPath && (
                  <path
                    d={linearityLoessPath}
                    fill="none"
                    stroke="#e28b1f"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                )}
                <text
                  x={rMargin.left + rPlotW / 2}
                  y={rHeight - 10}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill="#344b57"
                >
                  Wartość przewidywana (ŷ)
                </text>
                <text
                  x={18}
                  y={rMargin.top + rPlotH / 2}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill="#344b57"
                  transform={`rotate(-90 18 ${rMargin.top + rPlotH / 2})`}
                >
                  Reszta (y − ŷ)
                </text>
              </svg>
            </div>

            {/* Plot 2: Scale-Location (sqrt(|std residual|) vs Fitted) + LOESS */}
            <div className="p-2.5 rounded-xl bg-[#fafbfc] border border-[#dfe5e8]">
              <div className="text-[11px] font-bold text-[#344b57] mb-1 px-1 flex justify-between">
                <span>
                  Homoskedastyczność: <MathFormula math="\sqrt{|z_{e,i}|}" /> vs <MathFormula math="\hat{y}_i" />
                </span>
                <span className="text-[#2a7b6f] font-semibold">Pozioma = stała wariancja</span>
              </div>
              <svg viewBox={`0 0 ${rWidth} ${rHeight}`} className="w-full h-auto block">
                <rect
                  x={rMargin.left}
                  y={rMargin.top}
                  width={rPlotW}
                  height={rPlotH}
                  fill="#ffffff"
                  stroke="#dfe5e8"
                />
                {analysis.diagnostics.map((d) => (
                  <circle
                    key={`ass-sl-${d.id}`}
                    cx={rxScale(d.yHat)}
                    cy={syScale(d.sqrtAbsStdResidual)}
                    r={d.isCustom ? 4.4 : 3.4}
                    fill={d.isCustom ? '#e28b1f' : '#344b57'}
                    fillOpacity="0.78"
                    stroke="#ffffff"
                    strokeWidth="0.9"
                  />
                ))}
                {scaleLocLoessPath && (
                  <path
                    d={scaleLocLoessPath}
                    fill="none"
                    stroke="#2a7b6f"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                )}
                <text
                  x={rMargin.left + rPlotW / 2}
                  y={rHeight - 10}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill="#344b57"
                >
                  Wartość przewidywana (ŷ)
                </text>
                <text
                  x={18}
                  y={rMargin.top + rPlotH / 2}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill="#344b57"
                  transform={`rotate(-90 18 ${rMargin.top + rPlotH / 2})`}
                >
                  √|Reszta standaryzowana|
                </text>
              </svg>
            </div>
          </div>

          {/* Animated Normality of Residuals (Histogram + Normal Bell / Q-Q Plot) */}
          <ResidualNormalityAnimator
            diagnostics={analysis.diagnostics}
            assumptions={assumptions}
            residualSE={active.residualSE}
          />
        </div>
      )}

      {/* TAB 4: Residual Plot & Cook's Distance Influential Cases */}
      {activeTab === 'residuals' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
            {/* Residual Plot SVG (7 cols) */}
            <div className="lg:col-span-7 p-2.5 rounded-xl bg-[#fafbfc] border border-[#dfe5e8]">
              <div className="text-[11px] font-bold text-[#344b57] mb-1 px-1 flex justify-between">
                <span>
                  Wykres reszt (<MathFormula math="e_i" /> względem <MathFormula math="\hat{y}_i" />)
                </span>
                <span className="text-[#6d7b83] font-normal">Czerwone = Cook’s D powyżej progu</span>
              </div>
              <svg viewBox={`0 0 ${rWidth} ${rHeight}`} className="w-full h-auto block">
                <rect
                  x={rMargin.left}
                  y={rMargin.top}
                  width={rPlotW}
                  height={rPlotH}
                  fill="#ffffff"
                  stroke="#dfe5e8"
                />
                {/* Zero reference line */}
                <line
                  x1={rMargin.left}
                  y1={ryScale(0)}
                  x2={rMargin.left + rPlotW}
                  y2={ryScale(0)}
                  stroke="#344b57"
                  strokeWidth="1.4"
                  strokeDasharray="4 3"
                />
                {/* ±2 SE bands */}
                {[2 * active.residualSE, -2 * active.residualSE].map((band, idx) =>
                  Math.abs(band) < maxAbsRes ? (
                    <line
                      key={`band-${idx}`}
                      x1={rMargin.left}
                      y1={ryScale(band)}
                      x2={rMargin.left + rPlotW}
                      y2={ryScale(band)}
                      stroke="#cbd5e1"
                      strokeDasharray="2 3"
                    />
                  ) : null
                )}

                {linearityLoessPath && (
                  <path
                    d={linearityLoessPath}
                    fill="none"
                    stroke="#e28b1f"
                    strokeWidth="2"
                    strokeOpacity="0.85"
                  />
                )}

                {analysis.diagnostics.map((d) => (
                  <circle
                    key={`respt-${d.id}`}
                    cx={rxScale(d.yHat)}
                    cy={ryScale(d.residual)}
                    r={d.isInfluential ? 5.5 : d.isCustom ? 4.8 : 3.6}
                    fill={d.isInfluential ? '#dc2626' : d.isCustom ? '#e28b1f' : '#344b57'}
                    fillOpacity="0.85"
                    stroke="#ffffff"
                    strokeWidth="1"
                  />
                ))}

                <text
                  x={rMargin.left + rPlotW / 2}
                  y={rHeight - 10}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill="#344b57"
                >
                  Wartość przewidywana (ŷ)
                </text>
                <text
                  x={18}
                  y={rMargin.top + rPlotH / 2}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill="#344b57"
                  transform={`rotate(-90 18 ${rMargin.top + rPlotH / 2})`}
                >
                  Reszta (y − ŷ)
                </text>
              </svg>
            </div>

            {/* Influential Observations List (5 cols) */}
            <div className="lg:col-span-5 p-3 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-bold text-[#1f2d35]">
                <span>Odległość Cooka (Dᵢ)</span>
                <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-white border border-[#cfd8dd] text-[10px]">
                  {cooksRuleOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeConfig({ cooksRule: opt.id })}
                      className={`px-1.5 py-0.5 rounded font-mono font-semibold cursor-pointer transition-colors ${
                        config.cooksRule === opt.id
                          ? 'bg-[#344b57] text-white'
                          : 'text-[#5a6c77] hover:text-[#1f2d35]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-[#5a6c77] leading-snug">
                Domyślny próg <MathFormula math="D_i > 0{,}5" /> (<MathFormula math="> 1{,}0" /> krytyczny) wyławia punkty realnie zniekształcające model. Czuły próg przesiewowy{' '}
                <MathFormula math={`4/(N-k-1) = ${formatNum(analysis.cooksScreeningThreshold, 3)}`} />{' '}
                w normalnych próbach wskazuje ~5–10% skrajnych obserwacji (tu: {analysis.screeningCount}).
              </p>

              <div className="max-h-[155px] overflow-y-auto space-y-1.5 pr-1">
                {analysis.diagnostics
                  .slice()
                  .sort((a, b) => b.cooksD - a.cooksD)
                  .slice(0, 6)
                  .map((d) => (
                    <div
                      key={`cook-${d.id}`}
                      className={`p-2 rounded-lg border text-[11px] flex items-center justify-between gap-2 tabular-nums ${
                        d.isInfluential
                          ? 'bg-[#fef2f2] border-[#fca5a5] text-[#991b1b]'
                          : d.isScreeningFlagged
                          ? 'bg-[#fef5e7] border-[#f4cc92] text-[#7c4306]'
                          : 'bg-white border-[#dfe5e8] text-[#344b57]'
                      }`}
                    >
                      <div>
                        <span className="font-bold">#{d.index}</span>{' '}
                        {d.isCustom && <span className="text-[#9a5508] font-semibold">(własny)</span>}
                        {d.cooksD > 1.0 && (
                          <span className="ml-1 text-[10px] font-bold text-[#b91c1c]">· krytyczna</span>
                        )}
                        {!d.isInfluential && d.isScreeningFlagged && (
                          <span className="ml-1 text-[10px] font-semibold text-[#9a5508]">· próg 4/df</span>
                        )}
                        <span className="block font-mono text-[10px]">
                          e={d.residual >= 0 ? '+' : ''}
                          {formatNum(d.residual, 1)}, h={formatNum(d.leverage, 2)}
                        </span>
                      </div>
                      <div className="text-right flex items-center gap-2">
                        <span className="font-mono font-bold">D = {formatNum(d.cooksD, 3)}</span>
                        {d.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomPoint(d.id)}
                            className="px-1.5 py-0.5 rounded bg-white border border-[#fca5a5] text-[#b91c1c] hover:bg-[#fee2e2] cursor-pointer text-[10px] font-semibold"
                          >
                            Usuń
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
