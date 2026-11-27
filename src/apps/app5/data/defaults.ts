/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HypothesisConfig, PresetScenario } from '../types';

export const DEFAULT_CONFIG: HypothesisConfig = {
  testType: 't-test',
  direction: 'two-sided',
  cohensD: 0.5, // medium effect size
  nPerGroup: 30, // 30 per group, total N = 60
  alpha: 0.05,
  showObservedSample: true,
};

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'standard-power',
    title: 'Średni efekt (d=0.5), N=30 na grupę (Moc ~48%)',
    description: 'Klasyczna sytuacja w badaniach psychologicznych – umiarkowana moc testu, ryzyko błędu II rodzaju (β ~52%).',
    config: {
      testType: 't-test',
      direction: 'two-sided',
      cohensD: 0.5,
      nPerGroup: 30,
      alpha: 0.05,
      showObservedSample: true,
    },
  },
  {
    id: 'high-power',
    title: 'Wysoka moc testu (1-β > 90%): N=86 na grupę',
    description: 'Rekomendowany standard planowania badań – zwiększenie N do 86 gwarantuje moc testu przekraczającą 90% dla d=0.5.',
    config: {
      testType: 't-test',
      direction: 'two-sided',
      cohensD: 0.5,
      nPerGroup: 86,
      alpha: 0.05,
      showObservedSample: true,
    },
  },
  {
    id: 'underpowered',
    title: 'Kryzys mocy: mała próba (N=14) przy małym efekcie (d=0.3)',
    description: 'Dramatycznie niska moc (~12%). Badacz ma zaledwie 12% szans na wykrycie istniejącego efektu (ryzyko β aż 88%!).',
    config: {
      testType: 't-test',
      direction: 'two-sided',
      cohensD: 0.3,
      nPerGroup: 14,
      alpha: 0.05,
      showObservedSample: true,
    },
  },
  {
    id: 'strict-alpha',
    title: 'Rygorystyczne α=0.01: redukcja błędu I rodzaju kosztem mocy',
    description: 'Zmniejszenie α z 0.05 do 0.01 chroni przed fałszywym alarmem, ale przesuwa wartość krytyczną i drastycznie zwiększa błąd II rodzaju (β).',
    config: {
      testType: 't-test',
      direction: 'two-sided',
      cohensD: 0.5,
      nPerGroup: 40,
      alpha: 0.01,
      showObservedSample: true,
    },
  },
  {
    id: 'null-effect',
    title: 'Hipoteza zerowa jest prawdziwa (d=0.0): błąd I rodzaju',
    description: 'Brak rzeczywistego efektu w populacji (d=0). Każde odrzucenie H0 to czysty błąd I rodzaju (fałszywy alarm z prawdopodobieństwem α).',
    config: {
      testType: 't-test',
      direction: 'two-sided',
      cohensD: 0.0,
      nPerGroup: 50,
      alpha: 0.05,
      showObservedSample: true,
    },
  },
  {
    id: 'one-sided-advantage',
    title: 'Hipoteza jednostronna (H1: μ2 > μ1): zysk na mocy',
    description: 'Skupienie całego obszaru krytycznego α=0.05 w jednym ogonie obniża wartość krytyczną i natychmiast zwiększa moc testu.',
    config: {
      testType: 't-test',
      direction: 'greater',
      cohensD: 0.4,
      nPerGroup: 35,
      alpha: 0.05,
      showObservedSample: true,
    },
  },
];
