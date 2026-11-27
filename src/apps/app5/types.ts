/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TestType = 't-test' | 'z-test';
export type HypothesisDirection = 'two-sided' | 'greater' | 'less';

export interface HypothesisConfig {
  testType: TestType;
  direction: HypothesisDirection;
  cohensD: number; // effect size d (0.0 to 1.5)
  nPerGroup: number; // sample size per group (10 to 200)
  alpha: number; // significance level (0.001 to 0.10, default 0.05)
  showObservedSample: boolean;
}

export interface ObservedSample {
  group1Mean: number;
  group2Mean: number;
  group1SD: number;
  group2SD: number;
  diffMean: number;
  pooledSD: number;
  seDiff: number;
  testStatistic: number; // t or z observed
  pValue: number;
  isSignificant: boolean;
}

export interface HypothesisCalculations {
  df: number;
  se: number;
  nonCentralityParam: number; // delta
  criticalValues: {
    lower?: number;
    upper?: number;
  };
  alphaActual: number;
  beta: number; // Type II error probability
  power: number; // 1 - beta (Statistical Power)
  h0Distribution: {
    type: TestType;
    df: number;
    points: { x: number; y: number }[];
  };
  h1Distribution: {
    type: TestType;
    df: number;
    center: number;
    points: { x: number; y: number }[];
  };
}

export interface PresetScenario {
  id: string;
  title: string;
  description: string;
  config: Partial<HypothesisConfig>;
}
