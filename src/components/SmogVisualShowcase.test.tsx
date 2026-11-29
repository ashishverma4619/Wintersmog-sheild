import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { generateSimulatedPlan, PRESET_SCENARIOS } from '../data/smogEngine';
import { SmogVisualShowcase } from './SmogVisualShowcase';

describe('SmogVisualShowcase', () => {
  const sampleCtx = PRESET_SCENARIOS[0].context;
  const samplePlan = generateSimulatedPlan(sampleCtx);

  it('renders inversion comparison by default and updates hotspot details on click', async () => {
    const user = userEvent.setup();
    render(<SmogVisualShowcase context={sampleCtx} plan={samplePlan} completedCount={2} />);

    expect(screen.getByText(/Thermal Inversion Lid/i)).toBeInTheDocument();
    expect(screen.getByText(/50% steps active/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Mixing Window/i }));
    expect(await screen.findByText(/Afternoon Solar Boundary Mixing/i)).toBeInTheDocument();
  });

  it('allows scrubbing the atmospheric comparison slider', () => {
    render(<SmogVisualShowcase context={sampleCtx} plan={samplePlan} completedCount={1} />);

    const slider = screen.getByRole('slider', {
      name: /Slide to compare morning thermal inversion smog with afternoon clean dispersion/i,
    });
    fireEvent.change(slider, { target: { value: '75' } });
    expect(slider).toHaveValue('75');
  });

  it('switches to Home & Commute Kit view and renders indoor and transit cards', async () => {
    const user = userEvent.setup();
    render(<SmogVisualShowcase context={sampleCtx} plan={samplePlan} completedCount={0} />);

    await user.click(screen.getByRole('button', { name: /Home & Commute Kit/i }));
    expect(await screen.findByText(/Clean-Room Sanctuary/i)).toBeInTheDocument();
    expect(screen.getByText(/Transit & Mask Seal Protocol/i)).toBeInTheDocument();
  });
});
