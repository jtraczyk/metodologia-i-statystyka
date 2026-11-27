/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CorrelationConfig, PresetScenario } from '../types';

export const DEFAULT_CONFIG: CorrelationConfig = {
  targetR: 0.60,
  sampleSizeN: 35,
  alpha: 0.05,
  showRegressionLine: true,
  showResiduals: false,
  xLabel: 'Zmienna X',
  yLabel: 'Zmienna Y',
};

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'strong-positive',
    title: '1. Silna korelacja dodatnia (r = 0,70, n = 40)',
    config: {
      targetR: 0.70,
      sampleSizeN: 40,
      alpha: 0.05,
      showRegressionLine: true,
      showResiduals: false,
    },
    customPoints: [],
  },
  {
    id: 'weak-large-n',
    title: '2. Słaby związek istotny statystycznie (r = 0,22, n = 150)',
    config: {
      targetR: 0.22,
      sampleSizeN: 150,
      alpha: 0.05,
      showRegressionLine: true,
      showResiduals: false,
    },
    customPoints: [],
  },
  {
    id: 'strong-negative',
    title: '3. Silna korelacja ujemna (r = -0,75, n = 35)',
    config: {
      targetR: -0.75,
      sampleSizeN: 35,
      alpha: 0.05,
      showRegressionLine: true,
      showResiduals: false,
    },
    customPoints: [],
  },
  {
    id: 'zero-correlation',
    title: '4. Brak zależności liniowej (r = 0,00, n = 35)',
    config: {
      targetR: 0.00,
      sampleSizeN: 35,
      alpha: 0.05,
      showRegressionLine: true,
      showResiduals: false,
    },
    customPoints: [],
  },
  {
    id: 'outlier-effect',
    title: '5. Iluzja korelacji przez wartość odstającą (r = 0,00 + outlier)',
    config: {
      targetR: 0.00,
      sampleSizeN: 25,
      alpha: 0.05,
      showRegressionLine: true,
      showResiduals: true,
    },
    customPoints: [{ x: 92, y: 92 }],
  },
];
