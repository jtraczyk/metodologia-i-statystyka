/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback } from 'react';
import { CorrelationConfig, CustomPoint, LatentPoint } from './types';
import { DEFAULT_CONFIG, PRESET_SCENARIOS } from './data/defaults';
import {
  generateOrthogonalLatentSample,
  materializePoints,
  computeCorrelationResults,
} from './utils/statistics';
import { ModuleContextBar, PresetItem } from '../../components/ModuleContextBar';
import { CorrelationControls } from './components/CorrelationControls';
import { CorrelationCanvas } from './components/CorrelationCanvas';
import { CorrelationStatsSummary } from './components/CorrelationStatsSummary';
import { StatsGuideModal } from './components/StatsGuideModal';

export default function App6() {
  const [config, setConfig] = useState<CorrelationConfig>(DEFAULT_CONFIG);
  const [latentPoints, setLatentPoints] = useState<LatentPoint[]>(() =>
    generateOrthogonalLatentSample(DEFAULT_CONFIG.sampleSizeN, 1234)
  );
  const [customPoints, setCustomPoints] = useState<CustomPoint[]>([]);
  const [mobileViewMode, setMobileViewMode] = useState<'chart' | 'controls'>('chart');
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Materialize random + custom points whenever targetR, latentPoints, or customPoints change
  const points = useMemo(
    () => materializePoints(latentPoints, customPoints, config.targetR),
    [latentPoints, customPoints, config.targetR]
  );

  // Live statistical computation for all points (r, R², OLS, t, p)
  const results = useMemo(
    () => computeCorrelationResults(points, config.alpha),
    [points, config.alpha]
  );

  const handleChangeConfig = useCallback((updates: Partial<CorrelationConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...updates };
      if (updates.sampleSizeN !== undefined && updates.sampleSizeN !== prev.sampleSizeN) {
        setLatentPoints(generateOrthogonalLatentSample(updates.sampleSizeN));
      }
      return next;
    });
  }, []);

  const handleResampleData = useCallback(() => {
    setLatentPoints(generateOrthogonalLatentSample(config.sampleSizeN));
  }, [config.sampleSizeN]);

  const handleAddCustomPoint = useCallback((x: number, y: number) => {
    setCustomPoints((prev) => [
      ...prev,
      { id: `custom-${Date.now()}-${Math.round(Math.random() * 1e5)}`, x, y },
    ]);
  }, []);

  const handleMoveCustomPoint = useCallback((id: string, x: number, y: number) => {
    setCustomPoints((prev) =>
      prev.map((cp) => (cp.id === id ? { ...cp, x, y } : cp))
    );
  }, []);

  const handleRemoveCustomPoint = useCallback((id: string) => {
    setCustomPoints((prev) => prev.filter((cp) => cp.id !== id));
  }, []);

  const handleClearCustomPoints = useCallback(() => {
    setCustomPoints([]);
  }, []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = PRESET_SCENARIOS.find((p) => p.id === presetId);
    if (!preset) return;

    const nextConfig: CorrelationConfig = {
      ...DEFAULT_CONFIG,
      ...preset.config,
    };
    setConfig(nextConfig);
    setLatentPoints(generateOrthogonalLatentSample(nextConfig.sampleSizeN));

    if (preset.customPoints && preset.customPoints.length > 0) {
      setCustomPoints(
        preset.customPoints.map((pt, idx) => ({
          id: `custom-preset-${Date.now()}-${idx}`,
          x: pt.x,
          y: pt.y,
        }))
      );
    } else {
      setCustomPoints([]);
    }
  }, []);

  const handleReset = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    setLatentPoints(generateOrthogonalLatentSample(DEFAULT_CONFIG.sampleSizeN, 1234));
    setCustomPoints([]);
  }, []);

  const presets: PresetItem[] = useMemo(
    () => PRESET_SCENARIOS.map((p) => ({ id: p.id, label: p.title })),
    []
  );

  return (
    <div className="flex flex-col text-[#344b57] antialiased font-sans">
      {/* Module Context Toolbar */}
      <ModuleContextBar
        title="Korelacja i regresja liniowa (r, R², p)"
        badge="Aplikacja 6"
        presets={presets}
        onSelectPreset={handleSelectPreset}
        onReset={handleReset}
        onOpenGuide={() => setIsGuideOpen(true)}
        guideLabel="Przewodnik"
        mobileViewMode={mobileViewMode}
        onToggleMobileView={setMobileViewMode}
        controlsLabel="Parametry i Losowanie"
        chartLabel="Wykres i Diagram Venna R²"
      />

      {/* Unified 2-Column Workspace */}
      <main className="max-w-7xl w-full mx-auto p-3 sm:p-5 lg:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Controls */}
          <div className={`lg:col-span-4 ${mobileViewMode === 'controls' ? 'block' : 'hidden lg:block'}`}>
            <CorrelationControls
              config={config}
              results={results}
              customPointCount={customPoints.length}
              onChangeConfig={handleChangeConfig}
              onResampleData={handleResampleData}
              onClearCustomPoints={handleClearCustomPoints}
            />
          </div>

          {/* Right Column: Scatter Plot + R² Circles + Summary & Hidden Calculation Procedure */}
          <div className={`lg:col-span-8 flex flex-col gap-5 ${mobileViewMode === 'chart' ? 'block' : 'hidden lg:block'}`}>
            <CorrelationCanvas
              config={config}
              points={points}
              results={results}
              onAddCustomPoint={handleAddCustomPoint}
              onMoveCustomPoint={handleMoveCustomPoint}
              onRemoveCustomPoint={handleRemoveCustomPoint}
            />

            <CorrelationStatsSummary
              config={config}
              points={points}
              customPoints={customPoints}
              results={results}
              onRemoveCustomPoint={handleRemoveCustomPoint}
            />
          </div>
        </div>
      </main>

      {/* Educational Guide Modal */}
      <StatsGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  );
}
