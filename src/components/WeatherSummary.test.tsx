import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WeatherSummary } from './WeatherSummary';

function mockWeatherPayload(units: 'METRIC' | 'IMPERIAL', city = 'New Delhi') {
  return {
    weather: {
      locationName: city,
      formattedAddress: `${city}, Country`,
      temperature: {
        degrees: units === 'METRIC' ? 14.5 : 58.1,
        unit: units === 'METRIC' ? 'CELSIUS' : 'FAHRENHEIT',
      },
      relativeHumidity: 78,
      conditionText: 'Haze',
      iconUrl: null,
      windSpeed: { value: 6, unit: 'KILOMETERS_PER_HOUR' },
      currentTime: '2026-11-29T08:00:00Z',
      isDaytime: true,
    },
  };
}

describe('WeatherSummary', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders temperature and humidity and toggles between °C and °F', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      const isImperial = url.includes('units=IMPERIAL');
      return new Response(JSON.stringify(mockWeatherPayload(isImperial ? 'IMPERIAL' : 'METRIC')), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<WeatherSummary />);

    expect(await screen.findByText('14.5°C')).toBeInTheDocument();
    expect(screen.getByText('78%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '°C' }));
    expect(await screen.findByText('58.1°F')).toBeInTheDocument();
  });

  it('allows searching a new city for real-time weather', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      const city = url.includes('Chicago') ? 'Chicago' : 'New Delhi';
      return new Response(JSON.stringify(mockWeatherPayload('METRIC', city)), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<WeatherSummary />);
    expect(await screen.findByText('New Delhi')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Search city for weather/i }));
    const input = screen.getByRole('textbox', { name: /City name for weather/i });
    await user.type(input, 'Chicago{enter}');

    expect(await screen.findByText('Chicago')).toBeInTheDocument();
  });

  it('displays error message and quota event on HTTP 429', async () => {
    const quotaSpy = vi.fn();
    window.addEventListener('gmp-quota-exceeded', quotaSpy);

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ quotaExceeded: true }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<WeatherSummary />);

    expect(await screen.findByText(/Weather quota reached/i)).toBeInTheDocument();
    await waitFor(() => expect(quotaSpy).toHaveBeenCalledTimes(1));

    window.removeEventListener('gmp-quota-exceeded', quotaSpy);
  });
});
