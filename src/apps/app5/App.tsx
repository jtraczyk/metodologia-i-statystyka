/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback } from 'react';
import { HypothesisConfig, ObservedSample } from './types';
import { DEFAULT_CONFIG, PRESET_SCENARIOS } from './data/defaults';
import { computeHypothesisCalculations, generateEmpiricalSample } from './utils/statistics';
import { ModuleContextBar, PresetItem } from '../../components/ModuleContextBar';
import { HypothesisControls } from './components/HypothesisControls';
import { HypothesisCanvas } from './components/HypothesisCanvas';
import { DecisionMatrix } from './components/DecisionMatrix';
import { HypothesisProcedure } from './components/HypothesisProcedure';
import { StatsGuideModal } from './components/StatsGuideModal';

export default function App5() {
  const [config, setConfig] = useState<HypothesisConfig>(DEFAULT_CONFIG);
  const [observedSample, setObservedSample] = useState<ObservedSample | null>(() =>
    generateEmpiricalSample(DEFAULT_CONFIG, 42)
  );
  const [mobileViewMode, setMobileViewMode] = useState<'chart' | 'controls'>('chart');
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Re-calculate theoretical distributions, alpha, beta, and power
  const calculations = useMemo(() => {
    return computeHypothesisCalculations(config);
  }, [config]);

  // Handle configuration updates
  const handleUpdateConfig = useCallback((updates: Partial<HypothesisConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...updates };
      // Regenerate sample if effect size or N or test type changed
      if (
        updates.cohensD !== undefined ||
        updates.nPerGroup !== undefined ||
        updates.testType !== undefined ||
        updates.alpha !== undefined ||
        updates.direction !== undefined
      ) {
        setObservedSample(generateEmpiricalSample(next));
      }
      return next;
    });
  }, []);

  // Handle manual re-sampling
  const handleResample = useCallback(() => {
    setObservedSample(generateEmpiricalSample(config));
  }, [config]);

  // Handle preset selection
  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = PRESET_SCENARIOS.find((p) => p.id === presetId);
    if (!preset) return;
    const newConfig: HypothesisConfig = {
      ...DEFAULT_CONFIG,
      ...preset.config,
    };
    setConfig(newConfig);
    setObservedSample(generateEmpiricalSample(newConfig));
  }, []);

  // Handle reset to default
  const handleReset = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    setObservedSample(generateEmpiricalSample(DEFAULT_CONFIG, 42));
  }, []);

  const presets: PresetItem[] = useMemo(
    () => PRESET_SCENARIOS.map((p) => ({ id: p.id, label: p.title })),
    []
  );

  return (
    <div className="flex flex-col text-[#344b57] antialiased font-sans">
      {/* Module Context Toolbar */}
      <ModuleContextBar
        title="Porównanie dwóch średnich (test t / z)"
        badge="Aplikacja 5"
        presets={presets}
        onSelectPreset={handleSelectPreset}
        onReset={handleReset}
        onOpenGuide={() => setIsGuideOpen(true)}
        guideLabel="Przewodnik"
        mobileViewMode={mobileViewMode}
        onToggleMobileView={setMobileViewMode}
        controlsLabel="Parametry i Test"
        chartLabel="Rozkłady i Macierz"
      />

      {/* Main Workspace Layout (Unified 2-Column: Left Controls, Right Visualization) */}
      <main className="max-w-7xl w-full mx-auto p-3 sm:p-5 lg:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEWA STRONA: Panel sterowania i parametrów (4 kolumny na lg) */}
          <div className={`lg:col-span-4 ${mobileViewMode === 'controls' ? 'block' : 'hidden lg:block'}`}>
            <HypothesisControls
              config={config}
              onChangeConfig={handleUpdateConfig}
              onResample={handleResample}
              observedSample={observedSample}
            />
          </div>

          {/* PRAWA STRONA: Wizualizacja rozkładów H0/H1 i Macierz decyzji (8 kolumn na lg) */}
          <div className={`lg:col-span-8 flex flex-col gap-5 ${mobileViewMode === 'chart' ? 'block' : 'hidden lg:block'}`}>
            <HypothesisCanvas
              config={config}
              calculations={calculations}
              observedSample={observedSample}
            />

            <DecisionMatrix
              config={config}
              calculations={calculations}
              observedSample={observedSample}
            />

            <HypothesisProcedure
              config={config}
              calculations={calculations}
              observedSample={observedSample}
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
