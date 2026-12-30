import { auth } from '../lib/firebase';
import {
  IrrigationDecisionResult,
  LanguageCode,
  RegisteredDevice,
  WeatherData,
} from '../types';

const DEFAULT_TIMEOUT_MS = 15_000;
const AI_TIMEOUT_MS = 35_000;
const DEMO_SESSION_STORAGE_KEY = 'agrismart_demo_session_v1';

interface StoredDemoSession {
  token: string;
  sandboxId: string;
  expiresAtMs: number;
}

let inMemoryDemoSession: StoredDemoSession | null = null;
let demoSessionPromise: Promise<StoredDemoSession> | null = null;

function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!configured) return '';

  // Never allow a public HTTPS client (e.g. Android phone on mobile data) to call localhost
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isClientPublic = host !== 'localhost' && host !== '127.0.0.1';
    if (isClientPublic && /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/i.test(configured)) {
      return '';
    }
  }
  return configured;
}

export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

function readStoredDemoSession(): StoredDemoSession | null {
  const now = Date.now();
  // Require at least 60 seconds remaining before expiry
  if (inMemoryDemoSession && inMemoryDemoSession.expiresAtMs - now > 60_000) {
    return inMemoryDemoSession;
  }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredDemoSession;
        if (
          typeof parsed?.token === 'string' &&
          typeof parsed?.sandboxId === 'string' &&
          typeof parsed?.expiresAtMs === 'number' &&
          parsed.expiresAtMs - now > 60_000
        ) {
          inMemoryDemoSession = parsed;
          return parsed;
        }
      }
    }
  } catch {
    // sessionStorage unavailable (e.g. private mode or restricted iframe); fall back to in-memory
  }
  return null;
}

function writeStoredDemoSession(session: StoredDemoSession): void {
  inMemoryDemoSession = session;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage write errors
  }
}

export function clearDemoSession(): void {
  inMemoryDemoSession = null;
  demoSessionPromise = null;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors
  }
}

export async function getOrCreateDemoSession(forceRefresh = false): Promise<StoredDemoSession> {
  if (!forceRefresh) {
    const existing = readStoredDemoSession();
    if (existing) return existing;
  } else {
    clearDemoSession();
  }

  if (!demoSessionPromise) {
    demoSessionPromise = apiFetchJson<{ token: string; sandboxId: string; expiresAt: string }>(
      '/api/demo/session',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      DEFAULT_TIMEOUT_MS,
      'Failed to start demo session.'
    )
      .then((res) => {
        const parsedExp = Date.parse(res.expiresAt);
        const session: StoredDemoSession = {
          token: res.token,
          sandboxId: res.sandboxId,
          expiresAtMs: Number.isFinite(parsedExp) ? parsedExp : Date.now() + 2 * 60 * 60 * 1000,
        };
        writeStoredDemoSession(session);
        return session;
      })
      .finally(() => {
        demoSessionPromise = null;
      });
  }

  return demoSessionPromise;
}

async function getAuthHeaders(isDemoSandbox: boolean, forceRefreshDemo = false): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (isDemoSandbox) {
    const session = await getOrCreateDemoSession(forceRefreshDemo);
    headers['X-Demo-Session'] = session.token;
    return headers;
  }
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

class ApiHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

async function apiFetchJson<T = any>(
  path: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fallbackError = 'Request failed. Please check your internet connection and try again.'
): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('You appear to be offline. Please check your mobile data or Wi-Fi connection.');
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(resolveApiUrl(path), {
      ...options,
      signal: controller.signal,
    });

    const rawText = await res.text();
    let data: any = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        if (!res.ok) {
          throw new ApiHttpError(
            res.status >= 500
              ? `Server is temporarily unavailable (HTTP ${res.status}). Please try again shortly.`
              : `Unexpected server response (HTTP ${res.status}).`,
            res.status
          );
        }
        throw new Error('Server returned an unexpected response format. Please refresh and try again.');
      }
    }

    if (!res.ok) {
      const detailsMsg = Array.isArray(data?.details) ? data.details.join(' ') : '';
      throw new ApiHttpError(
        detailsMsg || data?.error || `${fallbackError} (HTTP ${res.status})`,
        res.status
      );
    }

    return data as T;
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error(
        'The request timed out on your current network. Please check your connection and retry.'
      );
    }
    if (err instanceof TypeError && /fetch|network/i.test(err.message)) {
      throw new Error(
        'Unable to reach the AgriSmart AI server. Check your mobile data or Wi-Fi connection.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

async function authedApiFetchJson<T = any>(
  isDemoSandbox: boolean,
  path: string,
  options: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> },
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fallbackError = 'Request failed.'
): Promise<T> {
  const headers = await getAuthHeaders(isDemoSandbox, false);
  try {
    return await apiFetchJson<T>(
      path,
      { ...options, headers: { ...headers, ...(options.headers || {}) } },
      timeoutMs,
      fallbackError
    );
  } catch (err: any) {
    // If a signed demo session expired or server restarted with a new per-boot secret, refresh once
    if (isDemoSandbox && err instanceof ApiHttpError && err.status === 401) {
      const refreshedHeaders = await getAuthHeaders(true, true);
      return apiFetchJson<T>(
        path,
        { ...options, headers: { ...refreshedHeaders, ...(options.headers || {}) } },
        timeoutMs,
        fallbackError
      );
    }
    throw err;
  }
}

export interface WeatherQuery {
  location?: string;
  lat?: number;
  lon?: number;
  label?: string;
}

function asFiniteNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function normalizeOpenMeteoForecastClient(
  weatherJson: any,
  lat: number,
  lon: number,
  locationName: string
): WeatherData {
  const dailyDates: string[] = Array.isArray(weatherJson?.daily?.time) ? weatherJson.daily.time : [];
  if (dailyDates.length === 0) {
    throw new Error('Open-Meteo returned an empty forecast response.');
  }

  const hTimes: string[] = Array.isArray(weatherJson?.hourly?.time) ? weatherJson.hourly.time : [];
  const d01: unknown[] = Array.isArray(weatherJson?.hourly?.soil_moisture_0_to_1cm)
    ? weatherJson.hourly.soil_moisture_0_to_1cm
    : [];
  const d39: unknown[] = Array.isArray(weatherJson?.hourly?.soil_moisture_3_to_9cm)
    ? weatherJson.hourly.soil_moisture_3_to_9cm
    : [];
  const d927: unknown[] = Array.isArray(weatherJson?.hourly?.soil_moisture_9_to_27cm)
    ? weatherJson.hourly.soil_moisture_9_to_27cm
    : [];

  const buckets = new Map<string, { a: number[]; b: number[]; c: number[] }>();
  for (let i = 0; i < hTimes.length; i += 1) {
    const t = hTimes[i];
    if (typeof t !== 'string' || t.length < 10) continue;
    const dateKey = t.slice(0, 10);
    let bucket = buckets.get(dateKey);
    if (!bucket) {
      bucket = { a: [], b: [], c: [] };
      buckets.set(dateKey, bucket);
    }
    const v01 = asFiniteNumberOrNull(d01[i]);
    const v39 = asFiniteNumberOrNull(d39[i]);
    const v927 = asFiniteNumberOrNull(d927[i]);
    if (v01 !== null) bucket.a.push(v01);
    if (v39 !== null) bucket.b.push(v39);
    if (v927 !== null) bucket.c.push(v927);
  }

  const avgOrNull = (arr: number[]): number | null =>
    arr.length > 0 ? Number((arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(3)) : null;

  const currentTime = typeof weatherJson?.current?.time === 'string' ? weatherJson.current.time : '';
  const hourPrefix = currentTime.slice(0, 13);
  let targetIdx = hourPrefix
    ? hTimes.findIndex((t) => typeof t === 'string' && t.slice(0, 13) === hourPrefix)
    : -1;
  if (targetIdx < 0) targetIdx = 0;

  const pickAt = (arr: unknown[]): number | null => {
    for (let i = targetIdx; i >= Math.max(0, targetIdx - 6); i -= 1) {
      const v = asFiniteNumberOrNull(arr[i]);
      if (v !== null) return v;
    }
    return null;
  };

  return {
    source: 'OPEN_METEO_LIVE',
    locationName,
    latitude: asFiniteNumberOrNull(weatherJson.latitude) ?? lat,
    longitude: asFiniteNumberOrNull(weatherJson.longitude) ?? lon,
    timezone: typeof weatherJson.timezone === 'string' ? weatherJson.timezone : undefined,
    fetchedAt: new Date().toISOString(),
    current: {
      temperatureC: asFiniteNumberOrNull(weatherJson.current?.temperature_2m),
      humidityPct: asFiniteNumberOrNull(weatherJson.current?.relative_humidity_2m),
      precipitationMm: asFiniteNumberOrNull(weatherJson.current?.precipitation),
      precipitationProbabilityPct:
        asFiniteNumberOrNull(weatherJson.current?.precipitation_probability) ??
        asFiniteNumberOrNull(weatherJson.daily?.precipitation_probability_max?.[0]),
      windSpeedKmh: asFiniteNumberOrNull(weatherJson.current?.wind_speed_10m),
      weatherCode: asFiniteNumberOrNull(weatherJson.current?.weather_code),
    },
    soilMoisture: {
      time: hTimes[targetIdx] ?? null,
      depth0to1cm: pickAt(d01),
      depth3to9cm: pickAt(d39),
      depth9to27cm: pickAt(d927),
    },
    daily: dailyDates.map((date: string, idx: number) => {
      const b = buckets.get(date);
      return {
        date,
        weatherCode: asFiniteNumberOrNull(weatherJson.daily.weather_code?.[idx]),
        tempMax: asFiniteNumberOrNull(weatherJson.daily.temperature_2m_max?.[idx]),
        tempMin: asFiniteNumberOrNull(weatherJson.daily.temperature_2m_min?.[idx]),
        precipitationSumMm: asFiniteNumberOrNull(weatherJson.daily.precipitation_sum?.[idx]),
        precipitationProbabilityMax: asFiniteNumberOrNull(
          weatherJson.daily.precipitation_probability_max?.[idx]
        ),
        et0Mm: asFiniteNumberOrNull(weatherJson.daily.et0_fao_evapotranspiration?.[idx]),
        windSpeedMaxKmh: asFiniteNumberOrNull(weatherJson.daily.wind_speed_10m_max?.[idx]),
        soilMoisture0to1cm: b ? avgOrNull(b.a) : null,
        soilMoisture3to9cm: b ? avgOrNull(b.b) : null,
        soilMoisture9to27cm: b ? avgOrNull(b.c) : null,
      };
    }),
  };
}

async function fetchDirectOpenMeteoWeather(query: WeatherQuery): Promise<WeatherData> {
  let lat = query.lat;
  let lon = query.lon;
  let label = query.label?.trim() || query.location?.trim() || '';

  if (lat === undefined || lon === undefined) {
    const searchName = (query.location || '').split(',')[0].trim();
    if (!searchName) {
      throw new Error('Please enter a village, town, or city name.');
    }
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchName)}&count=1&language=en&format=json`,
      { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) }
    );
    const geoJson = await geoRes.json();
    if (geoJson?.error === true) {
      throw new Error(geoJson.reason || 'Open-Meteo geocoding request failed.');
    }
    if (!Array.isArray(geoJson?.results) || geoJson.results.length === 0) {
      throw new Error(`No location found matching "${searchName}".`);
    }
    const hit = geoJson.results[0];
    lat = hit.latitude;
    lon = hit.longitude;
    label = [hit.name, hit.admin1, hit.country].filter(Boolean).join(', ');
  } else if (!label) {
    label = `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`;
  }

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,wind_speed_10m_max` +
    `&hourly=soil_moisture_0_to_1cm,soil_moisture_3_to_9cm,soil_moisture_9_to_27cm` +
    `&timezone=auto&forecast_days=7`;

  const res = await fetch(forecastUrl, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(12_000),
  });
  const json = await res.json();
  if (json?.error === true) {
    throw new Error(json.reason || 'Open-Meteo forecast request failed.');
  }
  if (!res.ok) {
    throw new Error(`Open-Meteo forecast failed (HTTP ${res.status}).`);
  }
  return normalizeOpenMeteoForecastClient(json, lat!, lon!, label);
}

export async function searchLocations(
  name: string,
  count = 6
): Promise<Array<{
  id?: number;
  name: string;
  admin1?: string;
  admin2?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  elevation: number | null;
  timezone?: string;
}>> {
  const trimmed = name.trim();
  if (trimmed.length < 2) return [];

  try {
    const data = await apiFetchJson<{ results?: any[] }>(
      `/api/weather/geocode?name=${encodeURIComponent(trimmed)}&count=${count}`,
      { method: 'GET' },
      10_000,
      'Location search failed.'
    );
    return Array.isArray(data?.results) ? data.results : [];
  } catch (err) {
    if (err instanceof ApiHttpError && err.status === 429) {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=${count}&language=en&format=json`,
        { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) }
      );
      const geoJson = await geoRes.json();
      if (geoJson?.error === true) {
        throw new Error(geoJson.reason || 'Open-Meteo geocoding rate limit reached.');
      }
      if (!geoRes.ok) {
        throw new Error(`Location search failed (HTTP ${geoRes.status}).`);
      }
      return Array.isArray(geoJson?.results)
        ? geoJson.results.map((r: any) => ({
            id: typeof r.id === 'number' ? r.id : undefined,
            name: r.name,
            admin1: r.admin1,
            admin2: r.admin2,
            country: r.country,
            countryCode: r.country_code,
            latitude: r.latitude,
            longitude: r.longitude,
            elevation: asFiniteNumberOrNull(r.elevation),
            timezone: r.timezone,
          }))
        : [];
    }
    throw err;
  }
}

export async function fetchWeatherForLocation(input: string | WeatherQuery): Promise<WeatherData> {
  const query: WeatherQuery = typeof input === 'string' ? { location: input } : input;
  const params = new URLSearchParams();
  if (typeof query.lat === 'number' && typeof query.lon === 'number') {
    params.set('lat', String(query.lat));
    params.set('lon', String(query.lon));
    if (query.label) params.set('name', query.label);
  } else if (query.location) {
    params.set('location', query.location);
  }

  try {
    return await apiFetchJson<WeatherData>(
      `/api/weather?${params.toString()}`,
      { method: 'GET' },
      12_000,
      'Weather API request failed.'
    );
  } catch (err) {
    // If the shared server IP hit Open-Meteo's per-IP daily quota, retry directly from the user's browser
    // for genuine live Open-Meteo data (never fabricated values).
    if (err instanceof ApiHttpError && err.status === 429) {
      return fetchDirectOpenMeteoWeather(query);
    }
    throw err;
  }
}

export async function fetchAiDecisionExplanation(params: {
  isDemoSandbox: boolean;
  decision: IrrigationDecisionResult;
  language: LanguageCode;
  field: Record<string, unknown>;
  sensor: Record<string, unknown>;
  weather: Record<string, unknown> | null;
}): Promise<{ explanation: string; model: string }> {
  return authedApiFetchJson<{ explanation: string; model: string }>(
    params.isDemoSandbox,
    '/api/ai/explain',
    {
      method: 'POST',
      body: JSON.stringify({
        decision: params.decision,
        language: params.language,
        field: params.field,
        sensor: params.sensor,
        weather: params.weather,
      }),
    },
    AI_TIMEOUT_MS,
    'AI explanation service failed.'
  );
}

export async function sendAgriAssistantMessage(params: {
  isDemoSandbox: boolean;
  message: string;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  language: LanguageCode;
  farmContext: Record<string, unknown> | null;
}): Promise<{ reply: string }> {
  return authedApiFetchJson<{ reply: string }>(
    params.isDemoSandbox,
    '/api/ai/chat',
    {
      method: 'POST',
      body: JSON.stringify({
        message: params.message,
        history: params.history,
        language: params.language,
        farmContext: params.farmContext,
      }),
    },
    AI_TIMEOUT_MS,
    'Krishi Mitra request failed.'
  );
}

export async function registerEsp32Device(
  isDemoSandbox: boolean,
  payload: {
    deviceName: string;
    farmId: string;
    fieldId: string;
    hardwareModel: string;
    firmwareVersion: string;
    pollingIntervalSec: number;
    heartbeatTimeoutSec: number;
    targetMoistureMin: number;
    targetMoistureMax: number;
  }
) {
  return authedApiFetchJson<{
    device: RegisteredDevice;
    credentials: { deviceId: string; deviceToken: string; tokenPrefix: string };
    notice: string;
  }>(
    isDemoSandbox,
    '/api/iot/devices/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    DEFAULT_TIMEOUT_MS,
    'Failed to register ESP32 device.'
  );
}

export async function fetchServerDevices(isDemoSandbox: boolean): Promise<RegisteredDevice[]> {
  const data = await authedApiFetchJson<{ devices?: RegisteredDevice[] }>(
    isDemoSandbox,
    '/api/iot/devices',
    { method: 'GET' },
    DEFAULT_TIMEOUT_MS,
    'Failed to load devices.'
  );
  return data.devices || [];
}

export async function deleteServerDevice(isDemoSandbox: boolean, deviceId: string): Promise<void> {
  try {
    await authedApiFetchJson(
      isDemoSandbox,
      `/api/iot/devices/${encodeURIComponent(deviceId)}`,
      { method: 'DELETE' },
      DEFAULT_TIMEOUT_MS,
      'Failed to delete device.'
    );
  } catch (err: any) {
    if (err instanceof ApiHttpError && err.status === 404) {
      return;
    }
    throw err;
  }
}

export async function rotateServerDeviceToken(isDemoSandbox: boolean, deviceId: string) {
  return authedApiFetchJson<{ deviceId: string; deviceToken: string; tokenPrefix: string }>(
    isDemoSandbox,
    `/api/iot/devices/${encodeURIComponent(deviceId)}/rotate-token`,
    { method: 'POST' },
    DEFAULT_TIMEOUT_MS,
    'Failed to rotate device token.'
  );
}

export async function updateServerDeviceConfig(
  isDemoSandbox: boolean,
  deviceId: string,
  config: {
    pollingIntervalSec: number;
    heartbeatTimeoutSec: number;
    moistureCalibrationDry: number;
    moistureCalibrationWet: number;
    autoControlEnabled: boolean;
  }
) {
  return authedApiFetchJson(
    isDemoSandbox,
    `/api/iot/devices/${encodeURIComponent(deviceId)}/config`,
    {
      method: 'PUT',
      body: JSON.stringify(config),
    },
    DEFAULT_TIMEOUT_MS,
    'Failed to update device config.'
  );
}

export async function sendTestEsp32Reading(params: {
  deviceId: string;
  deviceToken: string;
  soilMoisture: number;
  soilTemperature: number;
  airTemperature: number;
  airHumidity: number;
  waterTankLevel: number;
  waterFlowRate: number;
  sensors: {
    soilSensorOk: boolean;
    dhtSensorOk: boolean;
    tankSensorOk: boolean;
    flowSensorOk: boolean;
  };
}) {
  return apiFetchJson(
    '/api/iot/sensors',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Id': params.deviceId,
        Authorization: `Bearer ${params.deviceToken}`,
      },
      body: JSON.stringify({
        deviceId: params.deviceId,
        soilMoisture: params.sensors.soilSensorOk ? params.soilMoisture : null,
        soilTemperature: params.soilTemperature,
        airTemperature: params.sensors.dhtSensorOk ? params.airTemperature : null,
        airHumidity: params.sensors.dhtSensorOk ? params.airHumidity : null,
        waterTankLevel: params.sensors.tankSensorOk ? params.waterTankLevel : null,
        waterFlowRate: params.sensors.flowSensorOk ? params.waterFlowRate : 0,
        sensors: params.sensors,
        deviceTimestamp: new Date().toISOString(),
      }),
    },
    DEFAULT_TIMEOUT_MS,
    'Sensor submission rejected.'
  );
}

export async function sendTestEsp32Heartbeat(params: {
  deviceId: string;
  deviceToken: string;
  wifiRssi: number;
  ipAddress: string;
  uptimeSec: number;
}) {
  return apiFetchJson(
    '/api/iot/heartbeat',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Id': params.deviceId,
        Authorization: `Bearer ${params.deviceToken}`,
      },
      body: JSON.stringify({
        deviceId: params.deviceId,
        wifiRssi: params.wifiRssi,
        ipAddress: params.ipAddress,
        uptimeSec: params.uptimeSec,
        firmwareVersion: '1.2.0',
        sensors: {
          soilSensorOk: true,
          dhtSensorOk: true,
          tankSensorOk: true,
          flowSensorOk: false,
        },
      }),
    },
    DEFAULT_TIMEOUT_MS,
    'Heartbeat failed.'
  );
}

export async function submitValidatedIrrigationCommand(
  isDemoSandbox: boolean,
  payload: {
    farmId: string;
    fieldId: string;
    deviceId?: string;
    action: 'START_PUMP' | 'STOP_PUMP';
    mode: 'MANUAL' | 'AUTOMATIC';
    targetType: 'SIMULATED_PUMP' | 'FUTURE_ESP32_RELAY';
    durationMinutes: number;
    targetMoistureMax: number;
    language?: LanguageCode;
    sensorSnapshot: {
      soilMoisture: number;
      waterTankLevel: number;
      rainfallProbability: number;
      sensorFault: boolean;
      isStale: boolean;
      offline: boolean;
    };
  }
) {
  return authedApiFetchJson(
    isDemoSandbox,
    '/api/iot/irrigation/command',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    DEFAULT_TIMEOUT_MS,
    'Irrigation command rejected by safety validation.'
  );
}

export async function fetchIotDocs() {
  return apiFetchJson('/api/iot/docs', { method: 'GET' }, DEFAULT_TIMEOUT_MS, 'Failed to load IoT API docs.');
}
