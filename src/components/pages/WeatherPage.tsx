import React, { useEffect, useState } from 'react';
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
  Droplets,
  Loader2,
  MapPin,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  formatDate,
  formatTemperature,
  formatTime,
  t,
  weatherCodeLabel,
} from '../../data/translations';
import { LanguageCode, UnitSystem, WeatherData } from '../../types';

interface WeatherPageProps {
  language: LanguageCode;
  farmLocation: string;
  weather: WeatherData | null;
  loading: boolean;
  error: string;
  units: UnitSystem;
  onRefreshWeather: (location: string) => Promise<void>;
  onUseSampleFallback: (location: string) => void;
}

export const WeatherPage: React.FC<WeatherPageProps> = ({
  language,
  farmLocation,
  weather,
  loading,
  error,
  units,
  onRefreshWeather,
  onUseSampleFallback,
}) => {
  const isKn = language === 'kn';
  const [searchLoc, setSearchLoc] = useState(farmLocation || 'Mysuru, Karnataka');

  useEffect(() => {
    if (farmLocation) {
      setSearchLoc(farmLocation);
    }
  }, [farmLocation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchLoc.trim()) {
      void onRefreshWeather(searchLoc.trim());
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            {isKn ? 'ಹೊಲದ ಹವಾಮಾನ ಮತ್ತು ಮಳೆ ಮುನ್ಸೂಚನೆ' : 'Farm Weather & Rainfall Forecast'}
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? 'Open-Meteo ಮೂಲಕ ನಿಮ್ಮ ಹೊಲದ ಸ್ಥಳದ ಮಳೆ ಮುನ್ಸೂಚನೆ ಪಡೆಯಲಾಗುತ್ತದೆ, ಇದರಿಂದ ಮಳೆ ಬರುವ ಮುನ್ನ ನೀರಾವರಿ ಮುಂದೂಡಬಹುದು.'
              : 'Powered by Open-Meteo for your farm location so irrigation delays automatically before rain.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <MapPin className="w-4 h-4 text-[#5E7064] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchLoc}
              onChange={(e) => setSearchLoc(e.target.value)}
              placeholder={isKn ? 'ಊರು ಅಥವಾ ಜಿಲ್ಲೆ (ಉದಾ: ಮೈಸೂರು)...' : 'City or district...'}
              className="pl-9 pr-3 py-2 rounded-lg bg-white border border-[#CED9CC] text-sm w-full sm:w-64"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-60 shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            {isKn ? 'ಪರಿಶೀಲಿಸಿ' : 'Lookup'}
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {isKn ? 'ನೇರ ಹವಾಮಾನ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ' : 'Live Weather API Unavailable'}
              </p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={() => onUseSampleFallback(searchLoc)}
            className="px-3.5 py-2 rounded-lg bg-white border border-amber-300 text-xs font-medium text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isKn ? 'ಮಾದರಿ ಹವಾಮಾನ ಲೋಡ್ ಮಾಡಿ' : 'Load Sample Fallback Weather'}
          </button>
        </div>
      )}

      {loading && !weather && (
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-12 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#1E5631] mx-auto mb-3" />
          <p className="text-sm text-[#5E7064]">
            {isKn
              ? `${searchLoc} ಸ್ಥಳದ Open-Meteo ಹವಾಮಾನ ಮಾಹಿತಿ ಪಡೆಯಲಾಗುತ್ತಿದೆ...`
              : `Fetching Open-Meteo forecast for ${searchLoc}...`}
          </p>
        </div>
      )}

      {weather && (
        <>
          <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-[#EEF2ED]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#142019]">
                  {weather.locationName}
                </h2>
                <p className="text-xs font-mono text-[#5E7064] mt-0.5 tabular-nums">
                  {weather.latitude.toFixed(3)}°, {weather.longitude.toFixed(3)}° ·{' '}
                  {t(language, 'last_update')}: {formatTime(language, weather.fetchedAt)}
                </p>
              </div>
              <span
                className={`text-xs font-semibold ${
                  weather.source === 'OPEN_METEO_LIVE' ? 'text-[#1E5631]' : 'text-amber-800'
                }`}
              >
                {weather.source === 'OPEN_METEO_LIVE'
                  ? isKn
                    ? 'ನೇರ OPEN-METEO ಹವಾಮಾನ'
                    : 'LIVE OPEN-METEO DATA'
                  : isKn
                    ? 'ಮಾದರಿ ಹವಾಮಾನ (ನೇರ ಮಾಹಿತಿ ಅಲ್ಲ)'
                    : 'SAMPLE FALLBACK WEATHER (NOT LIVE)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-[#F6F8F5]">
                <div className="flex items-center gap-1.5 text-xs text-[#5E7064] mb-1">
                  <Thermometer className="w-4 h-4 text-[#1E5631]" /> {t(language, 'temperature')}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
                  {formatTemperature(language, weather.current.temperatureC, units)}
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
                    ? `${weather.current.humidityPct}%`
                    : t(language, 'no_data')}
                </div>
                <p className="text-xs text-[#5E7064] mt-1">
                  {isKn ? 'ಹೊಲದ ಮೇಲ್ಮೈ ಗಾಳಿಯ ತೇವಾಂಶ' : 'Surface air humidity'}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#F6F8F5]">
                <div className="flex items-center gap-1.5 text-xs text-[#5E7064] mb-1">
                  <CloudRain className="w-4 h-4 text-[#1E5631]" />{' '}
                  {isKn ? 'ಮಳೆ ಸಾಧ್ಯತೆ (12 ಗಂಟೆ)' : 'Rain Probability (12h)'}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
                  {weather.current.precipitationProbabilityPct}%
                </div>
                <p className="text-xs text-[#5E7064] mt-1">
                  {isKn
                    ? `ಪ್ರಸ್ತುತ ಮಳೆ: ${weather.current.precipitationMm} ಮಿ.ಮೀ`
                    : `Current precip: ${weather.current.precipitationMm} mm`}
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
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#DCE5DA] rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-[#142019] mb-4">
                {isKn ? 'ಮುಂದಿನ 5 ದಿನಗಳ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ' : '5-Day Upcoming Forecast'}
              </h3>
              <div className="divide-y divide-[#EEF2ED]">
                {weather.daily.map((d) => (
                  <div
                    key={d.date}
                    className="py-3 flex flex-wrap items-center justify-between gap-4 text-sm"
                  >
                    <div className="w-36">
                      <p className="font-medium text-[#142019]">
                        {formatDate(language, d.date + 'T00:00:00', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                      <p className="text-xs text-[#5E7064]">
                        {weatherCodeLabel(language, d.weatherCode)}
                      </p>
                    </div>
                    <div className="font-mono text-xs tabular-nums text-[#2A3D31]">
                      {isKn ? 'ಮಳೆ: ' : 'Rain: '}
                      <strong>{d.precipitationProbabilityMax}%</strong> (
                      {d.precipitationSumMm.toFixed(1)} {isKn ? 'ಮಿ.ಮೀ' : 'mm'})
                    </div>
                    <div className="font-mono text-xs tabular-nums text-[#5E7064]">
                      {isKn
                        ? `ಗಾಳಿ ${d.windSpeedMaxKmh.toFixed(0)} ಕಿ.ಮೀ/ಗಂ`
                        : `Wind ${d.windSpeedMaxKmh.toFixed(0)} km/h`}
                    </div>
                    <div className="font-mono text-sm font-semibold text-[#142019] tabular-nums">
                      {formatTemperature(language, d.tempMin, units)} /{' '}
                      {formatTemperature(language, d.tempMax, units)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#DCE5DA] rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-[#142019] mb-1">
                {isKn ? 'ಮಳೆ ಬರುವ ಸಾಧ್ಯತೆ (%)' : 'Precipitation Probability (%)'}
              </h3>
              <p className="text-xs text-[#5E7064] mb-4">
                {isKn
                  ? 'ಮಳೆ ಸಾಧ್ಯತೆ 65% ಕ್ಕಿಂತ ಹೆಚ್ಚಾದಾಗ AI ಸಲಹೆಗಾರ ನೀರಾವರಿಯನ್ನು ತಾತ್ಕಾಲಿಕವಾಗಿ ನಿಲ್ಲಿಸಲು ಸೂಚಿಸುತ್ತದೆ'
                  : 'Irrigation advisor pauses watering when rain chance exceeds 65%'}
              </p>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weather.daily.map((d) => ({
                      day: formatDate(language, d.date + 'T00:00:00', { weekday: 'short' }),
                      prob: d.precipitationProbabilityMax,
                    }))}
                    margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#5E7064' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5E7064' }} unit="%" />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, borderColor: '#DCE5DA', fontSize: 12 }}
                      formatter={(val: any) => [`${val}%`, isKn ? 'ಮಳೆ ಸಾಧ್ಯತೆ' : 'Rain Chance']}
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
          </div>
        </>
      )}
    </div>
  );
};
