/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HypothesisConfig, HypothesisCalculations, ObservedSample, TestType } from '../types';

// ==========================================
// Math & Statistical Helpers
// ==========================================

export function formatNum(val: number | undefined | null, decimals = 3): string {
  if (val === undefined || val === null || isNaN(val)) return '–';
  return val.toFixed(decimals);
}

// Log-gamma function (Lanczos approximation)
export function logGamma(z: number): number {
  const p = [
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  z -= 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) {
    x += p[i] / (z + i + 1);
  }
  const t = z + p.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

// Standard Normal PDF: phi(x)
export function normalPdf(x: number, mean = 0, sd = 1): number {
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

// Standard Error function: erf(x)
export function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  x = Math.abs(x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return sign * y;
}

// Standard Normal CDF: Phi(x)
export function normalCdf(x: number, mean = 0, sd = 1): number {
  const z = (x - mean) / sd;
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

// Standard Normal Quantile: invPhi(p)
export function normalInv(p: number): number {
  if (p <= 0) return -8;
  if (p >= 1) return 8;
  if (p === 0.5) return 0;

  // Rational approximation (Abramowitz and Stegun 26.2.23)
  const isLower = p < 0.5;
  const q = isLower ? p : 1 - p;
  const t = Math.sqrt(-2 * Math.log(q));

  const c0 = 2.515517;
  const c1 = 0.802853;
  const c2 = 0.010328;
  const d1 = 1.432788;
  const d2 = 0.189269;
  const d3 = 0.001308;

  const num = c0 + (c1 + c2 * t) * t;
  const den = 1 + (d1 + (d2 + d3 * t) * t) * t;
  let z = t - num / den;
  z = isLower ? -z : z;

  for (let i = 0; i < 3; i++) {
    const err = normalCdf(z) - p;
    const pdf = normalPdf(z);
    if (Math.abs(err) < 1e-10 || pdf <= 0) break;
    z -= err / pdf;
  }
  return z;
}

// Student's t PDF
export function tPdf(t: number, df: number): number {
  if (df <= 0) return 0;
  const num = Math.exp(logGamma((df + 1) / 2) - logGamma(df / 2));
  const den = Math.sqrt(Math.PI * df) * Math.pow(1 + (t * t) / df, (df + 1) / 2);
  return num / den;
}

// Incomplete Beta function (continued fraction approximation)
function betacf(a: number, b: number, x: number): number {
  const maxIt = 100;
  const eps = 3.0e-7;
  const qab = a + b;
  const qap = a + 1.0;
  const qam = a - 1.0;
  let c = 1.0;
  let d = 1.0 - (qab * x) / qap;
  if (Math.abs(d) < 1.0e-30) d = 1.0e-30;
  d = 1.0 / d;
  let h = d;

  for (let m = 1; m <= maxIt; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1.0 + aa * d;
    if (Math.abs(d) < 1.0e-30) d = 1.0e-30;
    c = 1.0 + aa / c;
    if (Math.abs(c) < 1.0e-30) c = 1.0e-30;
    d = 1.0 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1.0 + aa * d;
    if (Math.abs(d) < 1.0e-30) d = 1.0e-30;
    c = 1.0 + aa / c;
    if (Math.abs(c) < 1.0e-30) c = 1.0e-30;
    d = 1.0 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1.0) < eps) break;
  }
  return h;
}

// Regularized incomplete beta function I_x(a, b)
export function ibeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1.0 - x));

  if (x < (a + 1.0) / (a + b + 2.0)) {
    return (bt * betacf(a, b, x)) / a;
  } else {
    return 1.0 - (bt * betacf(b, a, 1.0 - x)) / b;
  }
}

// Student's t CDF
export function tCdf(t: number, df: number): number {
  if (df <= 0) return 0.5;
  if (t === 0) return 0.5;
  const x = df / (df + t * t);
  const prob = 0.5 * ibeta(x, df / 2, 0.5);
  return t > 0 ? 1.0 - prob : prob;
}

// Student's t Quantile (Hill's algorithm + Newton-Raphson)
export function tInv(p: number, df: number): number {
  if (p <= 0) return -20;
  if (p >= 1) return 20;
  if (p === 0.5) return 0;
  if (df > 300) return normalInv(p);

  // Cornish-Fisher expansion starting value
  const z = normalInv(p);
  const z2 = z * z;
  let t = z + (z * (z2 + 1)) / (4 * df) + (z * (5 * z2 * z2 + 16 * z2 + 3)) / (96 * df * df);

  // 3 steps of Newton-Raphson refinement for sub-10^-5 precision
  for (let i = 0; i < 4; i++) {
    const error = tCdf(t, df) - p;
    const pdf = tPdf(t, df);
    if (Math.abs(error) < 1e-6 || pdf <= 0) break;
    t -= error / pdf;
  }
  return t;
}

// ==========================================
// Main Hypothesis Calculations
// ==========================================

export function computeHypothesisCalculations(config: HypothesisConfig): HypothesisCalculations {
  const { testType, direction, cohensD, nPerGroup, alpha } = config;

  const df = 2 * nPerGroup - 2;
  // Non-centrality parameter for two independent groups: delta = d * sqrt(n / 2)
  const nonCentralityParam = cohensD * Math.sqrt(nPerGroup / 2);
  const se = Math.sqrt(2 / nPerGroup); // SE on effect scale

  // Critical values on the test statistic scale
  let lowerCrit: number | undefined;
  let upperCrit: number | undefined;

  const getCrit = (p: number) => {
    return testType === 'z-test' ? normalInv(p) : tInv(p, df);
  };

  if (direction === 'two-sided') {
    upperCrit = getCrit(1 - alpha / 2);
    lowerCrit = -upperCrit;
  } else if (direction === 'greater') {
    upperCrit = getCrit(1 - alpha);
    lowerCrit = undefined;
  } else {
    // 'less'
    lowerCrit = getCrit(alpha);
    upperCrit = undefined;
  }

  // Statistical Power (1 - beta) & Beta calculation
  // Exact / accurate normal/t approximation with df correction
  let power = 0;
  if (testType === 'z-test') {
    if (direction === 'two-sided' && upperCrit !== undefined && lowerCrit !== undefined) {
      // Power = P(Z > upperCrit | H1) + P(Z < lowerCrit | H1)
      power = 1 - normalCdf(upperCrit - nonCentralityParam) + normalCdf(lowerCrit - nonCentralityParam);
    } else if (direction === 'greater' && upperCrit !== undefined) {
      power = 1 - normalCdf(upperCrit - nonCentralityParam);
    } else if (direction === 'less' && lowerCrit !== undefined) {
      power = normalCdf(lowerCrit - nonCentralityParam);
    }
  } else {
    // t-test Power using Patnaik / Johnson-Welch approximation
    // Adjustment factor for variance under non-central t
    const correction = 1 - 1 / (4 * df);
    const varAdj = (crit: number) => Math.sqrt(1 + (crit * crit) / (2 * df));

    if (direction === 'two-sided' && upperCrit !== undefined && lowerCrit !== undefined) {
      const zUpper = (nonCentralityParam - upperCrit * correction) / varAdj(upperCrit);
      const zLower = (-nonCentralityParam - Math.abs(lowerCrit) * correction) / varAdj(lowerCrit);
      power = normalCdf(zUpper) + normalCdf(zLower);
    } else if (direction === 'greater' && upperCrit !== undefined) {
      const zUpper = (nonCentralityParam - upperCrit * correction) / varAdj(upperCrit);
      power = normalCdf(zUpper);
    } else if (direction === 'less' && lowerCrit !== undefined) {
      const zLower = (-nonCentralityParam + lowerCrit * correction) / varAdj(lowerCrit);
      power = normalCdf(zLower);
    }
  }

  // Clamp power between alpha and 0.9999
  power = Math.max(alpha, Math.min(0.9999, power));
  const beta = 1 - power;

  // Generate distribution curve points for rendering
  // Range from min(lowerCrit - 3, -5) to max(delta + 4, 5)
  const xMin = Math.min(-4.5, nonCentralityParam - 4.5);
  const xMax = Math.max(5.5, nonCentralityParam + 4.5);
  const steps = 180;
  const dx = (xMax - xMin) / steps;

  const h0Points: { x: number; y: number }[] = [];
  const h1Points: { x: number; y: number }[] = [];

  for (let i = 0; i <= steps; i++) {
    const x = xMin + i * dx;
    // H0 curve (centered at 0)
    const yH0 = testType === 'z-test' ? normalPdf(x) : tPdf(x, df);
    h0Points.push({ x, y: yH0 });

    // H1 curve (centered at delta)
    const xShifted = x - nonCentralityParam;
    const yH1 = testType === 'z-test' ? normalPdf(xShifted) : tPdf(xShifted, df);
    h1Points.push({ x, y: yH1 });
  }

  return {
    df,
    se,
    nonCentralityParam,
    criticalValues: { lower: lowerCrit, upper: upperCrit },
    alphaActual: alpha,
    beta,
    power,
    h0Distribution: {
      type: testType,
      df,
      points: h0Points,
    },
    h1Distribution: {
      type: testType,
      df,
      center: nonCentralityParam,
      points: h1Points,
    },
  };
}

// Generate empirical simulated sample to demonstrate p-value and observed test statistic
export function generateEmpiricalSample(config: HypothesisConfig, seed?: number): ObservedSample {
  const { nPerGroup, cohensD, testType, alpha, direction } = config;

  // Seeded pseudo-random or standard Math.random
  let random = Math.random;
  if (seed !== undefined) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    random = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // Box-Muller transform for standard normal
  const randomNormal = (mean: number, sd: number): number => {
    const u1 = Math.max(1e-10, random());
    const u2 = random();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z0 * sd;
  };

  const g1Values: number[] = [];
  const g2Values: number[] = [];

  // Group 1: mean = 0, sd = 1
  for (let i = 0; i < nPerGroup; i++) {
    g1Values.push(randomNormal(0, 1));
  }
  // Group 2: mean = cohensD, sd = 1
  for (let i = 0; i < nPerGroup; i++) {
    g2Values.push(randomNormal(cohensD, 1));
  }

  const mean1 = g1Values.reduce((a, b) => a + b, 0) / nPerGroup;
  const mean2 = g2Values.reduce((a, b) => a + b, 0) / nPerGroup;
  const var1 = g1Values.reduce((a, b) => a + Math.pow(b - mean1, 2), 0) / (nPerGroup - 1);
  const var2 = g2Values.reduce((a, b) => a + Math.pow(b - mean2, 2), 0) / (nPerGroup - 1);
  const sd1 = Math.sqrt(var1);
  const sd2 = Math.sqrt(var2);

  const diffMean = mean2 - mean1;
  const pooledVar = ((nPerGroup - 1) * var1 + (nPerGroup - 1) * var2) / (2 * nPerGroup - 2);
  const pooledSD = Math.sqrt(pooledVar);

  // SE of difference
  const seDiff = testType === 'z-test' ? Math.sqrt(2 / nPerGroup) : pooledSD * Math.sqrt(2 / nPerGroup);
  const testStatistic = diffMean / seDiff;

  const df = 2 * nPerGroup - 2;

  // Calculate p-value based on test direction and type
  let pValue = 0;
  if (testType === 'z-test') {
    if (direction === 'two-sided') {
      pValue = 2 * (1 - normalCdf(Math.abs(testStatistic)));
    } else if (direction === 'greater') {
      pValue = 1 - normalCdf(testStatistic);
    } else {
      pValue = normalCdf(testStatistic);
    }
  } else {
    if (direction === 'two-sided') {
      pValue = 2 * (1 - tCdf(Math.abs(testStatistic), df));
    } else if (direction === 'greater') {
      pValue = 1 - tCdf(testStatistic, df);
    } else {
      pValue = tCdf(testStatistic, df);
    }
  }

  pValue = Math.max(0.0001, Math.min(1.0, pValue));
  const isSignificant = pValue < alpha;

  return {
    group1Mean: mean1,
    group2Mean: mean2,
    group1SD: sd1,
    group2SD: sd2,
    diffMean,
    pooledSD,
    seDiff,
    testStatistic,
    pValue,
    isSignificant,
  };
}
