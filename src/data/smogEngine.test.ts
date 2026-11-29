import { describe, expect, it } from 'vitest';
import {
  formatLedgerForClipboard,
  formatPlanForClipboard,
  generateSimulatedPlan,
  getAqiCategory,
  PRESET_SCENARIOS,
} from './smogEngine';
import type { SmogContext } from '../types/smog';

describe('smogEngine', () => {
  it('categorizes AQI levels across all threshold bands', () => {
    expect(getAqiCategory(95).shortLabel).toBe('Moderate');
    expect(getAqiCategory(150).shortLabel).toBe('Poor');
    expect(getAqiCategory(260).shortLabel).toBe('V. Poor');
    expect(getAqiCategory(385).shortLabel).toBe('Severe');
    expect(getAqiCategory(450).shortLabel).toBe('Hazardous');
  });

  it('generates structured 4-step action plans and 4-row ledgers for every preset', () => {
    for (const preset of PRESET_SCENARIOS) {
      const plan = generateSimulatedPlan(preset.context);
      expect(plan.actions).toHaveLength(4);
      expect(plan.ledger).toHaveLength(4);
      expect(plan.metrics.exposureCut).toBeTruthy();
      expect(plan.reasoning.summary).toBeTruthy();
    }
  });

  it('adapts indoor filtration metrics to DIY box-fan vs HEPA setups', () => {
    const base: SmogContext = {
      ...PRESET_SCENARIOS[0].context,
      setup: 'diy_boxfan',
      mode: 'iaq_lab',
    };
    const diyPlan = generateSimulatedPlan(base);
    expect(diyPlan.metrics.indoorRedux).toContain('DIY MERV-13');

    const hepaPlan = generateSimulatedPlan({ ...base, setup: 'hepa_purifier' });
    expect(hepaPlan.metrics.indoorRedux).toContain('Clean Room');
  });

  it('formats complete plans and ledgers for clipboard export', () => {
    const plan = generateSimulatedPlan(PRESET_SCENARIOS[0].context);
    const planText = formatPlanForClipboard(plan);
    const ledgerText = formatLedgerForClipboard(plan);

    expect(planText).toContain(plan.title);
    expect(planText).toContain('CHOICE -> DIRECT IMPACT LEDGER:');
    expect(ledgerText).toContain('Personal Impact:');
    expect(ledgerText).toContain('Community Impact:');
  });
});
