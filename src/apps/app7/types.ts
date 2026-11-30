/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RegressionMode = 'simple' | 'multiple';
export type CooksRule = '0.5' | '1.0' | '4_df';
export type AssumptionPattern = 'standard' | 'nonlinear' | 'heteroscedastic' | 'skewed_residuals';

export interface LatentPoint3D {
  id: string;
  z1: number;
  z2Perp: number;
  zEps: number;
}

export interface CustomPoint3D {
  id: string;
  x1: number;
  x2: number;
  y: number;
}

export interface DataPoint3D {
  id: string;
  x1: number;
  x2: number;
  y: number;
  isCustom: boolean;
}

export interface RegressionConfig {
  mode: RegressionMode;
  x1Label: string;
  x2Label: string;
  yLabel: string;
  sampleSizeN: number;
  slope1: number;
  slope2: number;
  predictorCorr: number;
  noiseSD: number;
  alpha: 0.05 | 0.01 | 0.001;
  showResiduals: boolean;
  showPlane: boolean;
  highlightInfluential: boolean;
  cooksRule: CooksRule;
  assumptionPattern: AssumptionPattern;
  customPointY: number;
}

export interface PredictorStats {
  key: 'x1' | 'x2';
  label: string;
  b: number;
  seB: number;
  ciLow: number;
  ciHigh: number;
  beta: number;
  zeroOrderR: number;
  sr: number;
  srSquared: number;
  tStat: number;
  pValue: number;
  tolerance: number;
  vif: number;
}

export interface ModelSummary {
  kPredictors: number;
  interceptB0: number;
  interceptSE: number;
  interceptCILow: number;
  interceptCIHigh: number;
  interceptT: number;
  interceptP: number;
  predictors: PredictorStats[];
  r: number;
  rSquared: number;
  adjRSquared: number;
  fStat: number;
  df1: number;
  df2: number;
  fPValue: number;
  residualSE: number;
  ssTotal: number;
  ssReg: number;
  ssRes: number;
  xtxMatrix: number[][];
  xtxInvMatrix: number[][];
  xtyVector: number[];
}

export interface PointDiagnostic {
  id: string;
  index: number;
  x1: number;
  x2: number;
  y: number;
  isCustom: boolean;
  yHat: number;
  residual: number;
  stdResidual: number;
  sqrtAbsStdResidual: number;
  leverage: number;
  cooksD: number;
  isInfluential: boolean;
  isScreeningFlagged: boolean;
}

export interface LoessPoint {
  x: number;
  y: number;
}

export interface QqPoint {
  id: string;
  index: number;
  isCustom: boolean;
  yHat: number;
  y: number;
  residual: number;
  sampleZ: number;
  theoreticalZ: number;
}

export interface AssumptionDiagnostics {
  resetF: number;
  resetDf1: number;
  resetDf2: number;
  resetP: number;
  linearityViolated: boolean;
  bpChi2: number;
  bpDf: number;
  bpP: number;
  spreadCorr: number;
  homoscedasticityViolated: boolean;
  shapiroW: number;
  shapiroP: number;
  residualSkewness: number;
  residualExcessKurtosis: number;
  normalityViolated: boolean;
  linearityLoess: LoessPoint[];
  scaleLocationLoess: LoessPoint[];
  qqPoints: QqPoint[];
}

export interface RegressionAnalysis {
  nTotal: number;
  nRandom: number;
  nCustom: number;
  meanX1: number;
  sdX1: number;
  meanX2: number;
  sdX2: number;
  meanY: number;
  sdY: number;
  r12: number;
  r1y: number;
  r2y: number;
  model1: ModelSummary;
  model2: ModelSummary;
  activeModel: ModelSummary;
  deltaR2: number;
  deltaF: number;
  deltaDf1: number;
  deltaDf2: number;
  deltaP: number;
  diagnostics: PointDiagnostic[];
  cooksThreshold: number;
  cooksScreeningThreshold: number;
  maxCooksD: number;
  influentialCount: number;
  screeningCount: number;
  assumptions: AssumptionDiagnostics;
}

export interface RegressionPreset {
  id: string;
  title: string;
  config: Partial<RegressionConfig>;
  customPoints?: { x1: number; x2: number; y: number }[];
}
