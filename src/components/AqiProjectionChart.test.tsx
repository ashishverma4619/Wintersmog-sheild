import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { generateSimulatedPlan, PRESET_SCENARIOS } from '../data/smogEngine';
import { AqiProjectionChart } from './AqiProjectionChart';

describe('AqiProjectionChart', () => {
  const sampleCtx = PRESET_SCENARIOS[0].context;
  const samplePlan = generateSimulatedPlan(sampleCtx);

  it('displays 24-hour exposure summary and toggles between Trend Line and Bar Chart', async () => {
    const user = userEvent.setup();
    render(<AqiProjectionChart context={sampleCtx} plan={samplePlan} completedIds={{}} />);

    expect(screen.getByText(/Projected 24-Hour Air Quality Improvement/i)).toBeInTheDocument();
    expect(screen.getByText(/Peak Drop:/i)).toBeInTheDocument();

    const lineBtn = screen.getByRole('button', { name: /Trend Line/i });
    const barBtn = screen.getByRole('button', { name: /Bar Chart/i });

    expect(lineBtn).toHaveAttribute('aria-pressed', 'true');
    expect(barBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(barBtn);
    expect(barBtn).toHaveAttribute('aria-pressed', 'true');
    expect(lineBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows active checked progress when some steps are completed', () => {
    const firstActionId = samplePlan.actions[0].id;
    render(
      <AqiProjectionChart
        context={sampleCtx}
        plan={samplePlan}
        completedIds={{ [firstActionId]: true }}
      />
    );

    expect(screen.getByText(/Checklist Progress:/i)).toBeInTheDocument();
    expect(screen.getByText(/Active Checked Progress \(1\/4\)/i)).toBeInTheDocument();
  });
});
