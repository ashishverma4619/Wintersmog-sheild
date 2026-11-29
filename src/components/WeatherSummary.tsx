import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CloudSun,
  Droplets,
  LocateFixed,
  RefreshCw,
  Search,
  Thermometer,
} from 'lucide-react';
import type { WeatherSummaryData, WeatherUnitSystem } from '../types/smog';

type QueryTarget =
  | { kind: 'address'; address: string }
  | { kind: 'coords'; lat: number; lng: number };

const DEFAULT_CITY = 'New Delhi';

export function WeatherSummary() {
  const [units, setUnits] = useState<WeatherUnitSystem>('METRIC');
  const [target, setTarget] = useState<QueryTarget>({ kind: 'address', address: DEFAULT_CITY });
  const [cityInput, setCityInput] = useState<string>('');
  const [showCitySearch, setShowCitySearch] = useState<boolean>(false);
  const [weather, setWeather] = useState<WeatherSummaryData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [locating, setLocating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [iconFailed, setIconFailed] = useState<boolean>(false);

  const fetchWeather = useCallback(
    async (queryTarget: QueryTarget, unitSystem: WeatherUnitSystem) => {
      setLoading(true);
      setError(null);
      setIconFailed(false);

      try {
        const params = new URLSearchParams({ units: unitSystem });
        if (queryTarget.kind === 'coords') {
          params.set('lat', String(queryTarget.lat));
          params.set('lng', String(queryTarget.lng));
        } else {
          params.set('address', queryTarget.address);
        }

        const res = await fetch(`/api/weather?${params.toString()}`);
        const payload = await res.json().catch(() => null);

        // Tier 2 Demo Key Quota Defense: check 429 or explicit quotaExceeded flag
        if (res.status === 429 || payload?.quotaExceeded) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setError('Weather quota reached.');
          return;
        }

        if (!res.ok || !payload?.weather) {
          setError(payload?.error || 'Unable to load local weather.');
          return;
        }

        setWeather(payload.weather as WeatherSummaryData);
      } catch {
        setError('Network error loading weather.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchWeather(target, units);
  }, [fetchWeather, target, units]);

  const handleToggleUnits = () => {
    setUnits((prev) => (prev === 'METRIC' ? 'IMPERIAL' : 'METRIC'));
  };

  const handleCitySubmit = () => {
    const trimmed = cityInput.trim();
    if (!trimmed) return;
    setTarget({ kind: 'address', address: trimmed });
    setShowCitySearch(false);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setShowCitySearch(false);
        setTarget({
          kind: 'coords',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setError('Location permission denied. Search a city instead.');
        } else {
          setError('Could not determine location. Search a city instead.');
        }
        setShowCitySearch(true);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  };

  const tempUnitSymbol = weather?.temperature.unit === 'FAHRENHEIT' ? '°F' : '°C';
  const tempDisplay =
    weather && Number.isFinite(weather.temperature.degrees)
      ? `${weather.temperature.degrees.toFixed(1)}${tempUnitSymbol}`
      : '--';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 flex flex-col justify-between gap-2 min-w-0">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-1">
        <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1 min-w-0 truncate">
          {weather?.iconUrl && !iconFailed ? (
            <img
              src={weather.iconUrl}
              alt={weather.conditionText}
              referrerPolicy="no-referrer"
              onError={() => setIconFailed(true)}
              className="w-3.5 h-3.5 shrink-0"
            />
          ) : (
            <CloudSun className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          )}
          <span className="truncate">Local Weather</span>
        </span>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleUnits}
            title={`Switch to ${units === 'METRIC' ? 'Fahrenheit' : 'Celsius'}`}
            className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-slate-600 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 transition cursor-pointer"
          >
            {units === 'METRIC' ? '°C' : '°F'}
          </button>
          <button
            type="button"
            onClick={() => setShowCitySearch((v) => !v)}
            title="Change city"
            aria-label="Search city for weather"
            className={`p-1 rounded transition cursor-pointer ${
              showCitySearch
                ? 'bg-white text-emerald-700 border border-slate-200'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white'
            }`}
          >
            <Search className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locating || loading}
            title="Use my current location"
            aria-label="Use my current location for weather"
            className="p-1 rounded text-slate-500 hover:text-emerald-700 hover:bg-white transition cursor-pointer disabled:opacity-50"
          >
            <LocateFixed className={`w-3 h-3 ${locating ? 'animate-pulse text-emerald-600' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => void fetchWeather(target, units)}
            disabled={loading}
            title="Refresh weather"
            aria-label="Refresh real-time weather"
            className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-white transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Inline City Lookup */}
      {showCitySearch && (
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCitySubmit();
              }
            }}
            placeholder="City (e.g. Chicago)"
            aria-label="City name for weather"
            className="w-full min-w-0 bg-white border border-slate-300 rounded-md px-2 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-emerald-600"
          />
          <button
            type="button"
            onClick={handleCitySubmit}
            className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold shrink-0 cursor-pointer transition"
          >
            Go
          </button>
        </div>
      )}

      {/* Weather Readout: Loading / Error / Data */}
      {loading && !weather ? (
        <div className="space-y-1.5 py-0.5" aria-busy="true" aria-label="Loading local weather">
          <div className="flex items-center gap-2">
            <div className="h-5 w-14 rounded bg-slate-200 animate-pulse" />
            <div className="h-5 w-11 rounded bg-slate-200 animate-pulse" />
          </div>
          <div className="h-3 w-24 rounded bg-slate-200/80 animate-pulse" />
        </div>
      ) : error ? (
        <div className="space-y-1">
          <div className="flex items-start gap-1 text-[11px] text-rose-700 leading-snug">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="line-clamp-2">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchWeather(target, units)}
            className="text-[10px] font-semibold text-emerald-700 hover:text-emerald-800 underline cursor-pointer"
          >
            Retry lookup
          </button>
        </div>
      ) : weather ? (
        <div className={`space-y-1 transition-opacity duration-150 ${loading ? 'opacity-60' : 'opacity-100'}`}>
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-center gap-1 min-w-0" title="Local Temperature">
              <Thermometer className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="text-sm font-bold font-mono tabular-nums text-slate-900 whitespace-nowrap">
                {tempDisplay}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0" title="Relative Humidity">
              <Droplets className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
              <span className="text-sm font-bold font-mono tabular-nums text-slate-900 whitespace-nowrap">
                {weather.relativeHumidity}%
              </span>
            </div>
          </div>

          <div
            className="text-[10px] text-slate-500 flex items-center gap-1 truncate"
            title={`${weather.formattedAddress} · ${weather.conditionText}`}
          >
            <span className="font-medium text-slate-700 truncate">{weather.locationName}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{weather.conditionText}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
