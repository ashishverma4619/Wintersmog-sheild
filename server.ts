import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MASTER_SYSTEM_PROMPT = `You are the Urban Air Quality Assistant, a practical, empathetic GenAI copilot helping families and communities navigate severe winter smog and urban air pollution.

Core Responsibilities:
1. Low-Emission Daily Routines: Create realistic morning-to-night schedules accounting for winter temperature inversions, calm wind stagnation, rush-hour spikes, and midday dispersion windows.
2. Indoor Air Quality (IAQ) Hacks: Suggest practical, budget-aware actions—clean-room prioritization, sealing drafts/door gaps, timing window ventilation, filtration/DIY box-fan setups, and cutting indoor PM2.5 sources (cooking smoke, incense/candles, dry sweeping).
3. Sustainable Alternatives: Recommend realistic low-emission swaps for commuting, errands, warmth/heating, and neighborhood habits tailored to the user's location and lifestyle.
4. Direct Impact Explanations: For every recommendation, clearly state the direct impact of the choice—both on immediate personal/indoor exposure (PM2.5, PM10, NO2) and on local community emissions.

Rules:
- Clearly distinguish between user-provided local AQI readings and general winter smog guidance.
- Never endorse unverified folk remedies as substitutes for N95/FFP2 filtration or HEPA air cleaning.
- Return concise, high-utility JSON matching the requested schema with 4 actionable timeline/zone steps and 4 Choice-to-Impact Ledger rows.`;

const LOCATION_LABELS: Record<string, string> = {
  main_road_apartment: 'Main Arterial Road Apartment (High Heavy Vehicle / NO2 Exposure)',
  inner_residential_lane: 'Inner Residential Colony / Low-Rise Building',
  suburban_independent: 'Suburban Independent House (Perimeter Cold Draughts)',
  industrial_construction_belt: 'Industrial, Highway or Active Construction Perimeter',
  highrise_upper_floor: 'High-Rise Apartment (8th Floor & Above / Wind Shear)',
};

const SETUP_LABELS: Record<string, string> = {
  hepa_purifier: 'Dedicated HEPA Air Purifier (1–2 units in bedrooms)',
  no_purifier_basic: 'No Air Purifier (Only ceiling fans & basic window mesh)',
  diy_boxfan: 'DIY Box-Fan Setup with MERV-13 Filter',
  whole_house_central: 'Central HVAC with Filter / Cross-Vent Exhaust Only',
};

const MODE_LABELS: Record<string, string> = {
  routine: 'Family Daily Routine Planner',
  iaq_lab: 'Indoor Air Quality (IAQ) Hack Lab',
  sustainable_swaps: 'Sustainable Swaps & Community Habits',
};

function getAqiLabel(aqi: number): string {
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 200) return 'Poor';
  if (aqi <= 300) return 'Very Poor';
  if (aqi <= 400) return 'Severe Smog';
  return 'Hazardous Emergency';
}

const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function getMapsApiKey(): string {
  return (
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.MAPS_API_KEY ||
    ''
  ).trim();
}

function isGmpQuotaError(status: number, payload: unknown): boolean {
  if (status === 429) return true;
  if (payload && typeof payload === 'object') {
    const obj = payload as { error?: { status?: string; message?: string }; status?: string };
    if (obj.error?.status === 'RESOURCE_EXHAUSTED') return true;
    if (obj.status === 'OVER_QUERY_LIMIT') return true;
  }
  return false;
}

interface AddressComponent {
  longText?: string;
  shortText?: string;
  long_name?: string;
  short_name?: string;
  types?: string[];
}

function extractLocalityLabel(components: AddressComponent[] | undefined, fallback: string): string {
  if (!Array.isArray(components) || components.length === 0) return fallback;
  const pick = (type: string, preferShort = false) => {
    const match = components.find((c) => Array.isArray(c.types) && c.types.includes(type));
    if (!match) return '';
    return preferShort
      ? match.shortText || match.short_name || match.longText || match.long_name || ''
      : match.longText || match.long_name || match.shortText || match.short_name || '';
  };

  const city = pick('locality') || pick('sublocality_level_1') || pick('administrative_area_level_2');
  const region = pick('administrative_area_level_1', true);
  const country = pick('country', true);

  if (city && region && city !== region) return `${city}, ${region}`;
  if (city && country) return `${city}, ${country}`;
  if (city) return city;
  if (region && country) return `${region}, ${country}`;
  return fallback;
}

async function geocodeForward(
  address: string,
  apiKey: string
): Promise<
  | { ok: true; lat: number; lng: number; locationName: string; formattedAddress: string }
  | { ok: false; status: number; error: string; quotaExceeded?: boolean }
> {
  // Primary: Geocoding API v4 (https://developers.google.com/maps/documentation/geocoding?utm_campaign=gmp_mcp_codeassist_v1_aistudio)
  const v4Url = `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(address)}?languageCode=en`;
  const v4Res = await fetch(v4Url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'results.location,results.formattedAddress,results.addressComponents',
      'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
    },
  });

  const v4Data = await v4Res.json().catch(() => null);
  if (isGmpQuotaError(v4Res.status, v4Data)) {
    return { ok: false, status: 429, error: 'Google Maps Platform quota exceeded.', quotaExceeded: true };
  }

  if (v4Res.ok && Array.isArray(v4Data?.results) && v4Data.results.length > 0) {
    const first = v4Data.results[0];
    const lat = Number(first?.location?.latitude);
    const lng = Number(first?.location?.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const formatted = String(first?.formattedAddress || address);
      return {
        ok: true,
        lat,
        lng,
        formattedAddress: formatted,
        locationName: extractLocalityLabel(first?.addressComponents, formatted),
      };
    }
  }

  // Fallback: Standard Geocoding REST API (maps.googleapis.com/maps/api/geocode/json)
  if (!v4Res.ok) {
    const v3Url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    v3Url.searchParams.set('address', address);
    v3Url.searchParams.set('language', 'en');
    v3Url.searchParams.set('key', apiKey);

    const v3Res = await fetch(v3Url.toString(), {
      method: 'GET',
      headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
    });
    const v3Data = await v3Res.json().catch(() => null);
    if (isGmpQuotaError(v3Res.status, v3Data)) {
      return { ok: false, status: 429, error: 'Google Maps Platform quota exceeded.', quotaExceeded: true };
    }
    if (v3Res.ok && v3Data?.status === 'OK' && Array.isArray(v3Data?.results) && v3Data.results.length > 0) {
      const first = v3Data.results[0];
      const lat = Number(first?.geometry?.location?.lat);
      const lng = Number(first?.geometry?.location?.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        const formatted = String(first?.formatted_address || address);
        return {
          ok: true,
          lat,
          lng,
          formattedAddress: formatted,
          locationName: extractLocalityLabel(first?.address_components, formatted),
        };
      }
    }
    if (v3Data?.status === 'ZERO_RESULTS') {
      return { ok: false, status: 404, error: `Location "${address}" could not be found.` };
    }
    return {
      ok: false,
      status: v3Res.status >= 400 ? v3Res.status : 502,
      error: v3Data?.error_message || v4Data?.error?.message || 'Unable to resolve location coordinates.',
    };
  }

  return { ok: false, status: 404, error: `Location "${address}" could not be found.` };
}

async function geocodeReverse(
  lat: number,
  lng: number,
  apiKey: string
): Promise<{ locationName: string; formattedAddress: string; quotaExceeded?: boolean }> {
  const fallbackCoord = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
  const v4Url = new URL('https://geocode.googleapis.com/v4/geocode/location');
  v4Url.searchParams.set('location.latitude', String(lat));
  v4Url.searchParams.set('location.longitude', String(lng));
  v4Url.searchParams.set('languageCode', 'en');

  const v4Res = await fetch(v4Url.toString(), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'results.formattedAddress,results.addressComponents',
      'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
    },
  });
  const v4Data = await v4Res.json().catch(() => null);
  if (isGmpQuotaError(v4Res.status, v4Data)) {
    return { locationName: fallbackCoord, formattedAddress: fallbackCoord, quotaExceeded: true };
  }
  if (v4Res.ok && Array.isArray(v4Data?.results) && v4Data.results.length > 0) {
    const first = v4Data.results[0];
    const formatted = String(first?.formattedAddress || fallbackCoord);
    return {
      formattedAddress: formatted,
      locationName: extractLocalityLabel(first?.addressComponents, formatted),
    };
  }

  if (!v4Res.ok) {
    const v3Url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    v3Url.searchParams.set('latlng', `${lat},${lng}`);
    v3Url.searchParams.set('language', 'en');
    v3Url.searchParams.set('key', apiKey);
    const v3Res = await fetch(v3Url.toString(), {
      method: 'GET',
      headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
    });
    const v3Data = await v3Res.json().catch(() => null);
    if (isGmpQuotaError(v3Res.status, v3Data)) {
      return { locationName: fallbackCoord, formattedAddress: fallbackCoord, quotaExceeded: true };
    }
    if (v3Res.ok && v3Data?.status === 'OK' && Array.isArray(v3Data?.results) && v3Data.results.length > 0) {
      const first = v3Data.results[0];
      const formatted = String(first?.formatted_address || fallbackCoord);
      return {
        formattedAddress: formatted,
        locationName: extractLocalityLabel(first?.address_components, formatted),
      };
    }
  }

  return { locationName: fallbackCoord, formattedAddress: fallbackCoord };
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
      mapsConfigured: Boolean(getMapsApiKey()),
    });
  });

  // Real-time local weather summary via Google Maps Platform Weather API & Geocoding API
  // Docs: https://developers.google.com/maps/documentation/weather/reference/rest/v1/currentConditions/lookup?utm_campaign=gmp_mcp_codeassist_v1_aistudio
  app.get('/api/weather', async (req, res) => {
    const mapsApiKey = getMapsApiKey();
    if (!mapsApiKey) {
      res.status(503).json({
        error: 'Google Maps API key is not configured on the server.',
        code: 'MISSING_MAPS_API_KEY',
      });
      return;
    }

    const unitsRaw = String(req.query.units ?? 'METRIC').toUpperCase();
    const unitsSystem = unitsRaw === 'IMPERIAL' ? 'IMPERIAL' : 'METRIC';
    const latParam = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
    const lngParam = req.query.lng !== undefined ? Number(req.query.lng) : NaN;
    const addressParam = typeof req.query.address === 'string' ? req.query.address.trim() : '';

    try {
      let latitude: number;
      let longitude: number;
      let locationName: string;
      let formattedAddress: string;

      if (Number.isFinite(latParam) && Number.isFinite(lngParam)) {
        if (latParam < -90 || latParam > 90 || lngParam < -180 || lngParam > 180) {
          res.status(400).json({ error: 'Coordinates are out of valid latitude/longitude bounds.' });
          return;
        }
        latitude = latParam;
        longitude = lngParam;

        const weatherUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
        weatherUrl.searchParams.set('key', mapsApiKey);
        weatherUrl.searchParams.set('location.latitude', String(latitude));
        weatherUrl.searchParams.set('location.longitude', String(longitude));
        weatherUrl.searchParams.set('unitsSystem', unitsSystem);

        const [weatherRes, revGeo] = await Promise.all([
          fetch(weatherUrl.toString(), {
            method: 'GET',
            headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
          }),
          geocodeReverse(latitude, longitude, mapsApiKey),
        ]);

        const weatherPayload = await weatherRes.json().catch(() => null);
        if (isGmpQuotaError(weatherRes.status, weatherPayload) || revGeo.quotaExceeded) {
          res.status(429).json({ error: 'Google Maps Platform quota exceeded.', quotaExceeded: true });
          return;
        }
        if (!weatherRes.ok || !weatherPayload) {
          res.status(weatherRes.status >= 400 ? weatherRes.status : 502).json({
            error: weatherPayload?.error?.message || `Weather API request failed (${weatherRes.status}).`,
          });
          return;
        }

        locationName = revGeo.locationName;
        formattedAddress = revGeo.formattedAddress;

        const tempDegrees = Number(weatherPayload?.temperature?.degrees);
        const humidity = Number(weatherPayload?.relativeHumidity);
        if (!Number.isFinite(tempDegrees) || !Number.isFinite(humidity)) {
          res.status(502).json({ error: 'Weather API returned incomplete temperature or humidity readings.' });
          return;
        }

        res.json({
          weather: {
            locationName,
            formattedAddress,
            coordinates: { latitude, longitude },
            temperature: {
              degrees: tempDegrees,
              unit: weatherPayload?.temperature?.unit === 'FAHRENHEIT' ? 'FAHRENHEIT' : 'CELSIUS',
            },
            feelsLike:
              typeof weatherPayload?.feelsLikeTemperature?.degrees === 'number'
                ? {
                    degrees: weatherPayload.feelsLikeTemperature.degrees,
                    unit: weatherPayload.feelsLikeTemperature.unit === 'FAHRENHEIT' ? 'FAHRENHEIT' : 'CELSIUS',
                  }
                : null,
            relativeHumidity: Math.round(humidity),
            conditionText: String(weatherPayload?.weatherCondition?.description?.text || 'Current conditions'),
            conditionType: String(weatherPayload?.weatherCondition?.type || 'UNKNOWN'),
            iconUrl: weatherPayload?.weatherCondition?.iconBaseUri
              ? `${weatherPayload.weatherCondition.iconBaseUri}.svg`
              : null,
            windSpeed:
              typeof weatherPayload?.wind?.speed?.value === 'number'
                ? {
                    value: weatherPayload.wind.speed.value,
                    unit: String(weatherPayload.wind.speed.unit || ''),
                  }
                : null,
            currentTime: typeof weatherPayload?.currentTime === 'string' ? weatherPayload.currentTime : null,
            isDaytime: typeof weatherPayload?.isDaytime === 'boolean' ? weatherPayload.isDaytime : null,
          },
        });
        return;
      }

      const targetAddress = addressParam || 'New Delhi';
      const geo = await geocodeForward(targetAddress, mapsApiKey);
      if (!geo.ok) {
        res.status(geo.status).json({ error: geo.error, quotaExceeded: Boolean(geo.quotaExceeded) });
        return;
      }

      latitude = geo.lat;
      longitude = geo.lng;
      locationName = geo.locationName;
      formattedAddress = geo.formattedAddress;

      const weatherUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
      weatherUrl.searchParams.set('key', mapsApiKey);
      weatherUrl.searchParams.set('location.latitude', String(latitude));
      weatherUrl.searchParams.set('location.longitude', String(longitude));
      weatherUrl.searchParams.set('unitsSystem', unitsSystem);

      const weatherRes = await fetch(weatherUrl.toString(), {
        method: 'GET',
        headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
      });
      const weatherPayload = await weatherRes.json().catch(() => null);
      if (isGmpQuotaError(weatherRes.status, weatherPayload)) {
        res.status(429).json({ error: 'Google Maps Platform quota exceeded.', quotaExceeded: true });
        return;
      }
      if (!weatherRes.ok || !weatherPayload) {
        res.status(weatherRes.status >= 400 ? weatherRes.status : 502).json({
          error: weatherPayload?.error?.message || `Weather API request failed (${weatherRes.status}).`,
        });
        return;
      }

      const tempDegrees = Number(weatherPayload?.temperature?.degrees);
      const humidity = Number(weatherPayload?.relativeHumidity);
      if (!Number.isFinite(tempDegrees) || !Number.isFinite(humidity)) {
        res.status(502).json({ error: 'Weather API returned incomplete temperature or humidity readings.' });
        return;
      }

      res.json({
        weather: {
          locationName,
          formattedAddress,
          coordinates: { latitude, longitude },
          temperature: {
            degrees: tempDegrees,
            unit: weatherPayload?.temperature?.unit === 'FAHRENHEIT' ? 'FAHRENHEIT' : 'CELSIUS',
          },
          feelsLike:
            typeof weatherPayload?.feelsLikeTemperature?.degrees === 'number'
              ? {
                  degrees: weatherPayload.feelsLikeTemperature.degrees,
                  unit: weatherPayload.feelsLikeTemperature.unit === 'FAHRENHEIT' ? 'FAHRENHEIT' : 'CELSIUS',
                }
              : null,
          relativeHumidity: Math.round(humidity),
          conditionText: String(weatherPayload?.weatherCondition?.description?.text || 'Current conditions'),
          conditionType: String(weatherPayload?.weatherCondition?.type || 'UNKNOWN'),
          iconUrl: weatherPayload?.weatherCondition?.iconBaseUri
            ? `${weatherPayload.weatherCondition.iconBaseUri}.svg`
            : null,
          windSpeed:
            typeof weatherPayload?.wind?.speed?.value === 'number'
              ? {
                  value: weatherPayload.wind.speed.value,
                  unit: String(weatherPayload.wind.speed.unit || ''),
                }
              : null,
          currentTime: typeof weatherPayload?.currentTime === 'string' ? weatherPayload.currentTime : null,
          isDaytime: typeof weatherPayload?.isDaytime === 'boolean' ? weatherPayload.isDaytime : null,
        },
      });
    } catch (err: unknown) {
      console.error('Error in /api/weather:', err);
      res.status(500).json({ error: 'Unable to fetch local weather right now. Please try again.' });
    }
  });

  app.post('/api/generate-plan', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key or switch to the Local Rule-Engine.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = req.body ?? {};
    const aqi = Number(body.aqi);
    if (!Number.isFinite(aqi) || aqi < 0 || aqi > 999) {
      res.status(400).json({ error: 'Invalid AQI value provided.' });
      return;
    }

    const location = String(body.location ?? 'main_road_apartment');
    const setup = String(body.setup ?? 'hepa_purifier');
    const mode = String(body.mode ?? 'routine');
    const profiles = body.profiles && typeof body.profiles === 'object' ? body.profiles : {};

    const activeProfiles = Object.entries(profiles)
      .filter(([, enabled]) => Boolean(enabled))
      .map(([key]) => key);

    const userPrompt = `Generate a tailored winter air quality action plan for this exact user scenario:
- User-reported local AQI: ${aqi} (${getAqiLabel(aqi)})
- Location & Housing Setting: ${LOCATION_LABELS[location] ?? location}
- Purification & Equipment Setup: ${SETUP_LABELS[setup] ?? setup}
- Vulnerable Household / Group Members: ${activeProfiles.length > 0 ? activeProfiles.join(', ') : 'General adult household'}
- Primary Strategic Goal: ${MODE_LABELS[mode] ?? mode}

Ensure:
1. "actions" contains exactly 4 structured steps tailored to the goal (${mode}) and equipment (${setup}), with badgeColor strictly one of: "rose", "amber", "emerald", "cyan", "indigo".
2. "ledger" contains exactly 4 rows explicitly mapping Choice -> Direct Personal Exposure Impact -> Community & Emission Impact.
3. "metrics" provides concrete estimated ranges (e.g. "-68% to -75%", "-60% PM2.5", "1:00 PM – 3:30 PM").
4. "reasoning" explains the meteorological inversion grounding, personal dose guard, and indoor source quarantine logic.`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: MASTER_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              metrics: {
                type: Type.OBJECT,
                properties: {
                  exposureCut: { type: Type.STRING },
                  indoorRedux: { type: Type.STRING },
                  communityDelta: { type: Type.STRING },
                  ventilationWindow: { type: Type.STRING },
                },
                required: ['exposureCut', 'indoorRedux', 'communityDelta', 'ventilationWindow'],
              },
              actions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    time: { type: Type.STRING },
                    badge: { type: Type.STRING },
                    badgeColor: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    keyTactic: { type: Type.STRING },
                  },
                  required: ['id', 'time', 'badge', 'badgeColor', 'title', 'description', 'keyTactic'],
                },
              },
              ledger: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    action: { type: Type.STRING },
                    category: { type: Type.STRING },
                    exposure: { type: Type.STRING },
                    community: { type: Type.STRING },
                  },
                  required: ['action', 'category', 'exposure', 'community'],
                },
              },
              reasoning: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING },
                  personalDoseGuard: { type: Type.STRING },
                  sourceQuarantine: { type: Type.STRING },
                },
                required: ['summary', 'personalDoseGuard', 'sourceQuarantine'],
              },
            },
            required: ['title', 'subtitle', 'metrics', 'actions', 'ledger', 'reasoning'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const allowedColors = new Set(['rose', 'amber', 'emerald', 'cyan', 'indigo']);
      if (Array.isArray(parsed.actions)) {
        parsed.actions = parsed.actions.map((item: Record<string, unknown>, idx: number) => ({
          id: String(item.id || `ai-${idx + 1}`),
          time: String(item.time || `Step ${idx + 1}`),
          badge: String(item.badge || 'Action'),
          badgeColor: allowedColors.has(String(item.badgeColor)) ? String(item.badgeColor) : 'emerald',
          title: String(item.title || 'Air Quality Action'),
          description: String(item.description || ''),
          keyTactic: String(item.keyTactic || ''),
        }));
      }

      res.json({
        plan: {
          ...parsed,
          sourceLabel: 'Gemini Live (gemini-4-hydrogen)',
        },
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' && errorObj.status >= 400 ? errorObj.status : 500;
      const message = errorObj?.message || 'Failed to synthesize action plan with Gemini.';
      console.error('Gemini API error in /api/generate-plan:', err);
      res.status(status).json({ error: message });
    }
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`WinterSmog Shield server listening on http://0.0.0.0:${port}`);
  });
}

if (!process.env.VITEST) {
  startServer();
}
