import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

describe('App integration flows', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/health')) {
          return new Response(JSON.stringify({ ok: true, geminiConfigured: true, mapsConfigured: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('/api/weather')) {
          return new Response(
            JSON.stringify({
              weather: {
                locationName: 'New Delhi',
                formattedAddress: 'New Delhi, India',
                coordinates: { latitude: 28.6, longitude: 77.2 },
                temperature: { degrees: 15, unit: 'CELSIUS' },
                feelsLike: null,
                relativeHumidity: 72,
                conditionText: 'Haze',
                conditionType: 'HAZE',
                iconUrl: null,
                windSpeed: null,
                currentTime: null,
                isDaytime: true,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify({ error: 'Gemini secret unavailable' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads Shield Assistant, switches presets, toggles action steps, and navigates to AI Response Engine', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('link', { name: /Skip to main content/i })).toBeInTheDocument();
    expect(screen.getByText(/WinterSmog Shield/i)).toBeInTheDocument();

    // Switch to Scenario B preset
    await user.click(screen.getByRole('button', { name: /Scenario B: Evening Rush Hour/i }));
    expect(await screen.findByText(/290 \(V\. Poor\)/i)).toBeInTheDocument();

    // Check off first action item and verify progressbar updates
    const checkboxes = screen.getAllByRole('button', { name: /Mark ".*" as completed/i });
    await user.click(checkboxes[0]);
    expect(screen.getByRole('progressbar', { name: /Action steps completed/i })).toHaveAttribute(
      'aria-valuenow',
      '1'
    );

    // Navigate to AI Response Engine lazy view
    await user.click(screen.getByRole('button', { name: /AI Response Engine/i }));
    expect(await screen.findByText(/AI Reasoning & Grounding Audit/i)).toBeInTheDocument();
  });

  it('opens How AI Works modal and closes it on Escape, and handles Gemini error fallback', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /How AI Works/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Switch to Gemini AI and trigger generation -> displays fallback banner
    await user.click(screen.getByRole('button', { name: /Gemini AI/i }));
    await user.click(screen.getByRole('button', { name: /Generate Tailored Action Plan/i }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Run Local Rule-Engine/i }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });
});
