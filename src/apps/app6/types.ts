/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LatentPoint {
  id: string;
  zx: number;
  zPerp: number;
}

export interface CustomPoint {
  id: string;
  x: number;
  y: number;
}

export interface DataPoint {
  id: string;
  x: number;
  y: number;
  isCustom: boolean;
}

export interface CorrelationConfig {
  targetR: number;
  sampleSizeN: number;
  alpha: 0.01 | 0.05 | 0.1;
  showRegressionLine: boolean;
  showResiduals: boolean;
  xLabel: string;
  yLabel: string;
}

export interface CorrelationResults {
  nTotal: number;
  nRandom: number;
  nCustom: number;
  meanX: number;
  meanY: number;
  sdX: number;
  sdY: number;
  ssX: number;
  ssY: number;
  spXY: number;
  r: number;
  rSquared: number;
  slope: number;
  intercept: number;
  tStat: number;
  df: number;
  pValue: number;
  isSignificant: boolean;
  ciLower: number;
  ciUpper: number;
}

export interface PresetScenario {
  id: string;
  title: string;
  config: Partial<CorrelationConfig>;
  customPoints?: { x: number; y: number }[];
}
