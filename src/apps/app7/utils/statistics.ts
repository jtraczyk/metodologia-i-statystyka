/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AssumptionDiagnostics,
  CooksRule,
  CustomPoint3D,
  DataPoint3D,
  LatentPoint3D,
  LoessPoint,
  ModelSummary,
  PointDiagnostic,
  PredictorStats,
  QqPoint,
  RegressionAnalysis,
  RegressionConfig,
} from '../types';

export const AXIS_MIN = 0;
export const AXIS_MAX = 100;

export const SCALE_MEAN_X1 = 46;
export const SCALE_SD_X1 = 11.5;
export const SCALE_MEAN_X2 = 54;
export const SCALE_SD_X2 = 12.5;
export const SCALE_MEAN_Y = 51;
export const SCALE_SD_Y = 14.0;

export function formatNum(val: number | undefined | null, decimals = 3): string {
  if (val === undefined || val === null || Number.isNaN(val) || !Number.isFinite(val)) return '–';
  return val.toFixed(decimals);
}

/**
 * Formats p-value according to APA 7th edition (no leading zero, e.g. ".012" or "< .001")
 */
export function formatApaP(p: number): string {
  if (Number.isNaN(p) || !Number.isFinite(p)) return '–';
  if (p < 0.001) return '< .001';
  const clamped = Math.min(0.999, Math.max(0.001, p));
  return clamped.toFixed(3).replace(/^0/, '');
}

// Lanczos log-gamma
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

function normalInv(p: number): number {
  if (p <= 0) return -8;
  if (p >= 1) return 8;
  if (p === 0.5) return 0;
  const isLower = p < 0.5;
  const q = isLower ? p : 1 - p;
  const t = Math.sqrt(-2 * Math.log(q));
  const c0 = 2.515517;
  const c1 = 0.802853;
  const c2 = 0.010328;
  const d1 = 1.432788;
  const d2 = 0.189269;
  const d3 = 0.001308;
  let z = t - (c0 + (c1 + c2 * t) * t) / (1 + (d1 + (d2 + d3 * t) * t) * t);
  z = isLower ? -z : z;
  for (let i = 0; i < 3; i++) {
    const err = normalCdf(z) - p;
    const pdf = Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
    if (Math.abs(err) < 1e-10 || pdf <= 0) break;
    z -= err / pdf;
  }
  return z;
}

function tPdf(t: number, df: number): number {
  if (df <= 0) return 0;
  const num = Math.exp(logGamma((df + 1) / 2) - logGamma(df / 2));
  const den = Math.sqrt(Math.PI * df) * Math.pow(1 + (t * t) / df, (df + 1) / 2);
  return num / den;
}

export function tInv(p: number, df: number): number {
  if (df > 300) return normalInv(p);
  const z = normalInv(p);
  const z2 = z * z;
  let t = z + (z * (z2 + 1)) / (4 * df) + (z * (5 * z2 * z2 + 16 * z2 + 3)) / (96 * df * df);
  for (let i = 0; i < 4; i++) {
    const err = tCdf(t, df) - p;
    const pdf = tPdf(t, df);
    if (Math.abs(err) < 1e-6 || pdf <= 0) break;
    t -= err / pdf;
  }
  return t;
}

export function fPValue(fStat: number, df1: number, df2: number): number {
  if (fStat <= 0 || df1 <= 0 || df2 <= 0) return 1;
  const x = df2 / (df2 + df1 * fStat);
  return Math.max(0.00001, Math.min(1, ibeta(x, df2 / 2, df1 / 2)));
}

function erfApprox(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t);
  return sign * (1 - poly * Math.exp(-ax * ax));
}

function normalCdf(z: number): number {
  return 0.5 * (1 + erfApprox(z / Math.SQRT2));
}

export function chi2PValue(chi2: number, df: number): number {
  if (chi2 <= 0 || df <= 0 || !Number.isFinite(chi2)) return 1;
  if (df === 1) {
    return Math.max(0.00001, Math.min(1, 2 * (1 - normalCdf(Math.sqrt(chi2)))));
  }
  if (df === 2) {
    return Math.max(0.00001, Math.min(1, Math.exp(-chi2 / 2)));
  }
  return fPValue(chi2 / df, df, 1e6);
}

/**
 * Generates N orthogonalized 3-component latent vectors (z1, z2Perp, zEps)
 * using Gram-Schmidt so parameter sliders smoothly adjust slopes, collinearity,
 * and residual noise while keeping individual observations stable.
 */
export function generateOrthogonalLatentSample3D(n: number, seed?: number): LatentPoint3D[] {
  const safeN = Math.max(6, Math.round(n));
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
      if (Math.abs(z) <= 2.45) return z;
    }
    return (random() - 0.5) * 4.0;
  };

  let best: LatentPoint3D[] = [];

  for (let tryIdx = 0; tryIdx < 20; tryIdx++) {
    const r1: number[] = [];
    const r2: number[] = [];
    const r3: number[] = [];
    for (let i = 0; i < safeN; i++) {
      r1.push(randNormBounded());
      r2.push(randNormBounded());
      r3.push(randNormBounded());
    }

    const m1 = r1.reduce((a, b) => a + b, 0) / safeN;
    const m2 = r2.reduce((a, b) => a + b, 0) / safeN;
    const m3 = r3.reduce((a, b) => a + b, 0) / safeN;

    const c1 = r1.map((v) => v - m1);
    const c2 = r2.map((v) => v - m2);
    const c3 = r3.map((v) => v - m3);

    const ss1 = c1.reduce((a, b) => a + b * b, 0) || 1;
    const sd1 = Math.sqrt(ss1 / (safeN - 1)) || 1;
    const u1 = c1.map((v) => v / sd1);

    // Orthogonalize u2 against u1
    const dot12 = u1.reduce((acc, v, i) => acc + v * c2[i], 0);
    const norm1Sq = u1.reduce((acc, v) => acc + v * v, 0) || 1;
    const p2 = c2.map((v, i) => v - (dot12 / norm1Sq) * u1[i]);
    const sd2 = Math.sqrt((p2.reduce((a, b) => a + b * b, 0) || 1) / (safeN - 1)) || 1;
    const u2 = p2.map((v) => v / sd2);

    // Orthogonalize u3 against u1 and u2
    const dot13 = u1.reduce((acc, v, i) => acc + v * c3[i], 0);
    const dot23 = u2.reduce((acc, v, i) => acc + v * c3[i], 0);
    const norm2Sq = u2.reduce((acc, v) => acc + v * v, 0) || 1;
    const p3 = c3.map((v, i) => v - (dot13 / norm1Sq) * u1[i] - (dot23 / norm2Sq) * u2[i]);
    const sd3 = Math.sqrt((p3.reduce((a, b) => a + b * b, 0) || 1) / (safeN - 1)) || 1;
    const u3 = p3.map((v) => v / sd3);

    const candidate: LatentPoint3D[] = u1.map((v, idx) => ({
      id: `rnd-${idx}-${Math.round(random() * 1e6)}`,
      z1: v,
      z2Perp: u2[idx],
      zEps: u3[idx],
    }));

    best = candidate;
    const maxMag = candidate.reduce(
      (acc, p) => Math.max(acc, Math.hypot(p.z1, p.z2Perp), Math.abs(p.zEps)),
      0
    );
    if (maxMag <= 3.15) {
      return candidate;
    }
  }

  return best;
}

export function materializePoints3D(
  latentPoints: LatentPoint3D[],
  customPoints: CustomPoint3D[],
  config: RegressionConfig
): DataPoint3D[] {
  const r12 = Math.max(-0.95, Math.min(0.95, config.predictorCorr));
  const perpWeight = Math.sqrt(Math.max(0, 1 - r12 * r12));
  const b2Effective = config.mode === 'multiple' ? config.slope2 : 0;

  const randomMapped: DataPoint3D[] = latentPoints.map((p) => {
    const zX1 = p.z1;
    const zX2 = r12 * p.z1 + perpWeight * p.z2Perp;

    const rawX1 = SCALE_MEAN_X1 + SCALE_SD_X1 * zX1;
    const rawX2 = SCALE_MEAN_X2 + SCALE_SD_X2 * zX2;

    const nonlinTerm = config.assumptionPattern === 'nonlinear' ? 8.0 * (zX1 * zX1 - 1) : 0;
    const heteroScale =
      config.assumptionPattern === 'heteroscedastic' ? Math.max(0.2, 1 + 0.65 * zX1) : 1;

    // Right-skewed residual noise (standardized log-normal sigma_ln = 0.65 -> mean 0, SD 1, skew +2.26)
    let epsTerm = p.zEps;
    if (config.assumptionPattern === 'skewed_residuals') {
      const s = 0.65;
      const mL = Math.exp((s * s) / 2);
      const sdL = Math.sqrt((Math.exp(s * s) - 1) * Math.exp(s * s));
      epsTerm = (Math.exp(s * p.zEps) - mL) / sdL;
    }

    const rawY =
      SCALE_MEAN_Y +
      SCALE_SD_Y * (config.slope1 * zX1 + b2Effective * zX2) +
      nonlinTerm +
      config.noiseSD * heteroScale * epsTerm;

    return {
      id: p.id,
      x1: Math.max(AXIS_MIN + 1.5, Math.min(AXIS_MAX - 1.5, rawX1)),
      x2: Math.max(AXIS_MIN + 1.5, Math.min(AXIS_MAX - 1.5, rawX2)),
      y: Math.max(AXIS_MIN + 1.5, Math.min(AXIS_MAX - 1.5, rawY)),
      isCustom: false,
    };
  });

  const customMapped: DataPoint3D[] = customPoints.map((p) => ({
    id: p.id,
    x1: Math.max(AXIS_MIN, Math.min(AXIS_MAX, p.x1)),
    x2: Math.max(AXIS_MIN, Math.min(AXIS_MAX, p.x2)),
    y: Math.max(AXIS_MIN, Math.min(AXIS_MAX, p.y)),
    isCustom: true,
  }));

  return [...randomMapped, ...customMapped];
}

function invertMatrix(matrix: number[][]): number[][] {
  const n = matrix.length;
  const aug = matrix.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivotRow][col])) {
        pivotRow = r;
      }
    }
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }

    const pivot = Math.abs(aug[col][col]) < 1e-10 ? 1e-10 : aug[col][col];
    for (let c = 0; c < 2 * n; c++) {
      aug[col][c] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      for (let c = 0; c < 2 * n; c++) {
        aug[r][c] -= factor * aug[col][c];
      }
    }
  }

  return aug.map((row) => row.slice(n));
}

function resolveCooksThreshold(rule: CooksRule, n: number, pCols: number): number {
  if (rule === '1.0') return 1.0;
  if (rule === '4_df') return 4 / Math.max(1, n - pCols);
  return 0.5;
}

function solveOLS(
  points: DataPoint3D[],
  predictorKeys: ('x1' | 'x2')[],
  labels: { x1: string; x2: string },
  zeroOrderRs: { x1: number; x2: number },
  sds: { x1: number; x2: number; y: number },
  r12: number,
  cooksRule: CooksRule
): { summary: ModelSummary; diagnostics: PointDiagnostic[] } {
  const n = points.length;
  const k = predictorKeys.length;
  const pCols = k + 1;

  const X: number[][] = points.map((pt) => [
    1,
    ...predictorKeys.map((key) => (key === 'x1' ? pt.x1 : pt.x2)),
  ]);
  const Y: number[] = points.map((pt) => pt.y);

  // X^T X and X^T Y
  const xtx: number[][] = Array.from({ length: pCols }, () => Array(pCols).fill(0));
  const xty: number[] = Array(pCols).fill(0);

  for (let i = 0; i < n; i++) {
    for (let r = 0; r < pCols; r++) {
      xty[r] += X[i][r] * Y[i];
      for (let c = 0; c < pCols; c++) {
        xtx[r][c] += X[i][r] * X[i][c];
      }
    }
  }

  const xtxInv = invertMatrix(xtx);
  const coef: number[] = Array(pCols).fill(0);
  for (let r = 0; r < pCols; r++) {
    let sum = 0;
    for (let c = 0; c < pCols; c++) {
      sum += xtxInv[r][c] * xty[c];
    }
    coef[r] = sum;
  }

  const meanY = Y.reduce((a, b) => a + b, 0) / Math.max(1, n);
  let ssTotal = 0;
  let ssRes = 0;
  const yHats: number[] = [];
  const residuals: number[] = [];

  for (let i = 0; i < n; i++) {
    let yHat = 0;
    for (let c = 0; c < pCols; c++) {
      yHat += X[i][c] * coef[c];
    }
    const res = Y[i] - yHat;
    yHats.push(yHat);
    residuals.push(res);
    ssTotal += Math.pow(Y[i] - meanY, 2);
    ssRes += res * res;
  }

  const ssReg = Math.max(0, ssTotal - ssRes);
  const df1 = k;
  const df2 = Math.max(1, n - k - 1);
  const msRes = ssRes / df2;
  const residualSE = Math.sqrt(msRes);

  const rSquared = ssTotal > 1e-12 ? Math.max(0, Math.min(1, ssReg / ssTotal)) : 0;
  const r = Math.sqrt(rSquared);
  const adjRSquared =
    n > k + 1 ? 1 - ((1 - rSquared) * (n - 1)) / df2 : rSquared;

  const msReg = ssReg / Math.max(1, df1);
  const fStat = msRes > 1e-12 ? msReg / msRes : 0;
  const fPValue = fPValueSafe(fStat, df1, df2);

  const tCrit = tInv(0.975, df2);

  const interceptSE = Math.sqrt(Math.max(0, msRes * xtxInv[0][0]));
  const interceptT = interceptSE > 1e-12 ? coef[0] / interceptSE : 0;
  const interceptP = 2 * (1 - tCdf(Math.abs(interceptT), df2));

  const predictors: PredictorStats[] = predictorKeys.map((key, idx) => {
    const colIdx = idx + 1;
    const b = coef[colIdx];
    const seB = Math.sqrt(Math.max(0, msRes * xtxInv[colIdx][colIdx]));
    const ciLow = b - tCrit * seB;
    const ciHigh = b + tCrit * seB;
    const tStat = seB > 1e-12 ? b / seB : 0;
    const pValue = Math.max(0.00001, Math.min(1, 2 * (1 - tCdf(Math.abs(tStat), df2))));

    const sdX = key === 'x1' ? sds.x1 : sds.x2;
    const beta = sds.y > 1e-12 ? b * (sdX / sds.y) : 0;

    // Exact semi-partial correlation squared: sr^2 = t^2 * (1 - R^2) / df_res
    const srSquared = Math.max(0, Math.min(1, (tStat * tStat * (1 - rSquared)) / df2));
    const sr = Math.sign(tStat) * Math.sqrt(srSquared);

    const tolerance = k === 1 ? 1 : Math.max(0.01, 1 - r12 * r12);
    const vif = 1 / tolerance;

    return {
      key,
      label: key === 'x1' ? labels.x1 : labels.x2,
      b,
      seB,
      ciLow,
      ciHigh,
      beta,
      zeroOrderR: key === 'x1' ? zeroOrderRs.x1 : zeroOrderRs.x2,
      sr,
      srSquared,
      tStat,
      pValue,
      tolerance,
      vif,
    };
  });

  // Leverage h_i = x_i^T (X^T X)^-1 x_i & Cook's Distance
  const cooksScreeningThreshold = 4 / Math.max(1, n - pCols);
  const cooksThreshold = resolveCooksThreshold(cooksRule, n, pCols);
  const diagnostics: PointDiagnostic[] = points.map((pt, i) => {
    let h = 0;
    for (let rIdx = 0; rIdx < pCols; rIdx++) {
      let rowDot = 0;
      for (let cIdx = 0; cIdx < pCols; cIdx++) {
        rowDot += xtxInv[rIdx][cIdx] * X[i][cIdx];
      }
      h += X[i][rIdx] * rowDot;
    }
    const clampedH = Math.max(0, Math.min(0.995, h));
    const res = residuals[i];
    const denom = Math.max(1e-12, residualSE * Math.sqrt(Math.max(1e-6, 1 - clampedH)));
    const stdResidual = res / denom;
    const sqrtAbsStdResidual = Math.sqrt(Math.abs(stdResidual));
    const cooksD =
      msRes > 1e-12
        ? (res * res / (pCols * msRes)) * (clampedH / Math.pow(Math.max(1e-4, 1 - clampedH), 2))
        : 0;

    return {
      id: pt.id,
      index: i + 1,
      x1: pt.x1,
      x2: pt.x2,
      y: pt.y,
      isCustom: pt.isCustom,
      yHat: yHats[i],
      residual: res,
      stdResidual,
      sqrtAbsStdResidual,
      leverage: clampedH,
      cooksD,
      isInfluential: cooksD > cooksThreshold,
      isScreeningFlagged: cooksD > cooksScreeningThreshold,
    };
  });

  return {
    summary: {
      kPredictors: k,
      interceptB0: coef[0],
      interceptSE,
      interceptCILow: coef[0] - tCrit * interceptSE,
      interceptCIHigh: coef[0] + tCrit * interceptSE,
      interceptT,
      interceptP: Math.max(0.00001, Math.min(1, interceptP)),
      predictors,
      r,
      rSquared,
      adjRSquared,
      fStat,
      df1,
      df2,
      fPValue,
      residualSE,
      ssTotal,
      ssReg,
      ssRes,
      xtxMatrix: xtx,
      xtxInvMatrix: xtxInv,
      xtyVector: xty,
    },
    diagnostics,
  };
}

function fPValueSafe(f: number, df1: number, df2: number): number {
  return fPValue(f, df1, df2);
}

function pearsonCorr(a: number[], b: number[]): number {
  const n = a.length;
  if (n < 2) return 0;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    const xa = a[i] - ma;
    const xb = b[i] - mb;
    num += xa * xb;
    da += xa * xa;
    db += xb * xb;
  }
  const den = Math.sqrt(da * db);
  return den > 1e-12 ? Math.max(-0.999, Math.min(0.999, num / den)) : 0;
}

function fitAuxOLS(X: number[][], y: number[]): { ssRes: number; rSquared: number } {
  const n = X.length;
  const pCols = X[0]?.length ?? 1;
  const xtx: number[][] = Array.from({ length: pCols }, () => Array(pCols).fill(0));
  const xty: number[] = Array(pCols).fill(0);

  for (let i = 0; i < n; i++) {
    for (let r = 0; r < pCols; r++) {
      xty[r] += X[i][r] * y[i];
      for (let c = 0; c < pCols; c++) {
        xtx[r][c] += X[i][r] * X[i][c];
      }
    }
  }

  const xtxInv = invertMatrix(xtx);
  const coef: number[] = Array(pCols).fill(0);
  for (let r = 0; r < pCols; r++) {
    let s = 0;
    for (let c = 0; c < pCols; c++) {
      s += xtxInv[r][c] * xty[c];
    }
    coef[r] = s;
  }

  const meanY = y.reduce((a, b) => a + b, 0) / Math.max(1, n);
  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    let yHat = 0;
    for (let c = 0; c < pCols; c++) {
      yHat += X[i][c] * coef[c];
    }
    const res = y[i] - yHat;
    ssRes += res * res;
    ssTot += Math.pow(y[i] - meanY, 2);
  }
  const rSquared = ssTot > 1e-12 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 0;
  return { ssRes, rSquared };
}

function computeLoessCurve(
  xs: number[],
  ys: number[],
  steps = 22,
  span = 0.72
): LoessPoint[] {
  const n = xs.length;
  if (n < 4) return [];
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  if (maxX - minX < 1e-6) return [];

  const k = Math.max(4, Math.min(n, Math.ceil(span * n)));
  const result: LoessPoint[] = [];

  for (let s = 0; s < steps; s++) {
    const x0 = minX + (s / (steps - 1)) * (maxX - minX);
    const dists = xs
      .map((xv, idx) => ({ idx, dist: Math.abs(xv - x0) }))
      .sort((a, b) => a.dist - b.dist);
    const maxDist = Math.max(1e-6, dists[k - 1].dist);

    let sumW = 0;
    let sumWX = 0;
    let sumWY = 0;
    let sumWXX = 0;
    let sumWXY = 0;

    for (let j = 0; j < n; j++) {
      const u = Math.abs(xs[j] - x0) / maxDist;
      if (u >= 1) continue;
      const w = Math.pow(1 - Math.pow(u, 3), 3);
      const dx = xs[j] - x0;
      sumW += w;
      sumWX += w * dx;
      sumWY += w * ys[j];
      sumWXX += w * dx * dx;
      sumWXY += w * dx * ys[j];
    }

    if (sumW < 1e-9) continue;
    const meanX = sumWX / sumW;
    const meanY = sumWY / sumW;
    const varX = sumWXX - (sumWX * sumWX) / sumW;
    const covXY = sumWXY - (sumWX * sumWY) / sumW;
    const slope = varX > 1e-9 ? covXY / varX : 0;
    const y0 = meanY - slope * meanX;
    result.push({ x: x0, y: y0 });
  }

  return result;
}

/**
 * Royston (1992/1995) AS R94 Shapiro-Wilk normality test (3 <= n <= 5000).
 */
export function computeShapiroWilk(values: number[]): { w: number; p: number } {
  const n = values.length;
  if (n < 3) return { w: 1, p: 1 };

  const sorted = values.slice().sort((a, b) => a - b);
  const range = sorted[n - 1] - sorted[0];
  if (range < 1e-12) return { w: 1, p: 1 };

  const mean = sorted.reduce((s, v) => s + v, 0) / n;
  const ss = sorted.reduce((s, v) => s + (v - mean) * (v - mean), 0);
  if (ss < 1e-12) return { w: 1, p: 1 };

  if (n === 3) {
    const a1 = Math.SQRT1_2;
    const b = a1 * (sorted[2] - sorted[0]);
    const w = Math.min(1, Math.max(0, (b * b) / ss));
    const p = Math.max(0.00001, Math.min(1, (6 / Math.PI) * (Math.asin(Math.sqrt(w)) - Math.asin(Math.sqrt(0.75)))));
    return { w, p };
  }

  const m: number[] = new Array(n);
  let mSumSq = 0;
  for (let i = 0; i < n; i++) {
    const val = normalInv((i + 1 - 0.375) / (n + 0.25));
    m[i] = val;
    mSumSq += val * val;
  }

  const sqrtM = Math.sqrt(mSumSq);
  const u = 1 / Math.sqrt(n);
  const a: number[] = new Array(n).fill(0);

  const evalPoly = (coeffs: number[], x: number) =>
    coeffs.reduce((acc, c) => acc * x + c, 0);

  const cN = m[n - 1] / sqrtM;
  const aN = evalPoly([-2.706056, 4.434685, -2.071190, -0.147981, 0.221157, cN], u);
  a[n - 1] = aN;
  a[0] = -aN;

  let phi = 1;
  let startIdx = 1;
  let endIdx = n - 2;

  if (n >= 6) {
    const cNm1 = m[n - 2] / sqrtM;
    const aNm1 = evalPoly([-3.582633, 5.682633, -1.752461, -0.293762, 0.042981, cNm1], u);
    a[n - 2] = aNm1;
    a[1] = -aNm1;
    phi = (mSumSq - 2 * m[n - 1] * m[n - 1] - 2 * m[n - 2] * m[n - 2]) /
      Math.max(1e-12, 1 - 2 * aN * aN - 2 * aNm1 * aNm1);
    startIdx = 2;
    endIdx = n - 3;
  } else {
    phi = (mSumSq - 2 * m[n - 1] * m[n - 1]) / Math.max(1e-12, 1 - 2 * aN * aN);
  }

  const sqrtPhi = Math.sqrt(Math.max(1e-12, phi));
  for (let i = startIdx; i <= endIdx; i++) {
    a[i] = m[i] / sqrtPhi;
  }

  let b = 0;
  for (let i = 0; i < n; i++) {
    b += a[i] * sorted[i];
  }

  const w = Math.min(1, Math.max(0, (b * b) / ss));
  const oneMinusW = Math.max(1e-12, 1 - w);

  let z = 0;
  if (n <= 11) {
    const gamma = 0.459 * n - 2.273;
    const lnDiff = Math.log(oneMinusW);
    if (gamma - lnDiff <= 1e-12) {
      return { w, p: 0.00001 };
    }
    const y = -Math.log(gamma - lnDiff);
    const mu = -0.0006714 * n * n * n + 0.025054 * n * n - 0.39978 * n + 0.544;
    const sigma = Math.exp(-0.0020322 * n * n * n + 0.062767 * n * n - 0.77857 * n + 1.3822);
    z = (y - mu) / sigma;
  } else {
    const lnN = Math.log(n);
    const y = Math.log(oneMinusW);
    const mu = -1.5861 - 0.31082 * lnN - 0.083751 * lnN * lnN + 0.0038915 * lnN * lnN * lnN;
    const sigma = Math.exp(-0.4803 - 0.082676 * lnN + 0.0030302 * lnN * lnN);
    z = (y - mu) / sigma;
  }

  const p = Math.max(0.00001, Math.min(1, 1 - normalCdf(z)));
  return { w, p };
}

function computeAssumptions(
  points: DataPoint3D[],
  diagnostics: PointDiagnostic[],
  activeModel: ModelSummary,
  means: { x1: number; x2: number },
  sds: { x1: number; x2: number },
  alpha: number
): AssumptionDiagnostics {
  const n = points.length;
  const k = activeModel.kPredictors;

  const yHats = diagnostics.map((d) => d.yHat);
  const residuals = diagnostics.map((d) => d.residual);
  const absResiduals = residuals.map((r) => Math.abs(r));
  const sqrtAbsStdResiduals = diagnostics.map((d) => d.sqrtAbsStdResidual);
  const yArr = points.map((p) => p.y);

  const cX1 = points.map((p) => (p.x1 - means.x1) / Math.max(1e-6, sds.x1));
  const cX2 = points.map((p) => (p.x2 - means.x2) / Math.max(1e-6, sds.x2));

  // 1. Ramsey RESET test (powers yHat^2 and yHat^3 on standardized yHat)
  const meanYHat = yHats.reduce((a, b) => a + b, 0) / Math.max(1, n);
  const sdYHat = Math.sqrt(
    yHats.reduce((a, v) => a + Math.pow(v - meanYHat, 2), 0) / Math.max(1, n - 1)
  );
  const resetDf1 = 2;
  const resetDf2 = Math.max(1, n - k - 3);
  let resetF = 0;
  let resetP = 1;

  if (n > k + 3 && sdYHat > 1e-6) {
    const zHat = yHats.map((v) => (v - meanYHat) / sdYHat);
    const XReset = points.map((_, i) =>
      k === 1
        ? [1, cX1[i], zHat[i] * zHat[i], zHat[i] * zHat[i] * zHat[i]]
        : [1, cX1[i], cX2[i], zHat[i] * zHat[i], zHat[i] * zHat[i] * zHat[i]]
    );
    const augFit = fitAuxOLS(XReset, yArr);
    const ssDiff = Math.max(0, activeModel.ssRes - augFit.ssRes);
    const msResAug = augFit.ssRes / resetDf2;
    resetF = msResAug > 1e-12 ? ssDiff / resetDf1 / msResAug : 0;
    resetP = fPValue(resetF, resetDf1, resetDf2);
  }

  // 2. Koenker Studentized Breusch-Pagan test: e^2 ~ 1 + X1 (+ X2)
  const eSq = residuals.map((r) => r * r);
  const XBp = points.map((_, i) => (k === 1 ? [1, cX1[i]] : [1, cX1[i], cX2[i]]));
  const bpFit = fitAuxOLS(XBp, eSq);
  const bpChi2 = Math.max(0, n * bpFit.rSquared);
  const bpDf = k;
  const bpP = chi2PValue(bpChi2, bpDf);
  const spreadCorr = pearsonCorr(yHats, absResiduals);

  // 3. Normality of residuals: Shapiro-Wilk, skewness, excess kurtosis, and Q-Q points
  const { w: shapiroW, p: shapiroP } = computeShapiroWilk(residuals);
  const meanRes = residuals.reduce((a, b) => a + b, 0) / Math.max(1, n);
  const varRes = n > 1
    ? residuals.reduce((a, r) => a + Math.pow(r - meanRes, 2), 0) / (n - 1)
    : 1;
  const sdRes = Math.sqrt(Math.max(1e-12, varRes));

  let residualSkewness = 0;
  let residualExcessKurtosis = 0;
  if (n > 2 && sdRes > 1e-9) {
    const sum3 = residuals.reduce((a, r) => a + Math.pow((r - meanRes) / sdRes, 3), 0);
    residualSkewness = (n / ((n - 1) * (n - 2))) * sum3;
  }
  if (n > 3 && sdRes > 1e-9) {
    const sum4 = residuals.reduce((a, r) => a + Math.pow((r - meanRes) / sdRes, 4), 0);
    const term1 = ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * sum4;
    const term2 = (3 * Math.pow(n - 1, 2)) / ((n - 2) * (n - 3));
    residualExcessKurtosis = term1 - term2;
  }

  const qqPoints: QqPoint[] = diagnostics
    .slice()
    .sort((a, b) => a.residual - b.residual)
    .map((d, rankIdx) => ({
      id: d.id,
      index: d.index,
      isCustom: d.isCustom,
      yHat: d.yHat,
      y: d.y,
      residual: d.residual,
      sampleZ: (d.residual - meanRes) / sdRes,
      theoreticalZ: normalInv((rankIdx + 1 - 0.375) / (n + 0.25)),
    }));

  // 4. LOESS curves for Residuals vs Fitted and Scale-Location
  const linearityLoess = computeLoessCurve(yHats, residuals, 22, 0.72);
  const scaleLocationLoess = computeLoessCurve(yHats, sqrtAbsStdResiduals, 22, 0.72);

  return {
    resetF,
    resetDf1,
    resetDf2,
    resetP,
    linearityViolated: resetP < alpha,
    bpChi2,
    bpDf,
    bpP,
    spreadCorr,
    homoscedasticityViolated: bpP < alpha,
    shapiroW,
    shapiroP,
    residualSkewness,
    residualExcessKurtosis,
    normalityViolated: shapiroP < alpha,
    linearityLoess,
    scaleLocationLoess,
    qqPoints,
  };
}

export function computeRegressionAnalysis(
  points: DataPoint3D[],
  config: RegressionConfig
): RegressionAnalysis {
  const nTotal = points.length;
  const nCustom = points.filter((p) => p.isCustom).length;
  const nRandom = nTotal - nCustom;

  const x1Arr = points.map((p) => p.x1);
  const x2Arr = points.map((p) => p.x2);
  const yArr = points.map((p) => p.y);

  const meanX1 = x1Arr.reduce((a, b) => a + b, 0) / Math.max(1, nTotal);
  const meanX2 = x2Arr.reduce((a, b) => a + b, 0) / Math.max(1, nTotal);
  const meanY = yArr.reduce((a, b) => a + b, 0) / Math.max(1, nTotal);

  const sdX1 =
    nTotal > 1
      ? Math.sqrt(x1Arr.reduce((a, v) => a + Math.pow(v - meanX1, 2), 0) / (nTotal - 1))
      : 1;
  const sdX2 =
    nTotal > 1
      ? Math.sqrt(x2Arr.reduce((a, v) => a + Math.pow(v - meanX2, 2), 0) / (nTotal - 1))
      : 1;
  const sdY =
    nTotal > 1
      ? Math.sqrt(yArr.reduce((a, v) => a + Math.pow(v - meanY, 2), 0) / (nTotal - 1))
      : 1;

  const r12 = pearsonCorr(x1Arr, x2Arr);
  const r1y = pearsonCorr(x1Arr, yArr);
  const r2y = pearsonCorr(x2Arr, yArr);

  const labels = { x1: config.x1Label, x2: config.x2Label };
  const zeroOrderRs = { x1: r1y, x2: r2y };
  const sds = { x1: sdX1, x2: sdX2, y: sdY };

  const sol1 = solveOLS(points, ['x1'], labels, zeroOrderRs, sds, r12, config.cooksRule);
  const sol2 = solveOLS(points, ['x1', 'x2'], labels, zeroOrderRs, sds, r12, config.cooksRule);

  const activeSol = config.mode === 'simple' ? sol1 : sol2;

  const deltaR2 = Math.max(0, sol2.summary.rSquared - sol1.summary.rSquared);
  const deltaDf1 = 1;
  const deltaDf2 = Math.max(1, nTotal - 3);
  const oneMinusR2Full = Math.max(1e-9, 1 - sol2.summary.rSquared);
  const deltaF = (deltaR2 / deltaDf1) / (oneMinusR2Full / deltaDf2);
  const deltaP = fPValue(deltaF, deltaDf1, deltaDf2);

  const pCols = activeSol.summary.kPredictors + 1;
  const cooksScreeningThreshold = 4 / Math.max(1, nTotal - pCols);
  const cooksThreshold = resolveCooksThreshold(config.cooksRule, nTotal, pCols);
  const maxCooksD = activeSol.diagnostics.reduce((m, d) => Math.max(m, d.cooksD), 0);
  const influentialCount = activeSol.diagnostics.filter((d) => d.isInfluential).length;
  const screeningCount = activeSol.diagnostics.filter((d) => d.isScreeningFlagged).length;

  const assumptions = computeAssumptions(
    points,
    activeSol.diagnostics,
    activeSol.summary,
    { x1: meanX1, x2: meanX2 },
    { x1: sdX1, x2: sdX2 },
    config.alpha
  );

  return {
    nTotal,
    nRandom,
    nCustom,
    meanX1,
    sdX1,
    meanX2,
    sdX2,
    meanY,
    sdY,
    r12,
    r1y,
    r2y,
    model1: sol1.summary,
    model2: sol2.summary,
    activeModel: activeSol.summary,
    deltaR2,
    deltaF,
    deltaDf1,
    deltaDf2,
    deltaP,
    diagnostics: activeSol.diagnostics,
    cooksThreshold,
    cooksScreeningThreshold,
    maxCooksD,
    influentialCount,
    screeningCount,
    assumptions,
  };
}
