import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  getAqiLabel,
  LOCATION_LABELS,
  MASTER_SYSTEM_PROMPT,
  MODE_LABELS,
  SETUP_LABELS,
  VALID_PROFILE_KEYS,
} from './src/data/smogConstants.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const UPSTREAM_TIMEOUT_MS = 10_000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

class TtlCache<T> {
  private store = new Map<string, { value: T; expiresAt: number }>();

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.store.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  }

  clear(): void {
    this.store.clear();
  }
}

function getMapsApiKey(): string {
  return (
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.MAPS_API_KEY ||
    ''
  ).trim();
}

function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  return fetch(url, {
    ...init,
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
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
  const v4Url = `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(address)}?languageCode=en`;
  const v4Res = await fetchWithTimeout(v4Url, {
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

    const v3Res = await fetchWithTimeout(v3Url.toString(), {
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

  const v4Res = await fetchWithTimeout(v4Url.toString(), {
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
    const v3Res = await fetchWithTimeout(v3Url.toString(), {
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

interface FormattedWeatherResponse {
  weather: {
    locationName: string;
    formattedAddress: string;
    coordinates: { latitude: number; longitude: number };
    temperature: { degrees: number; unit: 'CELSIUS' | 'FAHRENHEIT' };
    feelsLike: { degrees: number; unit: 'CELSIUS' | 'FAHRENHEIT' } | null;
    relativeHumidity: number;
    conditionText: string;
    conditionType: string;
    iconUrl: string | null;
    windSpeed: { value: number; unit: string } | null;
    currentTime: string | null;
    isDaytime: boolean | null;
  };
}

function buildWeatherResponse(
  weatherPayload: Record<string, unknown>,
  meta: { latitude: number; longitude: number; locationName: string; formattedAddress: string }
): FormattedWeatherResponse | null {
  const tempObj = weatherPayload.temperature as { degrees?: unknown; unit?: unknown } | undefined;
  const feelsObj = weatherPayload.feelsLikeTemperature as { degrees?: unknown; unit?: unknown } | undefined;
  const condObj = weatherPayload.weatherCondition as
    | { description?: { text?: unknown }; type?: unknown; iconBaseUri?: unknown }
    | undefined;
  const windObj = weatherPayload.wind as { speed?: { value?: unknown; unit?: unknown } } | undefined;

  const tempDegrees = Number(tempObj?.degrees);
  const humidity = Number(weatherPayload.relativeHumidity);
  if (!Number.isFinite(tempDegrees) || !Number.isFinite(humidity)) {
    return null;
  }

  const iconBase = typeof condObj?.iconBaseUri === 'string' && condObj.iconBaseUri.startsWith('https://')
    ? `${condObj.iconBaseUri}.svg`
    : null;

  return {
    weather: {
      locationName: meta.locationName,
      formattedAddress: meta.formattedAddress,
      coordinates: { latitude: meta.latitude, longitude: meta.longitude },
      temperature: {
        degrees: tempDegrees,
        unit: tempObj?.unit === 'FAHRENHEIT' ? 'FAHRENHEIT' : 'CELSIUS',
      },
      feelsLike:
        typeof feelsObj?.degrees === 'number'
          ? {
              degrees: feelsObj.degrees,
              unit: feelsObj.unit === 'FAHRENHEIT' ? 'FAHRENHEIT' : 'CELSIUS',
            }
          : null,
      relativeHumidity: Math.round(humidity),
      conditionText: String(condObj?.description?.text || 'Current conditions'),
      conditionType: String(condObj?.type || 'UNKNOWN'),
      iconUrl: iconBase,
      windSpeed:
        typeof windObj?.speed?.value === 'number'
          ? {
              value: windObj.speed.value,
              unit: String(windObj.speed.unit || ''),
            }
          : null,
      currentTime: typeof weatherPayload.currentTime === 'string' ? weatherPayload.currentTime : null,
      isDaytime: typeof weatherPayload.isDaytime === 'boolean' ? weatherPayload.isDaytime : null,
    },
  };
}

export function createApiApp() {
  const app = express();
  const weatherCache = new TtlCache<FormattedWeatherResponse>();
  const planCache = new TtlCache<Record<string, unknown>>();
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    next();
  });

  app.use('/api', (req, res, next) => {
    if (process.env.VITEST || req.path === '/health') {
      next();
      return;
    }
    const clientIp = req.ip || 'local';
    const now = Date.now();
    const bucket = rateBuckets.get(clientIp);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(clientIp, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    if (bucket.count >= 60) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
      mapsConfigured: Boolean(getMapsApiKey()),
    });
  });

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

    if (addressParam.length > 120) {
      res.status(400).json({ error: 'City or address query must be 120 characters or fewer.' });
      return;
    }

    try {
      const hasCoords = Number.isFinite(latParam) && Number.isFinite(lngParam);
      if (hasCoords && (latParam < -90 || latParam > 90 || lngParam < -180 || lngParam > 180)) {
        res.status(400).json({ error: 'Coordinates are out of valid latitude/longitude bounds.' });
        return;
      }

      const targetAddress = addressParam || 'New Delhi';
      const cacheKey = hasCoords
        ? `coords:${latParam.toFixed(3)},${lngParam.toFixed(3)}:${unitsSystem}`
        : `addr:${targetAddress.toLowerCase()}:${unitsSystem}`;

      const cachedWeather = weatherCache.get(cacheKey);
      if (cachedWeather) {
        res.setHeader('X-Cache', 'HIT');
        res.json(cachedWeather);
        return;
      }

      let latitude: number;
      let longitude: number;
      let locationName: string;
      let formattedAddress: string;
      let weatherPayload: Record<string, unknown> | null;

      if (hasCoords) {
        latitude = latParam;
        longitude = lngParam;

        const weatherUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
        weatherUrl.searchParams.set('key', mapsApiKey);
        weatherUrl.searchParams.set('location.latitude', String(latitude));
        weatherUrl.searchParams.set('location.longitude', String(longitude));
        weatherUrl.searchParams.set('unitsSystem', unitsSystem);

        const [weatherRes, revGeo] = await Promise.all([
          fetchWithTimeout(weatherUrl.toString(), {
            method: 'GET',
            headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
          }),
          geocodeReverse(latitude, longitude, mapsApiKey),
        ]);

        weatherPayload = (await weatherRes.json().catch(() => null)) as Record<string, unknown> | null;
        if (isGmpQuotaError(weatherRes.status, weatherPayload) || revGeo.quotaExceeded) {
          res.status(429).json({ error: 'Google Maps Platform quota exceeded.', quotaExceeded: true });
          return;
        }
        if (!weatherRes.ok || !weatherPayload) {
          const errObj = weatherPayload?.error as { message?: string } | undefined;
          res.status(weatherRes.status >= 400 ? weatherRes.status : 502).json({
            error: errObj?.message || `Weather API request failed (${weatherRes.status}).`,
          });
          return;
        }

        locationName = revGeo.locationName;
        formattedAddress = revGeo.formattedAddress;
      } else {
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

        const weatherRes = await fetchWithTimeout(weatherUrl.toString(), {
          method: 'GET',
          headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
        });
        weatherPayload = (await weatherRes.json().catch(() => null)) as Record<string, unknown> | null;
        if (isGmpQuotaError(weatherRes.status, weatherPayload)) {
          res.status(429).json({ error: 'Google Maps Platform quota exceeded.', quotaExceeded: true });
          return;
        }
        if (!weatherRes.ok || !weatherPayload) {
          const errObj = weatherPayload?.error as { message?: string } | undefined;
          res.status(weatherRes.status >= 400 ? weatherRes.status : 502).json({
            error: errObj?.message || `Weather API request failed (${weatherRes.status}).`,
          });
          return;
        }
      }

      const formatted = buildWeatherResponse(weatherPayload, {
        latitude,
        longitude,
        locationName,
        formattedAddress,
      });
      if (!formatted) {
        res.status(502).json({ error: 'Weather API returned incomplete temperature or humidity readings.' });
        return;
      }

      weatherCache.set(cacheKey, formatted);
      res.setHeader('X-Cache', 'MISS');
      res.json(formatted);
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
    const aqi = Math.round(Number(body.aqi));
    if (!Number.isFinite(aqi) || aqi < 0 || aqi > 999) {
      res.status(400).json({ error: 'Invalid AQI value provided.' });
      return;
    }

    const rawLocation = String(body.location ?? 'main_road_apartment');
    const rawSetup = String(body.setup ?? 'hepa_purifier');
    const rawMode = String(body.mode ?? 'routine');

    const location = rawLocation in LOCATION_LABELS ? rawLocation : 'main_road_apartment';
    const setup = rawSetup in SETUP_LABELS ? rawSetup : 'hepa_purifier';
    const mode = rawMode in MODE_LABELS ? rawMode : 'routine';

    const rawProfiles = body.profiles && typeof body.profiles === 'object' ? (body.profiles as Record<string, unknown>) : {};
    const activeProfiles = VALID_PROFILE_KEYS.filter((key) => Boolean(rawProfiles[key])).sort();

    const planCacheKey = `${aqi}|${location}|${setup}|${mode}|${activeProfiles.join(',')}`;
    const cachedPlan = planCache.get(planCacheKey);
    if (cachedPlan) {
      res.setHeader('X-Cache', 'HIT');
      res.json({ plan: cachedPlan });
      return;
    }

    const userPrompt = `Generate a tailored winter air quality action plan for this exact user scenario:
- User-reported local AQI: ${aqi} (${getAqiLabel(aqi)})
- Location & Housing Setting: ${LOCATION_LABELS[location as keyof typeof LOCATION_LABELS]}
- Purification & Equipment Setup: ${SETUP_LABELS[setup as keyof typeof SETUP_LABELS]}
- Vulnerable Household / Group Members: ${activeProfiles.length > 0 ? activeProfiles.join(', ') : 'General adult household'}
- Primary Strategic Goal: ${MODE_LABELS[mode as keyof typeof MODE_LABELS]}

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

      const finalPlan = {
        ...parsed,
        sourceLabel: 'Gemini Live (gemini-4-hydrogen)',
      };
      planCache.set(planCacheKey, finalPlan);
      res.setHeader('X-Cache', 'MISS');
      res.json({ plan: finalPlan });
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
