import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CloudRain,
  Crosshair,
  Droplets,
  ExternalLink,
  Info,
  Layers,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Thermometer,
  Wind,
} from 'lucide-react';
import { CROP_OPTIONS, GROWTH_STAGES } from '../../data/cropProfiles';
import {
  cropLabel,
  formatDate,
  formatNum,
  formatTemperature,
  formatTime,
  stageLabel,
  t,
  weatherCodeLabel,
} from '../../data/translations';
import { searchLocations, WeatherQuery } from '../../services/api';
import {
  areaToSquareMeters,
  calculateDailyWaterRequirement,
  EFFECTIVE_RAINFALL_FACTOR,
  EFFECTIVE_RAINFALL_MIN_MM,
  getCropKc,
  IRRIGATION_EFFICIENCY_PRESETS,
} from '../../services/waterRequirement';
import {
  CropType,
  Field,
  GeocodingLocation,
  GrowthStage,
  IrrigationMethod,
  LanguageCode,
  UnitSystem,
  WeatherData,
} from '../../types';

interface WeatherPageProps {
  language: LanguageCode;
  farmLocation: string;
  fields: Field[];
  selectedField: Field | null;
  onSelectField: (fieldId: string) => void;
  weather: WeatherData | null;
  loading: boolean;
  error: string;
  units: UnitSystem;
  onRefreshWeather: (query: string | WeatherQuery) => Promise<void>;
}

function formatVolumetricMoisture(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${(value * 100).toFixed(1)}%`;
}

function formatMoistureRaw(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'No data';
  return `${value.toFixed(3)} m³/m³`;
}

export const WeatherPage: React.FC<WeatherPageProps> = ({
  language,
  farmLocation,
  fields,
  selectedField,
  onSelectField,
  weather,
  loading,
  error,
  units,
  onRefreshWeather,
}) => {
  const isKn = language === 'kn';
  const [searchLoc, setSearchLoc] = useState(farmLocation || '');
  const [geoResults, setGeoResults] = useState<GeocodingLocation[]>([]);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [lastQuery, setLastQuery] = useState<WeatherQuery>({
    location: farmLocation || 'Mysuru, Karnataka',
  });
  const dropdownRef = useRef<HTMLDivElement>(null);

  // FAO-56 calculator inputs (synced from selected field by default, editable for quick checks)
  const [calcCrop, setCalcCrop] = useState<CropType>(selectedField?.cropType || 'Rice');
  const [calcStage, setCalcStage] = useState<GrowthStage>(selectedField?.growthStage || 'Vegetative');
  const [calcArea, setCalcArea] = useState<string>(String(selectedField?.area || 1));
  const [calcAreaUnit, setCalcAreaUnit] = useState<'acres' | 'hectares'>(
    selectedField?.areaUnit || 'acres'
  );
  const [irrMethod, setIrrMethod] = useState<IrrigationMethod>('DRIP');
  const [customEffPct, setCustomEffPct] = useState<string>('90');

  useEffect(() => {
    if (farmLocation && !weather) {
      setSearchLoc(farmLocation);
      setLastQuery({ location: farmLocation });
    }
  }, [farmLocation, weather]);

  useEffect(() => {
    if (selectedField) {
      setCalcCrop(selectedField.cropType);
      setCalcStage(selectedField.growthStage);
      setCalcArea(String(selectedField.area));
      setCalcAreaUnit(selectedField.areaUnit);
    }
  }, [selectedField]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchPlaces = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchLoc.trim();
    if (trimmed.length < 2) {
      setGeoError(
        isKn
          ? 'ಹುಡುಕಲು ಕನಿಷ್ಠ 2 ಅಕ್ಷರಗಳನ್ನು ನಮೂದಿಸಿ.'
          : 'Enter at least 2 characters to search for a village or city.'
      );
      return;
    }
    setGeoError('');
    setGeoLoading(true);
    setShowDropdown(true);
    try {
      const results = await searchLocations(trimmed, 6);
      setGeoResults(results);
      if (results.length === 0) {
        setGeoError(
          isKn
            ? `"${trimmed}" ಗೆ ಯಾವುದೇ ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ. ಸಮೀಪದ ಪಟ್ಟಣವನ್ನು ಪ್ರಯತ್ನಿಸಿ.`
            : `No matching villages or cities found for "${trimmed}".`
        );
      }
    } catch (err: any) {
      setGeoResults([]);
      setGeoError(
        err?.message ||
          (isKn ? 'ಸ್ಥಳ ಹುಡುಕಾಟ ವಿಫಲವಾಗಿದೆ.' : 'Failed to search locations via Open-Meteo.')
      );
    } finally {
      setGeoLoading(false);
    }
  };

  const handlePickLocation = async (place: GeocodingLocation) => {
    const label = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
    setSearchLoc(label);
    setShowDropdown(false);
    setGeoResults([]);
    setGeoError('');
    const query: WeatherQuery = {
      lat: place.latitude,
      lon: place.longitude,
      label,
    };
    setLastQuery(query);
    await onRefreshWeather(query);
  };

  const handleUseMyLocation = () => {
    setGeoError('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError(
        isKn
          ? 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳ (GPS) ಸೌಲಭ್ಯ ಲಭ್ಯವಿಲ್ಲ.'
          : 'Browser geolocation is not supported on this device.'
      );
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const label = isKn
          ? `ನನ್ನ ಸ್ಥಳ (${lat.toFixed(3)}°, ${lon.toFixed(3)}°)`
          : `My Location (${lat.toFixed(3)}°, ${lon.toFixed(3)}°)`;
        setSearchLoc(label);
        setShowDropdown(false);
        const query: WeatherQuery = { lat, lon, label };
        setLastQuery(query);
        setLocatingGps(false);
        void onRefreshWeather(query);
      },
      (geoErr) => {
        setLocatingGps(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setGeoError(
            isKn
              ? 'ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಊರು ಅಥವಾ ನಗರವನ್ನು ಹುಡುಕಿ.'
              : 'Location permission denied. Search for your village or city instead.'
          );
        } else {
          setGeoError(
            isKn
              ? 'ಪ್ರಸ್ತುತ ಸ್ಥಳವನ್ನು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಹೆಸರಿನಿಂದ ಹುಡುಕಿ.'
              : 'Could not determine your GPS coordinates. Please search by place name.'
          );
        }
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 }
    );
  };

  const activeEfficiency = useMemo(() => {
    if (irrMethod === 'CUSTOM') {
      const pct = Number(customEffPct);
      if (Number.isFinite(pct) && pct >= 20 && pct <= 100) return pct / 100;
      return IRRIGATION_EFFICIENCY_PRESETS.DRIP;
    }
    return IRRIGATION_EFFICIENCY_PRESETS[irrMethod];
  }, [customEffPct, irrMethod]);

  const parsedArea = Number(calcArea);
  const fieldAreaSqm = useMemo(
    () => (Number.isFinite(parsedArea) && parsedArea > 0 ? areaToSquareMeters(parsedArea, calcAreaUnit) : 0),
    [calcAreaUnit, parsedArea]
  );

  const kcInfo = useMemo(() => getCropKc(calcCrop, calcStage), [calcCrop, calcStage]);

  const dailyPlan = useMemo(() => {
    if (!weather) return [];
    return weather.daily.map((day) => ({
      day,
      water: calculateDailyWaterRequirement({
        et0Mm: day.et0Mm,
        precipitationMm: day.precipitationSumMm,
        cropType: calcCrop,
        growthStage: calcStage,
        fieldAreaSqm,
        irrigationEfficiency: activeEfficiency,
      }),
    }));
  }, [activeEfficiency, calcCrop, calcStage, fieldAreaSqm, weather]);

  const totals = useMemo(() => {
    let rainSum = 0;
    let rainCount = 0;
    let et0Sum = 0;
    let et0Count = 0;
    let etcSum = 0;
    let etcCount = 0;
    let netSum = 0;
    let netCount = 0;
    let litersSum = 0;
    let litersCount = 0;

    for (const row of dailyPlan) {
      if (row.day.precipitationSumMm !== null) {
        rainSum += row.day.precipitationSumMm;
        rainCount += 1;
      }
      if (row.water.et0Mm !== null) {
        et0Sum += row.water.et0Mm;
        et0Count += 1;
      }
      if (row.water.etcMm !== null) {
        etcSum += row.water.etcMm;
        etcCount += 1;
      }
      if (row.water.netIrrigationMm !== null) {
        netSum += row.water.netIrrigationMm;
        netCount += 1;
      }
      if (row.water.recommendedLiters !== null) {
        litersSum += row.water.recommendedLiters;
        litersCount += 1;
      }
    }

    return {
      rainSum: rainCount > 0 ? rainSum : null,
      et0Sum: et0Count > 0 ? et0Sum : null,
      etcSum: etcCount > 0 ? etcSum : null,
      netSum: netCount > 0 ? netSum : null,
      litersSum: litersCount > 0 ? litersSum : null,
      missingDays: dailyPlan.length - litersCount,
    };
  }, [dailyPlan]);

  const chartData = useMemo(() => {
    if (!weather) return [];
    return weather.daily.map((d) => ({
      day: formatDate(language, d.date + 'T00:00:00', { weekday: 'short' }),
      prob: d.precipitationProbabilityMax,
      rain: d.precipitationSumMm,
    }));
  }, [language, weather]);

  return (
    <div className="space-y-6">
      {/* Header & Location Search */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            {isKn
              ? 'ಹೊಲದ ಹವಾಮಾನ ಮತ್ತು 7-ದಿನದ ನೀರಾವರಿ ಯೋಜನೆ'
              : 'Farm Weather & 7-Day Water Requirement'}
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? 'Open-Meteo ನೇರ ಹವಾಮಾನ, ET₀ ಮತ್ತು ಮಣ್ಣಿನ ತೇವಾಂಶ ಆಧರಿಸಿ FAO-56 ದೈನಂದಿನ ನೀರಿನ ಅಗತ್ಯವನ್ನು ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ.'
              : 'Live Open-Meteo weather, ET₀, and soil moisture combined with FAO-56 crop coefficients for 7-day irrigation planning.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full xl:w-auto">
          <div className="relative flex-1 sm:flex-none" ref={dropdownRef}>
            <form onSubmit={handleSearchPlaces} className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-72">
                <MapPin className="w-4 h-4 text-[#5E7064] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchLoc}
                  onChange={(e) => {
                    setSearchLoc(e.target.value);
                    setGeoError('');
                  }}
                  placeholder={
                    isKn
                      ? 'ಗ್ರಾಮ ಅಥವಾ ನಗರ ಹುಡುಕಿ (ಉದಾ: ಮಂಡ್ಯ)...'
                      : 'Search village or city (e.g. Mandya)...'
                  }
                  className="pl-9 pr-3 py-2 rounded-lg bg-white border border-[#CED9CC] text-sm w-full"
                />
              </div>
              <button
                type="submit"
                disabled={geoLoading || loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-60 shrink-0 cursor-pointer"
              >
                {geoLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                {isKn ? 'ಹುಡುಕಿ' : 'Search'}
              </button>
            </form>

            {showDropdown && (geoLoading || geoResults.length > 0) && (
              <div className="absolute z-20 mt-1.5 w-full sm:w-96 bg-white border border-[#DCE5DA] rounded-xl shadow-lg overflow-hidden">
                {geoLoading ? (
                  <div className="p-3.5 text-xs text-[#5E7064] flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#1E5631]" />
                    {isKn ? 'Open-Meteo ಸ್ಥಳಗಳನ್ನು ಹುಡುಕುತ್ತಿದೆ...' : 'Searching Open-Meteo locations...'}
                  </div>
                ) : (
                  <ul className="divide-y divide-[#EEF2ED] max-h-64 overflow-y-auto">
                    {geoResults.map((place, idx) => {
                      const sub = [place.admin2, place.admin1, place.country]
                        .filter(Boolean)
                        .join(', ');
                      return (
                        <li key={`${place.id ?? idx}-${place.latitude}-${place.longitude}`}>
                          <button
                            type="button"
                            onClick={() => void handlePickLocation(place)}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-[#F6F8F5] transition-colors cursor-pointer"
                          >
                            <p className="text-sm font-medium text-[#142019]">{place.name}</p>
                            <p className="text-xs text-[#5E7064] flex items-center justify-between gap-2">
                              <span>{sub || '—'}</span>
                              <span className="font-mono tabular-nums shrink-0">
                                {place.latitude.toFixed(2)}°, {place.longitude.toFixed(2)}°
                              </span>
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locatingGps || loading}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#CED9CC] text-sm font-medium text-[#142019] hover:bg-[#F2F6F1] disabled:opacity-60 shrink-0 cursor-pointer flex-1 sm:flex-none"
            >
              {locatingGps ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#1E5631]" />
              ) : (
                <Crosshair className="w-4 h-4 text-[#1E5631]" />
              )}
              {isKn ? 'ನನ್ನ ಸ್ಥಳ' : 'Use My Location'}
            </button>
            <button
              type="button"
              onClick={() => void onRefreshWeather(lastQuery)}
              disabled={loading}
              aria-label={isKn ? 'ನವೀಕರಿಸಿ' : 'Refresh weather'}
              className="inline-flex items-center justify-center p-2 rounded-lg bg-white border border-[#CED9CC] text-[#142019] hover:bg-[#F2F6F1] disabled:opacity-60 shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Geolocation / Search Errors */}
      {geoError && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{geoError}</span>
        </div>
      )}

      {/* Forecast API Error (strictly no fake fallback data) */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-red-900">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {isKn ? 'ನೇರ ಹವಾಮಾನ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ' : 'Live Weather API Unavailable'}
              </p>
              <p className="mt-0.5">{error}</p>
              <p className="mt-1 text-red-800">
                {isKn
                  ? 'ಖಚಿತತೆಯನ್ನು ಕಾಪಾಡಲು ಯಾವುದೇ ಊಹಾತ್ಮಕ ಅಥವಾ ಮಾದರಿ ಮೌಲ್ಯಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿಲ್ಲ.'
                  : 'No estimated or mock weather values are shown when Open-Meteo is unavailable.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onRefreshWeather(lastQuery)}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-white border border-red-300 text-xs font-medium text-red-900 hover:bg-red-100 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isKn ? 'ಮರುಪ್ರಯತ್ನಿಸಿ' : 'Retry Live Forecast'}
          </button>
        </div>
      )}

      {/* Initial Loading State */}
      {loading && !weather && (
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-12 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#1E5631] mx-auto mb-3" />
          <p className="text-sm text-[#5E7064]">
            {isKn
              ? `${searchLoc || farmLocation} ಸ್ಥಳದ Open-Meteo 7-ದಿನದ ಮುನ್ಸೂಚನೆ ಪಡೆಯಲಾಗುತ್ತಿದೆ...`
              : `Fetching live 7-day Open-Meteo forecast for ${searchLoc || farmLocation}...`}
          </p>
        </div>
      )}

      {/* Empty State (no weather, not loading, no error) */}
      {!loading && !error && !weather && (
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-10 text-center space-y-3">
          <MapPin className="w-7 h-7 text-[#1E5631] mx-auto" />
          <p className="text-sm text-[#5E7064]">
            {isKn
              ? 'ಮೇಲಿನ ಬಾಕ್ಸ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಗ್ರಾಮ/ನಗರ ಹುಡುಕಿ ಅಥವಾ "ನನ್ನ ಸ್ಥಳ" ಬಟನ್ ಒತ್ತಿ.'
              : 'Search for your village or city above, or tap "Use My Location" to load live weather and crop water needs.'}
          </p>
        </div>
      )}

      {weather && (
        <>
          {/* Current Weather Card */}
          <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-[#EEF2ED]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#142019]">
                  {weather.locationName}
                </h2>
                <p className="text-xs font-mono text-[#5E7064] mt-0.5 tabular-nums">
                  {weather.latitude.toFixed(4)}°, {weather.longitude.toFixed(4)}°
                  {weather.timezone ? ` · ${weather.timezone}` : ''} ·{' '}
                  {t(language, 'last_update')}: {formatTime(language, weather.fetchedAt)}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#1E5631]">
                {isKn ? 'ನೇರ OPEN-METEO ಹವಾಮಾನ' : 'LIVE OPEN-METEO DATA'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-[#F6F8F5]">
                <div className="flex items-center gap-1.5 text-xs text-[#5E7064] mb-1">
                  <Thermometer className="w-4 h-4 text-[#1E5631]" /> {t(language, 'temperature')}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
                  {weather.current.temperatureC !== null
                    ? formatTemperature(language, weather.current.temperatureC, units)
                    : '—'}
                </div>
                <p className="text-xs text-[#5E7064] mt-1">
                  {weatherCodeLabel(language, weather.current.weatherCode)}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#F6F8F5]">
                <div className="flex items-center gap-1.5 text-xs text-[#5E7064] mb-1">
                  <Droplets className="w-4 h-4 text-[#1E5631]" /> {t(language, 'air_humidity')}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
                  {weather.current.humidityPct !== null
                    ? `${Math.round(weather.current.humidityPct)}%`
                    : '—'}
                </div>
                <p className="text-xs text-[#5E7064] mt-1">
                  {isKn ? 'ಹೊಲದ ಮೇಲ್ಮೈ ಗಾಳಿಯ ತೇವಾಂಶ' : 'Surface air humidity'}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#F6F8F5]">
                <div className="flex items-center gap-1.5 text-xs text-[#5E7064] mb-1">
                  <CloudRain className="w-4 h-4 text-[#1E5631]" />{' '}
                  {isKn ? 'ಮಳೆ ಸಾಧ್ಯತೆ' : 'Rain Probability'}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
                  {weather.current.precipitationProbabilityPct !== null
                    ? `${Math.round(weather.current.precipitationProbabilityPct)}%`
                    : '—'}
                </div>
                <p className="text-xs text-[#5E7064] mt-1">
                  {weather.current.precipitationMm !== null
                    ? isKn
                      ? `ಪ್ರಸ್ತುತ ಮಳೆ: ${weather.current.precipitationMm.toFixed(1)} ಮಿ.ಮೀ`
                      : `Current precip: ${weather.current.precipitationMm.toFixed(1)} mm`
                    : isKn
                      ? 'ಪ್ರಸ್ತುತ ಮಳೆ ಮಾಹಿತಿ ಇಲ್ಲ'
                      : 'Current precip: No data'}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#F6F8F5]">
                <div className="flex items-center gap-1.5 text-xs text-[#5E7064] mb-1">
                  <Wind className="w-4 h-4 text-[#1E5631]" /> {isKn ? 'ಗಾಳಿಯ ವೇಗ' : 'Wind Speed'}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
                  {weather.current.windSpeedKmh !== null
                    ? `${weather.current.windSpeedKmh.toFixed(1)} ${isKn ? 'ಕಿ.ಮೀ/ಗಂ' : 'km/h'}`
                    : '—'}
                </div>
                <p className="text-xs text-[#5E7064] mt-1">
                  {isKn ? '10 ಮೀ ಎತ್ತರದ ಗಾಳಿ ವೇಗ' : '10m surface wind'}
                </p>
              </div>
            </div>

            {/* Modelled Hourly Soil Moisture Depths */}
            {weather.soilMoisture && (
              <div className="mt-5 pt-5 border-t border-[#EEF2ED]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-xs font-semibold text-[#2A3D31] flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#1E5631]" />
                    {isKn
                      ? 'Open-Meteo ಮಣ್ಣಿನ ತೇವಾಂಶ (ಉಪಗ್ರಹ/ಮಾದರಿ ಆಳಗಳು)'
                      : 'Open-Meteo Modelled Soil Moisture (Hourly Depths)'}
                  </h3>
                  {weather.soilMoisture.time && (
                    <span className="text-[11px] font-mono text-[#5E7064]">
                      {weather.soilMoisture.time.replace('T', ' ')}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      label: isKn ? 'ಮೇಲ್ಪದರ (0–1 ಸೆಂ.ಮೀ)' : 'Surface (0–1 cm)',
                      val: weather.soilMoisture.depth0to1cm,
                    },
                    {
                      label: isKn ? 'ಮೇಲ್ಮೈ ಬೇರು (3–9 ಸೆಂ.ಮೀ)' : 'Shallow root (3–9 cm)',
                      val: weather.soilMoisture.depth3to9cm,
                    },
                    {
                      label: isKn ? 'ಮುಖ್ಯ ಬೇರು ವಲಯ (9–27 ಸೆಂ.ಮೀ)' : 'Root zone (9–27 cm)',
                      val: weather.soilMoisture.depth9to27cm,
                    },
                  ].map((layer) => (
                    <div
                      key={layer.label}
                      className="px-4 py-3 rounded-lg bg-[#F6F8F5] border border-[#E6EEE5] flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs text-[#5E7064]">{layer.label}</p>
                        <p className="text-[11px] font-mono text-[#6E7F74] mt-0.5 tabular-nums">
                          {formatMoistureRaw(layer.val)}
                        </p>
                      </div>
                      <span className="font-mono text-lg font-semibold text-[#142019] tabular-nums">
                        {formatVolumetricMoisture(layer.val)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 7-Day Water Requirement Calculator & Table */}
          <div className="bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[#142019]">
                  {isKn
                    ? '7-ದಿನದ ಬೆಳೆ ನೀರಿನ ಅಗತ್ಯ (FAO-56)'
                    : '7-Day Crop Water Requirement (FAO-56)'}
                </h2>
                <p className="text-xs text-[#5E7064] mt-1">
                  {isKn
                    ? 'Open-Meteo ದೈನಂದಿನ ET₀ ಮತ್ತು ಮಳೆ ಮುನ್ಸೂಚನೆಯನ್ನು ಬಳಸಿ ಪ್ರತಿ ದಿನದ ಶಿಫಾರಸು ಮಾಡಿದ ನೀರು (ಲೀಟರ್‌ಗಳಲ್ಲಿ).'
                    : 'Daily recommended irrigation litres calculated from live Open-Meteo ET₀ and rainfall.'}
                </p>
              </div>
              {totals.litersSum !== null && (
                <div className="px-4 py-2.5 rounded-lg bg-[#EEF6F0] border border-[#CFE3D2] shrink-0">
                  <span className="text-[11px] text-[#1E5631] font-medium block">
                    {isKn ? '7 ದಿನಗಳ ಒಟ್ಟು ಶಿಫಾರಸು ನೀರು' : '7-Day Total Recommended Water'}
                  </span>
                  <span className="font-mono text-xl font-semibold text-[#143D22] tabular-nums">
                    {formatNum(language, totals.litersSum)} {t(language, 'liters_short')}
                  </span>
                </div>
              )}
            </div>

            {/* Farm Plot & FAO-56 Input Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 rounded-xl bg-[#F6F8F5] border border-[#E6EEE5]">
              {fields.length > 0 && (
                <div>
                  <label className="block text-[11px] font-medium text-[#4A5B50] mb-1">
                    {isKn ? 'ಹೊಲದ ತಾಕು' : 'Saved Field'}
                  </label>
                  <select
                    value={selectedField?.id || ''}
                    onChange={(e) => onSelectField(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#CED9CC] text-xs font-medium text-[#142019]"
                  >
                    {fields.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-[#4A5B50] mb-1">
                  {isKn ? 'ಬೆಳೆ' : 'Crop'}
                </label>
                <select
                  value={calcCrop}
                  onChange={(e) => setCalcCrop(e.target.value as CropType)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#CED9CC] text-xs font-medium text-[#142019]"
                >
                  {CROP_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {cropLabel(language, c)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4A5B50] mb-1">
                  {isKn ? 'ಬೆಳವಣಿಗೆ ಹಂತ (Kc)' : 'Growth Stage (Kc)'}
                </label>
                <select
                  value={calcStage}
                  onChange={(e) => setCalcStage(e.target.value as GrowthStage)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#CED9CC] text-xs font-medium text-[#142019]"
                >
                  {GROWTH_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {stageLabel(language, st)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4A5B50] mb-1">
                  {isKn
                    ? `ವಿಸ್ತೀರ್ಣ (${Math.round(fieldAreaSqm).toLocaleString()} m²)`
                    : `Field Area (${Math.round(fieldAreaSqm).toLocaleString()} m²)`}
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="0.01"
                    step="0.1"
                    value={calcArea}
                    onChange={(e) => setCalcArea(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#CED9CC] text-xs font-mono tabular-nums"
                  />
                  <select
                    value={calcAreaUnit}
                    onChange={(e) => setCalcAreaUnit(e.target.value as 'acres' | 'hectares')}
                    className="px-2 py-2 rounded-lg bg-white border border-[#CED9CC] text-xs"
                  >
                    <option value="acres">{isKn ? 'ಎಕರೆ' : 'ac'}</option>
                    <option value="hectares">{isKn ? 'ಹೆ.' : 'ha'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4A5B50] mb-1">
                  {isKn ? 'ನೀರಾವರಿ ದಕ್ಷತೆ' : 'Irrigation Efficiency'}
                </label>
                <div className="flex gap-1.5">
                  <select
                    value={irrMethod}
                    onChange={(e) => setIrrMethod(e.target.value as IrrigationMethod)}
                    className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#CED9CC] text-xs font-medium text-[#142019]"
                  >
                    <option value="DRIP">{isKn ? 'ಹನಿ (90%)' : 'Drip (90%)'}</option>
                    <option value="SPRINKLER">{isKn ? 'ಸ್ಪ್ರಿಂಕ್ಲರ್ (75%)' : 'Sprinkler (75%)'}</option>
                    <option value="SURFACE">{isKn ? 'ಹರಿವು (60%)' : 'Surface (60%)'}</option>
                    <option value="CUSTOM">{isKn ? 'ಇತರ (%)' : 'Custom (%)'}</option>
                  </select>
                  {irrMethod === 'CUSTOM' && (
                    <input
                      type="number"
                      min="20"
                      max="100"
                      value={customEffPct}
                      onChange={(e) => setCustomEffPct(e.target.value)}
                      className="w-16 px-2 py-2 rounded-lg bg-white border border-[#CED9CC] text-xs font-mono tabular-nums"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* 7-Day Responsive Table */}
            <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[740px] text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE5DA] text-[11px] uppercase tracking-wider text-[#5E7064] bg-[#F6F8F5]">
                    <th className="py-3 px-3 text-left font-semibold">
                      {isKn ? 'ದಿನಾಂಕ' : 'Date'}
                    </th>
                    <th className="py-3 px-3 text-right font-semibold">
                      {isKn ? 'ತಾಪಮಾನ' : 'Min / Max'}
                    </th>
                    <th className="py-3 px-3 text-right font-semibold">
                      {isKn ? 'ಮಳೆ (ಮಿ.ಮೀ / %)' : 'Rain (mm / %)'}
                    </th>
                    <th className="py-3 px-3 text-right font-semibold">ET₀ (mm)</th>
                    <th className="py-3 px-3 text-right font-semibold">ETc (mm)</th>
                    <th className="py-3 px-3 text-right font-semibold">
                      {isKn ? 'ಪರಿಣಾಮಕ ಮಳೆ' : 'Eff. Rain'}
                    </th>
                    <th className="py-3 px-3 text-right font-semibold">
                      {isKn ? 'ನಿವ್ವಳ ಅಗತ್ಯ' : 'Net Irr. (mm)'}
                    </th>
                    <th className="py-3 px-3 text-right font-semibold text-[#1E5631]">
                      {isKn ? 'ಶಿಫಾರಸು ನೀರು' : 'Water Needed'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2ED]">
                  {dailyPlan.map(({ day, water }, idx) => (
                    <tr
                      key={day.date}
                      className={idx === 0 ? 'bg-[#EEF6F0]/45' : 'hover:bg-[#F6F8F5]/70'}
                    >
                      <td className="py-3 px-3">
                        <p className="font-medium text-[#142019]">
                          {idx === 0
                            ? isKn
                              ? 'ಇಂದು'
                              : 'Today'
                            : formatDate(language, day.date + 'T00:00:00', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                        </p>
                        <p className="text-[11px] text-[#5E7064]">
                          {weatherCodeLabel(language, day.weatherCode)}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#2A3D31]">
                        {day.tempMin !== null ? formatTemperature(language, day.tempMin, units) : '—'}{' '}
                        /{' '}
                        {day.tempMax !== null ? formatTemperature(language, day.tempMax, units) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#2A3D31]">
                        <span className="font-semibold">
                          {day.precipitationSumMm !== null
                            ? `${day.precipitationSumMm.toFixed(1)} mm`
                            : '—'}
                        </span>
                        <span className="block text-[11px] text-[#5E7064]">
                          {day.precipitationProbabilityMax !== null
                            ? `${Math.round(day.precipitationProbabilityMax)}%`
                            : '—'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#2A3D31]">
                        {water.et0Mm !== null ? water.et0Mm.toFixed(2) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#2A3D31]">
                        {water.etcMm !== null ? water.etcMm.toFixed(2) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#5E7064]">
                        {water.effectiveRainfallMm !== null
                          ? `${water.effectiveRainfallMm.toFixed(2)} mm`
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#2A3D31]">
                        {water.netIrrigationMm !== null
                          ? `${water.netIrrigationMm.toFixed(2)} mm`
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-sm font-semibold tabular-nums">
                        {water.recommendedLiters === null ? (
                          <span className="text-[#6E7F74] font-normal">—</span>
                        ) : water.recommendedLiters === 0 ? (
                          <span className="text-[#1E5631]">
                            0 {t(language, 'liters_short')}
                          </span>
                        ) : (
                          <span className="text-[#143D22]">
                            {formatNum(language, water.recommendedLiters)}{' '}
                            {t(language, 'liters_short')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#DCE5DA] bg-[#F6F8F5] text-xs font-mono tabular-nums font-semibold text-[#142019]">
                    <td className="py-3 px-3 font-sans">
                      {isKn ? '7-ದಿನದ ಒಟ್ಟು' : '7-Day Total'}
                    </td>
                    <td className="py-3 px-3 text-right text-[#6E7F74]">—</td>
                    <td className="py-3 px-3 text-right">
                      {totals.rainSum !== null ? `${totals.rainSum.toFixed(1)} mm` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {totals.et0Sum !== null ? totals.et0Sum.toFixed(2) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {totals.etcSum !== null ? totals.etcSum.toFixed(2) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right text-[#6E7F74]">—</td>
                    <td className="py-3 px-3 text-right">
                      {totals.netSum !== null ? `${totals.netSum.toFixed(2)} mm` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right text-sm text-[#1E5631]">
                      {totals.litersSum !== null
                        ? `${formatNum(language, totals.litersSum)} ${t(language, 'liters_short')}`
                        : '—'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {totals.missingDays > 0 && (
              <p className="text-xs text-amber-800">
                {isKn
                  ? `${totals.missingDays} ದಿನಗಳಿಗೆ ET₀ ಅಥವಾ ಮಳೆ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲದ ಕಾರಣ ನೀರಿನ ಪ್ರಮಾಣ ತೋರಿಸಲಾಗಿಲ್ಲ.`
                  : `Water volume is shown as "—" for ${totals.missingDays} day(s) where Open-Meteo ET₀, rain, or field area is missing.`}
              </p>
            )}

            {/* Assumptions & Formula Transparency Box */}
            <div className="p-4 rounded-lg bg-[#F6F8F5] border border-[#E6EEE5] text-xs text-[#4A5B50] space-y-1.5">
              <p className="font-semibold text-[#142019] flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#1E5631]" />
                {isKn ? 'ಲೆಕ್ಕಾಚಾರದ ಸೂತ್ರ ಮತ್ತು ಊಹೆಗಳು (FAO-56)' : 'Formula & Assumptions (FAO-56)'}
              </p>
              <p className="font-mono text-[11px] text-[#2A3D31]">
                ETc = ET₀ × Kc &nbsp;|&nbsp; Net Irrigation (mm) = max(0, ETc − Effective Rain)
                &nbsp;|&nbsp; Litres = Net Irrigation × Area (m²) ÷ Efficiency
              </p>
              <p>
                <strong>Kc:</strong> {kcInfo.kc.toFixed(2)} ({cropLabel(language, calcCrop)} ·{' '}
                {stageLabel(language, calcStage)}, <em>{kcInfo.stageKey}</em> — {kcInfo.reference}
                ). &nbsp;
                <strong>{isKn ? 'ಪರಿಣಾಮಕ ಮಳೆ:' : 'Effective rainfall:'}</strong>{' '}
                {isKn
                  ? `ದಿನದ ಮಳೆ ${EFFECTIVE_RAINFALL_MIN_MM} mm ಗಿಂತ ಕಡಿಮೆಯಿದ್ದರೆ 0 mm; ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿದ್ದರೆ ಮಳೆಯ ${(EFFECTIVE_RAINFALL_FACTOR * 100).toFixed(0)}%.`
                  : `${(EFFECTIVE_RAINFALL_FACTOR * 100).toFixed(0)}% of daily rain when precipitation ≥ ${EFFECTIVE_RAINFALL_MIN_MM.toFixed(1)} mm (0 mm below ${EFFECTIVE_RAINFALL_MIN_MM.toFixed(1)} mm to account for surface evaporation and runoff).`}{' '}
                &nbsp;
                <strong>{isKn ? 'ದಕ್ಷತೆ:' : 'Efficiency:'}</strong>{' '}
                {Math.round(activeEfficiency * 100)}%.
              </p>
            </div>
          </div>

          {/* 7-Day Rain Probability Chart */}
          <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-[#142019] mb-1">
              {isKn ? '7-ದಿನದ ಮಳೆ ಬರುವ ಸಾಧ್ಯತೆ (%)' : '7-Day Precipitation Probability (%)'}
            </h3>
            <p className="text-xs text-[#5E7064] mb-4">
              {isKn
                ? 'ಮಳೆ ಸಾಧ್ಯತೆ 65% ಕ್ಕಿಂತ ಹೆಚ್ಚಾದಾಗ AI ಸಲಹೆಗಾರ ನೀರಾವರಿಯನ್ನು ತಾತ್ಕಾಲಿಕವಾಗಿ ಮುಂದೂಡಲು ಸೂಚಿಸುತ್ತದೆ.'
                : 'The irrigation advisor holds watering when rainfall probability reaches 65% or higher.'}
            </p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#5E7064' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5E7064' }} unit="%" />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, borderColor: '#DCE5DA', fontSize: 12 }}
                    formatter={(val: any) =>
                      val === null || val === undefined
                        ? ['—', isKn ? 'ಮಳೆ ಸಾಧ್ಯತೆ' : 'Rain Chance']
                        : [`${val}%`, isKn ? 'ಮಳೆ ಸಾಧ್ಯತೆ' : 'Rain Chance']
                    }
                  />
                  <Bar
                    dataKey="prob"
                    name={isKn ? 'ಮಳೆ ಸಾಧ್ಯತೆ (%)' : 'Rain Chance (%)'}
                    fill="#276B3E"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Required CC BY 4.0 Attribution */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E7064] px-1">
            <span>
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#1E5631] hover:underline"
              >
                Weather data by Open-Meteo.com
                <ExternalLink className="w-3 h-3" />
              </a>{' '}
              — Licensed under{' '}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#142019]"
              >
                CC BY 4.0
              </a>
              .
            </span>
          </div>
        </>
      )}
    </div>
  );
};
