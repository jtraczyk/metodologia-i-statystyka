/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LatentPoint, CustomPoint, DataPoint, CorrelationResults } from '../types';

export function formatNum(val: number | undefined | null, decimals = 3): string {
  if (val === undefined || val === null || Number.isNaN(val) || !Number.isFinite(val)) return '–';
  return val.toFixed(decimals);
}

// Log-gamma (Lanczos) for exact Student's t p-value
function logGamma(z: number): number {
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

function ibeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1.0 - x)
  );
  if (x < (a + 1.0) / (a + b + 2.0)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1.0 - (bt * betacf(b, a, 1.0 - x)) / b;
}

export function tCdf(t: number, df: number): number {
  if (df <= 0) return 0.5;
  if (t === 0) return 0.5;
  const x = df / (df + t * t);
  const prob = 0.5 * ibeta(x, df / 2, 0.5);
  return t > 0 ? 1.0 - prob : prob;
}

/**
 * Generates n orthogonalized bivariate standard normal latent pairs (zx, zPerp)
 * so that for any target r in [-1, 1], y(r) = r * zx + sqrt(1 - r^2) * zPerp
 * smoothly moves each individual point and yields sample correlation === target r.
 */
export function generateOrthogonalLatentSample(n: number, seed?: number): LatentPoint[] {
  const safeN = Math.max(3, Math.round(n));
  let random = Math.random;
  if (seed !== undefined) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    random = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  const randNormBounded = () => {
    for (let attempt = 0; attempt < 16; attempt++) {
      const u1 = Math.max(1e-10, random());
      const u2 = random();
      const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
      if (Math.abs(z) <= 2.55) return z;
    }
    const u1 = Math.max(1e-10, random());
    const u2 = random();
    const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return Math.max(-2.55, Math.min(2.55, z));
  };

  let bestCandidate: LatentPoint[] = [];

  for (let sampleTry = 0; sampleTry < 20; sampleTry++) {
    const rawX: number[] = [];
    const rawY: number[] = [];
    for (let i = 0; i < safeN; i++) {
      rawX.push(randNormBounded());
      rawY.push(randNormBounded());
    }

    const meanX = rawX.reduce((a, b) => a + b, 0) / safeN;
    const meanY = rawY.reduce((a, b) => a + b, 0) / safeN;

    const cx = rawX.map((v) => v - meanX);
    const cy = rawY.map((v) => v - meanY);

    // Gram-Schmidt orthogonalization: remove linear component of cx from cy
    const ssX = cx.reduce((a, b) => a + b * b, 0) || 1;
    const spXY = cx.reduce((acc, v, idx) => acc + v * cy[idx], 0);
    const beta = spXY / ssX;
    const perp = cy.map((v, idx) => v - beta * cx[idx]);

    const sdX = Math.sqrt(ssX / (safeN - 1)) || 1;
    const ssPerp = perp.reduce((a, b) => a + b * b, 0) || 1;
    const sdPerp = Math.sqrt(ssPerp / (safeN - 1)) || 1;

    const candidate: LatentPoint[] = cx.map((v, idx) => ({
      id: `rnd-${idx}-${Math.round(random() * 1e6)}`,
      zx: v / sdX,
      zPerp: perp[idx] / sdPerp,
    }));

    bestCandidate = candidate;
    const maxRadius = candidate.reduce(
      (maxR, pt) => Math.max(maxR, Math.hypot(pt.zx, pt.zPerp)),
      0
    );
    if (maxRadius <= 3.45) {
      return candidate;
    }
  }

  return bestCandidate;
}

export const AXIS_MIN = 0;
export const AXIS_MAX = 100;

export const SCALE_MEAN_X = 46;
export const SCALE_SD_X = 10.8;
export const SCALE_MEAN_Y = 54;
export const SCALE_SD_Y = 12.8;

export function materializePoints(
  latentPoints: LatentPoint[],
  customPoints: CustomPoint[],
  targetR: number
): DataPoint[] {
  const clampedR = Math.max(-0.995, Math.min(0.995, targetR));
  const noiseWeight = Math.sqrt(Math.max(0, 1 - clampedR * clampedR));

  const randomMapped: DataPoint[] = latentPoints.map((p) => {
    const rawX = SCALE_MEAN_X + SCALE_SD_X * p.zx;
    const rawY = SCALE_MEAN_Y + SCALE_SD_Y * (clampedR * p.zx + noiseWeight * p.zPerp);
    return {
      id: p.id,
      x: Math.max(AXIS_MIN + 1.5, Math.min(AXIS_MAX - 1.5, rawX)),
      y: Math.max(AXIS_MIN + 1.5, Math.min(AXIS_MAX - 1.5, rawY)),
      isCustom: false,
    };
  });

  const customMapped: DataPoint[] = customPoints.map((p) => ({
    id: p.id,
    x: Math.max(AXIS_MIN, Math.min(AXIS_MAX, p.x)),
    y: Math.max(AXIS_MIN, Math.min(AXIS_MAX, p.y)),
    isCustom: true,
  }));

  return [...randomMapped, ...customMapped];
}

export function computeCorrelationResults(
  points: DataPoint[],
  alpha: number
): CorrelationResults {
  const nTotal = points.length;
  const nCustom = points.filter((p) => p.isCustom).length;
  const nRandom = nTotal - nCustom;

  if (nTotal < 2) {
    return {
      nTotal,
      nRandom,
      nCustom,
      meanX: 0,
      meanY: 0,
      sdX: 0,
      sdY: 0,
      ssX: 0,
      ssY: 0,
      spXY: 0,
      r: 0,
      rSquared: 0,
      slope: 0,
      intercept: 0,
      tStat: 0,
      df: 0,
      pValue: 1,
      isSignificant: false,
      ciLower: 0,
      ciUpper: 0,
    };
  }

  const meanX = points.reduce((acc, p) => acc + p.x, 0) / nTotal;
  const meanY = points.reduce((acc, p) => acc + p.y, 0) / nTotal;

  let ssX = 0;
  let ssY = 0;
  let spXY = 0;

  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    ssX += dx * dx;
    ssY += dy * dy;
    spXY += dx * dy;
  }

  const sdX = Math.sqrt(ssX / (nTotal - 1));
  const sdY = Math.sqrt(ssY / (nTotal - 1));

  const denom = Math.sqrt(ssX * ssY);
  const rawR = denom > 1e-12 ? spXY / denom : 0;
  const r = Math.max(-1, Math.min(1, rawR));
  const rSquared = r * r;

  const slope = ssX > 1e-12 ? spXY / ssX : 0;
  const intercept = meanY - slope * meanX;

  const df = Math.max(1, nTotal - 2);
  let tStat = 0;
  let pValue = 1;

  if (nTotal >= 3) {
    if (Math.abs(r) >= 0.999999) {
      tStat = r > 0 ? 999 : -999;
      pValue = 0.00001;
    } else {
      tStat = r * Math.sqrt(df / Math.max(1e-12, 1 - rSquared));
      pValue = 2 * (1 - tCdf(Math.abs(tStat), df));
      pValue = Math.max(0.00001, Math.min(1, pValue));
    }
  }

  // Fisher z 95% confidence interval for r
  let ciLower = r;
  let ciUpper = r;
  if (nTotal >= 4 && Math.abs(r) < 0.999999) {
    const zR = 0.5 * Math.log((1 + r) / (1 - r));
    const seZ = 1 / Math.sqrt(nTotal - 3);
    const zLow = zR - 1.96 * seZ;
    const zHigh = zR + 1.96 * seZ;
    ciLower = Math.tanh(zLow);
    ciUpper = Math.tanh(zHigh);
  }

  return {
    nTotal,
    nRandom,
    nCustom,
    meanX,
    meanY,
    sdX,
    sdY,
    ssX,
    ssY,
    spXY,
    r,
    rSquared,
    slope,
    intercept,
    tStat,
    df,
    pValue,
    isSignificant: pValue < alpha,
    ciLower,
    ciUpper,
  };
}

/**
 * Exact geometric overlap solver for two equal-radius circles (Venn R² diagram).
 * Returns normalized distance u = d / (2R) in [0, 1] such that the lens overlap area
 * divided by circle area equals targetOverlap in [0, 1].
 */
export function solveVennNormalizedDistance(targetOverlap: number): number {
  const target = Math.max(0, Math.min(1, targetOverlap));
  if (target <= 0.0001) return 1;
  if (target >= 0.9999) return 0;

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 32; i++) {
    const mid = 0.5 * (lo + hi);
    const overlap = (2 / Math.PI) * (Math.acos(mid) - mid * Math.sqrt(Math.max(0, 1 - mid * mid)));
    if (overlap > target) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}
