// @vitest-environment node
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mockGenerateContent = vi.fn();

vi.mock('@google/genai', async () => {
  const actual = await vi.importActual<typeof import('@google/genai')>('@google/genai');
  return {
    ...actual,
    GoogleGenAI: class {
      models = {
        generateContent: mockGenerateContent,
      };
    },
  };
});

import { createApiApp } from './server';

describe('Express API routes', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
    mockGenerateContent.mockReset();
  });

  it('GET /api/health reports server availability, secret flags, and security headers', async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_MAPS_API_KEY;
    delete process.env.VITE_GOOGLE_MAPS_API_KEY;
    delete process.env.MAPS_API_KEY;

    const app = createApiApp();
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.body).toEqual({
      ok: true,
      geminiConfigured: false,
      mapsConfigured: false,
    });
  });

  it('GET /api/weather rejects out-of-bounds coordinates and oversized address queries', async () => {
    process.env.GOOGLE_MAPS_API_KEY = 'test-maps-key';
    const app = createApiApp();

    const coordRes = await request(app).get('/api/weather?lat=999&lng=999');
    expect(coordRes.status).toBe(400);
    expect(coordRes.body.error).toMatch(/out of valid latitude\/longitude bounds/i);

    const longRes = await request(app).get(`/api/weather?address=${'a'.repeat(125)}`);
    expect(longRes.status).toBe(400);
  });

  it('GET /api/weather resolves coordinates and maps current weather conditions', async () => {
    process.env.GOOGLE_MAPS_API_KEY = 'test-maps-key';
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                formattedAddress: 'Chicago, IL, USA',
                location: { latitude: 41.8781, longitude: -87.6298 },
                addressComponents: [{ longText: 'Chicago', types: ['locality'] }],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            temperature: { degrees: 2.4, unit: 'CELSIUS' },
            relativeHumidity: 71,
            weatherCondition: {
              description: { text: 'Mostly Cloudy' },
              iconBaseUri: 'https://maps.gstatic.com/weather/v1/cloudy',
            },
            wind: { speed: { value: 12, unit: 'KILOMETERS_PER_HOUR' } },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    vi.stubGlobal('fetch', fetchMock);

    const app = createApiApp();
    const res = await request(app).get('/api/weather?address=Chicago&units=METRIC');

    expect(res.status).toBe(200);
    expect(res.headers['x-cache']).toBe('MISS');
    expect(res.body.weather.locationName).toBe('Chicago');
    expect(res.body.weather.temperature.degrees).toBe(2.4);
    expect(res.body.weather.relativeHumidity).toBe(71);

    const cachedRes = await request(app).get('/api/weather?address=chicago&units=METRIC');
    expect(cachedRes.status).toBe(200);
    expect(cachedRes.headers['x-cache']).toBe('HIT');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('POST /api/generate-plan returns 503 when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    const app = createApiApp();
    const res = await request(app).post('/api/generate-plan').send({ aqi: 320 });

    expect(res.status).toBe(503);
    expect(res.body.code).toBe('MISSING_API_KEY');
  });

  it('POST /api/generate-plan validates AQI and returns Gemini plan when configured', async () => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    const app = createApiApp();

    const badRes = await request(app).post('/api/generate-plan').send({ aqi: -10 });
    expect(badRes.status).toBe(400);

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        title: 'Tailored Severe Smog Routine',
        subtitle: 'AQI 385 · Main Road Apartment',
        metrics: {
          exposureCut: '-72%',
          indoorRedux: '-65% PM2.5',
          communityDelta: 'Zero Cold-Start Trips',
          ventilationWindow: '1:00 PM – 3:30 PM',
        },
        actions: [
          {
            id: 'step-1',
            time: '07:00 AM',
            badge: 'High Priority',
            badgeColor: 'rose',
            title: 'Keep windows sealed during morning inversion',
            description: 'Run bedroom HEPA purifier continuously.',
            keyTactic: 'Seal door gap with rolled towel.',
          },
        ],
        ledger: [
          {
            action: 'Seal bedroom',
            category: 'Indoor IAQ',
            exposure: '-65% indoor PM2.5',
            community: 'Lower heating load',
          },
        ],
        reasoning: {
          summary: 'Grounded in thermal inversion dissipation.',
          personalDoseGuard: 'N95 required for outdoor transit.',
          sourceQuarantine: 'Zero indoor incense or frying.',
        },
      }),
    });

    const okRes = await request(app).post('/api/generate-plan').send({
      aqi: 385,
      location: 'main_road_apartment',
      setup: 'hepa_purifier',
      mode: 'routine',
      profiles: { kids: true },
    });

    expect(okRes.status).toBe(200);
    expect(okRes.headers['x-cache']).toBe('MISS');
    expect(okRes.body.plan.sourceLabel).toBe('Gemini Live (gemini-4-hydrogen)');
    expect(okRes.body.plan.actions[0].badgeColor).toBe('rose');

    const cachedRes = await request(app).post('/api/generate-plan').send({
      aqi: 385,
      location: 'main_road_apartment',
      setup: 'hepa_purifier',
      mode: 'routine',
      profiles: { kids: true },
    });

    expect(cachedRes.status).toBe(200);
    expect(cachedRes.headers['x-cache']).toBe('HIT');
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });
});
