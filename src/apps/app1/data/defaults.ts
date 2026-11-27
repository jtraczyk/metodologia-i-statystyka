import { DatasetConfig, LayerSettings } from '../types';
import { generateDatasetPoints } from '../utils/statistics';

export const COLOR_PALETTES = [
  {
    primary: '#344b57', // CRIDM Deep Slate-Navy
    light: 'rgba(52, 75, 87, 0.16)',
    border: '#253640',
    accent: '#1f2d35',
    text: 'text-[#344b57]',
    badgeBg: 'bg-[#f4f6f7]',
    badgeBorder: 'border-[#cfd8dd]',
  },
  {
    primary: '#ef9421', // CRIDM Amber-Orange
    light: 'rgba(239, 148, 33, 0.18)',
    border: '#e28b1f',
    accent: '#9a5508',
    text: 'text-[#9a5508]',
    badgeBg: 'bg-[#fef5e7]',
    badgeBorder: 'border-[#f4cc92]',
  },
  {
    primary: '#2a7b6f', // ANOVA2x2 Deep Teal
    light: 'rgba(42, 123, 111, 0.18)',
    border: '#1f5e54',
    accent: '#15453d',
    text: 'text-[#1f5e54]',
    badgeBg: 'bg-[#ecf7f4]',
    badgeBorder: 'border-[#84c5ba]',
  },
  {
    primary: '#2563eb', // ANOVA2x2 Cobalt Blue
    light: 'rgba(37, 99, 235, 0.16)',
    border: '#1d4ed8',
    accent: '#1e3a8a',
    text: 'text-[#1e40af]',
    badgeBg: 'bg-[#eff6ff]',
    badgeBorder: 'border-[#93c5fd]',
  },
];

export const DEFAULT_LAYERS: LayerSettings = {
  showBoxPlot: true,
  showViolin: true,
  showPoints: true,
  showMeanMarker: true,
  pointOpacity: 0.55,
  pointSize: 3.5,
  jitterWidth: 0.45,
  violinBandwidthMultiplier: 1.0,
};

export function createInitialDatasets(seed?: number | null): DatasetConfig[] {
  const g1Seed = seed !== null && seed !== undefined ? seed : undefined;
  const g2Seed = seed !== null && seed !== undefined ? (seed + 1000) : undefined;

  const g1Points = generateDatasetPoints(200, 50, 12, 'normal', g1Seed);
  const g2Points = generateDatasetPoints(250, 65, 15, 'normal', g2Seed);

  return [
    {
      id: 'group-1',
      name: 'Grupa A',
      color: COLOR_PALETTES[0],
      mean: 50,
      sd: 12,
      n: 200,
      distributionType: 'normal',
      rawPoints: g1Points.points,
      jitterOffsets: g1Points.jitter,
    },
    {
      id: 'group-2',
      name: 'Grupa B',
      color: COLOR_PALETTES[1],
      mean: 65,
      sd: 15,
      n: 250,
      distributionType: 'normal',
      rawPoints: g2Points.points,
      jitterOffsets: g2Points.jitter,
    },
  ];
}
