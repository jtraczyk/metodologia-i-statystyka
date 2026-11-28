/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useMemo, useState } from 'react';
import { CustomPoint3D, LatentPoint3D, RegressionConfig } from './types';
import { DEFAULT_CONFIG, PRESET_SCENARIOS } from './data/defaults';
import {
  computeRegressionAnalysis,
  formatApaP,
  formatNum,
  generateOrthogonalLatentSample3D,
  materializePoints3D,
} from './utils/statistics';
import { ModuleContextBar, PresetItem } from '../../components/ModuleContextBar';
import { MathFormula } from '../../components/MathFormula';
import { RegressionControls } from './components/RegressionControls';
import { RegressionScatter2D } from './components/RegressionScatter2D';
import { RegressionScene3D } from './components/RegressionScene3D';
import { ApaTableCard } from './components/ApaTableCard';
import { DiagnosticsDeck } from './components/DiagnosticsDeck';
import { RegressionProcedure } from './components/RegressionProcedure';
import { StatsGuideModal } from './components/StatsGuideModal';

export default function App7() {
  const [config, setConfig] = useState<RegressionConfig>(DEFAULT_CONFIG);
  const [latentPoints, setLatentPoints] = useState<LatentPoint3D[]>(() =>
    generateOrthogonalLatentSample3D(DEFAULT_CONFIG.sampleSizeN, 2026)
  );
  const [customPoints, setCustomPoints] = useState<CustomPoint3D[]>([]);
  const [mobileViewMode, setMobileViewMode] = useState<'chart' | 'controls'>('chart');
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const points = useMemo(
    () => materializePoints3D(latentPoints, customPoints, config),
    [latentPoints, customPoints, config]
  );

  const analysis = useMemo(
    () => computeRegressionAnalysis(points, config),
    [points, config]
  );

  const handleChangeConfig = useCallback((updates: Partial<RegressionConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...updates };
      if (updates.sampleSizeN !== undefined && updates.sampleSizeN !== prev.sampleSizeN) {
        setLatentPoints(generateOrthogonalLatentSample3D(updates.sampleSizeN));
      }
      return next;
    });
  }, []);

  const handleResampleData = useCallback(() => {
    setLatentPoints(generateOrthogonalLatentSample3D(config.sampleSizeN));
  }, [config.sampleSizeN]);

  const handleAddCustomPoint = useCallback((x1: number, x2: number, y: number) => {
    setCustomPoints((prev) => [
      ...prev,
      { id: `custom-${Date.now()}-${Math.round(Math.random() * 1e5)}`, x1, x2, y },
    ]);
  }, []);

  const handleMoveCustomPoint2D = useCallback((id: string, x1: number, y: number) => {
    setCustomPoints((prev) =>
      prev.map((cp) => (cp.id === id ? { ...cp, x1, y } : cp))
    );
  }, []);

  const handleRemoveCustomPoint = useCallback((id: string) => {
    setCustomPoints((prev) => prev.filter((cp) => cp.id !== id));
  }, []);

  const handleAddOutlierPreset = useCallback(() => {
    const x1 = config.slope1 >= 0 ? 86 : 14;
    const x2 = config.slope2 >= 0 ? 84 : 16;
    const y = config.slope1 >= 0 ? 14 : 86;
    setCustomPoints((prev) => [
      ...prev,
      { id: `outlier-${Date.now()}-${Math.round(Math.random() * 1e4)}`, x1, x2, y },
    ]);
  }, [config.slope1, config.slope2]);

  const handleClearCustomPoints = useCallback(() => {
    setCustomPoints([]);
  }, []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = PRESET_SCENARIOS.find((p) => p.id === presetId);
    if (!preset) return;
    const nextConfig: RegressionConfig = {
      ...DEFAULT_CONFIG,
      ...preset.config,
    };
    setConfig(nextConfig);
    setLatentPoints(generateOrthogonalLatentSample3D(nextConfig.sampleSizeN));
    if (preset.customPoints && preset.customPoints.length > 0) {
      setCustomPoints(
        preset.customPoints.map((pt, idx) => ({
          id: `custom-preset-${Date.now()}-${idx}`,
          x1: pt.x1,
          x2: pt.x2,
          y: pt.y,
        }))
      );
    } else {
      setCustomPoints([]);
    }
  }, []);

  const handleReset = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    setLatentPoints(generateOrthogonalLatentSample3D(DEFAULT_CONFIG.sampleSizeN, 2026));
    setCustomPoints([]);
  }, []);

  const presets: PresetItem[] = useMemo(
    () => PRESET_SCENARIOS.map((p) => ({ id: p.id, label: p.title })),
    []
  );

  const active = analysis.activeModel;
  const p1 = active.predictors[0];
  const p2 = active.predictors[1];
  const isMultiple = config.mode === 'multiple';

  return (
    <div className="flex flex-col text-[#344b57] antialiased font-sans">
      <ModuleContextBar
        title="Regresja liniowa"
        badge="Aplikacja 7"
        presets={presets}
        onSelectPreset={handleSelectPreset}
        onReset={handleReset}
        onOpenGuide={() => setIsGuideOpen(true)}
        guideLabel="Przewodnik"
        mobileViewMode={mobileViewMode}
        onToggleMobileView={setMobileViewMode}
        controlsLabel="Model i Parametry"
        chartLabel="Wykres 2D / 3D i APA 7"
      />

      <main className="max-w-7xl w-full mx-auto p-3 sm:p-5 lg:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Controls */}
          <div className={`lg:col-span-4 ${mobileViewMode === 'controls' ? 'block' : 'hidden lg:block'}`}>
            <RegressionControls
              config={config}
              analysis={analysis}
              customPointCount={customPoints.length}
              onChangeConfig={handleChangeConfig}
              onResampleData={handleResampleData}
              onAddOutlierPreset={handleAddOutlierPreset}
              onClearCustomPoints={handleClearCustomPoints}
            />
          </div>

          {/* Right Column: KPI Cards, 2D/3D Plot, APA 7 Table, Diagnostics & Hidden Procedure */}
          <div className={`lg:col-span-8 flex flex-col gap-5 ${mobileViewMode === 'chart' ? 'block' : 'hidden lg:block'}`}>
            {/* Top 4 KPI Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-[#ecf7f4] border border-[#84c5ba]">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#1f5e54] mb-0.5">
                  <span>
                    Wyjaśniona (<MathFormula math="R^2" />)
                  </span>
                  <span className="font-mono text-[10px] tabular-nums">
                    <MathFormula math={`R = ${formatNum(active.r, 2)}`} />
                  </span>
                </div>
                <div className="text-xl font-extrabold font-mono text-[#15453d] tabular-nums">
                  {(active.rSquared * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-[#1f5e54] font-medium truncate mt-0.5 tabular-nums">
                  Skoryg. <MathFormula math={`R^2 = ${(active.adjRSquared * 100).toFixed(1)}\\%`} />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#f4f6f7] border border-[#cfd8dd]">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#344b57] mb-0.5">
                  <span>Test modelu (<MathFormula math="F" />)</span>
                  <span className="text-[10px] text-[#5a6c77] tabular-nums">
                    <MathFormula math={`df = (${active.df1},\\,${active.df2})`} />
                  </span>
                </div>
                <div className="text-xl font-extrabold font-mono text-[#1f2d35] tabular-nums">
                  <MathFormula math={`F = ${formatNum(active.fStat, 2)}`} />
                </div>
                <div className="text-[10px] text-[#5a6c77] font-semibold truncate mt-0.5 tabular-nums">
                  <MathFormula math={`p\\;${active.fPValue < 0.001 ? '< .001' : `= ${formatApaP(active.fPValue)}`}`} />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#fef5e7] border border-[#f4cc92]">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#9a5508] mb-0.5">
                  <span>Równanie regresji</span>
                  <span className="font-mono text-[10px]">{isMultiple ? '3D' : '2D'}</span>
                </div>
                <div className="text-xs sm:text-[13px] font-extrabold text-[#7c4306] tabular-nums leading-6 truncate">
                  <MathFormula
                    math={
                      isMultiple && p2
                        ? `\\hat{Y} = ${formatNum(active.interceptB0, 1)} ${p1.b >= 0 ? '+' : '-'} ${formatNum(Math.abs(p1.b), 2)}X_1 ${p2.b >= 0 ? '+' : '-'} ${formatNum(Math.abs(p2.b), 2)}X_2`
                        : `\\hat{Y} = ${formatNum(active.interceptB0, 1)} ${p1.b >= 0 ? '+' : '-'} ${formatNum(Math.abs(p1.b), 2)}X_1`
                    }
                  />
                </div>
                <div className="text-[10px] text-[#9a5508] font-semibold mt-0.5 tabular-nums">
                  Błąd std. estymacji: <MathFormula math={`s_e = ${formatNum(active.residualSE, 2)}`} />
                </div>
                <div className="text-[10px] text-[#9a5508]/85 leading-tight mt-0.5">
                  Typowe odchylenie wyników <MathFormula math="Y" /> od prognozy <MathFormula math="\hat{Y}" />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-[#cfd8dd]">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#344b57] mb-0.5">
                  <span>{isMultiple ? 'Współliniowość / ΔR²' : 'Waga standaryzowana'}</span>
                  <span className="text-[10px] text-[#5a6c77] tabular-nums">
                    {isMultiple ? 'VIF' : 'β₁'}
                  </span>
                </div>
                {isMultiple ? (
                  <>
                    <div
                      className={`text-xl font-extrabold font-mono tabular-nums ${
                        (p1?.vif ?? 1) >= 5 ? 'text-[#b91c1c]' : 'text-[#1f2d35]'
                      }`}
                    >
                      VIF = {formatNum(p1?.vif ?? 1, 2)}
                    </div>
                    <div className="text-[10px] text-[#5a6c77] font-medium truncate mt-0.5 tabular-nums">
                      Przyrost <MathFormula math={`\\Delta R^2 = +${(analysis.deltaR2 * 100).toFixed(1)}\\%`} />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-xl font-extrabold font-mono text-[#1f2d35] tabular-nums">
                      <MathFormula math={`\\beta_1 = ${formatNum(p1?.beta ?? 0, 2)}`} />
                    </div>
                    <div className="text-[10px] text-[#5a6c77] font-medium truncate mt-0.5 tabular-nums">
                      Wpływowe (Cook): {analysis.influentialCount}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Interactive 2D Scatter or Rotatable 3D WebGL Plot */}
            {config.mode === 'simple' ? (
              <RegressionScatter2D
                config={config}
                analysis={analysis}
                onAddCustomPoint={handleAddCustomPoint}
                onMoveCustomPoint2D={handleMoveCustomPoint2D}
                onRemoveCustomPoint={handleRemoveCustomPoint}
              />
            ) : (
              <RegressionScene3D
                config={config}
                analysis={analysis}
                onAddCustomPoint={handleAddCustomPoint}
                onRemoveCustomPoint={handleRemoveCustomPoint}
              />
            )}

            {/* APA 7 Regression Table */}
            <ApaTableCard config={config} analysis={analysis} />

            {/* Psychology Student Diagnostics Deck (Beta/sr2/Delta R2, VIF, Assumptions, Residuals/Cook's D) */}
            <DiagnosticsDeck
              config={config}
              analysis={analysis}
              onChangeConfig={handleChangeConfig}
              onRemoveCustomPoint={handleRemoveCustomPoint}
            />

            {/* Hidden / Collapsible Step-by-Step LaTeX Calculation Procedure */}
            <RegressionProcedure config={config} analysis={analysis} />
          </div>
        </div>
      </main>

      <StatsGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
}
