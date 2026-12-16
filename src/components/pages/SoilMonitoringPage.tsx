import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Database,
  Droplets,
  RotateCcw,
  Thermometer,
  Wifi,
  WifiOff,
  Wind,
} from 'lucide-react';
import {
  cropLabel,
  formatDateTime,
  formatTemperature,
  formatTime,
  moistureStatusLabel,
  operatingModeLabel,
  t,
} from '../../data/translations';
import { classifyMoistureStatus } from '../../services/irrigationEngine';
import { Field, LanguageCode, OperatingMode, SensorReading, UnitSystem } from '../../types';

interface SoilMonitoringPageProps {
  language: LanguageCode;
  fields: Field[];
  selectedField: Field | null;
  onSelectField: (id: string) => void;
  operatingMode: OperatingMode;
  onChangeOperatingMode: (mode: OperatingMode) => void;
  currentReading: SensorReading | null;
  sensorOnline: boolean;
  isHardwareActive: boolean;
  history: SensorReading[];
  units: UnitSystem;
  simIntervalSec: number;
  onChangeSimInterval: (sec: number) => void;
  onManualMoistureChange: (value: number) => void;
  onManualTankChange: (value: number) => void;
  onToggleSimOnline: () => void;
  onResetSimulation: () => void;
  onPersistReadingNow: () => void;
}

export const SoilMonitoringPage: React.FC<SoilMonitoringPageProps> = ({
  language,
  fields,
  selectedField,
  onSelectField,
  operatingMode,
  onChangeOperatingMode,
  currentReading,
  sensorOnline,
  isHardwareActive,
  history,
  units,
  simIntervalSec,
  onChangeSimInterval,
  onManualMoistureChange,
  onManualTankChange,
  onToggleSimOnline,
  onResetSimulation,
  onPersistReadingNow,
}) => {
  const isKn = language === 'kn';

  if (!selectedField) {
    return (
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-10 text-center">
        <p className="text-sm text-[#5E7064]">
          {isKn
            ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ ನೋಡಲು ಮೊದಲು ನನ್ನ ಹೊಲದಲ್ಲಿ ಒಂದು ತಾಕು ಸೇರಿಸಿ.'
            : 'Add a field in My Farm to monitor soil telemetry.'}
        </p>
      </div>
    );
  }

  const moisture = currentReading?.soilMoisture ?? 0;
  const status = classifyMoistureStatus(
    moisture,
    selectedField.targetMoistureMin,
    selectedField.targetMoistureMax
  );

  const statusStyle = {
    DRY: { color: 'text-red-700', bar: 'bg-red-600' },
    BELOW_TARGET: { color: 'text-amber-700', bar: 'bg-amber-500' },
    OPTIMAL: { color: 'text-[#1E5631]', bar: 'bg-[#3E8E41]' },
    ABOVE_TARGET: { color: 'text-sky-700', bar: 'bg-sky-600' },
  }[status];

  const chartData = history.slice(-24).map((r) => ({
    time: formatTime(language, r.createdAtMs),
    moisture: r.soilMoisture,
    soilTemp: r.soilTemperature,
    source: r.source,
  }));

  const speedOptions = isKn
    ? [
        { label: 'ವೇಗ (2ಸೆ)', sec: 2 },
        { label: 'ಸಾಮಾನ್ಯ (5ಸೆ)', sec: 5 },
        { label: 'ನಿಧಾನ (12ಸೆ)', sec: 12 },
        { label: 'ನಿಲ್ಲಿಸು', sec: 0 },
      ]
    : [
        { label: 'Fast (2s)', sec: 2 },
        { label: 'Normal (5s)', sec: 5 },
        { label: 'Slow (12s)', sec: 12 },
        { label: 'Pause', sec: 0 },
      ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            {isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ಸೆನ್ಸರ್ ಸ್ಥಿತಿ' : 'Soil Moisture & Sensor Telemetry'}
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ, ತಾಪಮಾನ, ಗಾಳಿಯ ಆರ್ದ್ರತೆ ಪರಿಶೀಲಿಸಿ ಹಾಗೂ ಸಿಮ್ಯುಲೇಷನ್, ಹೈಬ್ರಿಡ್ ಅಥವಾ ESP32 ಹಾರ್ಡ್‌ವೇರ್ ಮೋಡ್ ಆಯ್ಕೆಮಾಡಿ.'
              : 'Track real-time soil moisture, soil temperature, air humidity, and switch between Simulation, Hardware, and Hybrid modes.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={isKn ? 'ತಾಕು ಆಯ್ಕೆಮಾಡಿ' : 'Select field'}
            value={selectedField.id}
            onChange={(e) => onSelectField(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#CED9CC] text-sm font-medium text-[#142019]"
          >
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({cropLabel(language, f.cropType)})
              </option>
            ))}
          </select>

          <div className="inline-flex items-center p-1 bg-[#EBF0EA] rounded-lg">
            {(['SIMULATION', 'HYBRID', 'HARDWARE'] as OperatingMode[]).map((m) => (
              <button
                key={m}
                onClick={() => onChangeOperatingMode(m)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  operatingMode === m
                    ? 'bg-white text-[#143D22] shadow-xs'
                    : 'text-[#4A5B50] hover:text-[#142019]'
                }`}
              >
                {operatingModeLabel(language, m)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Primary Telemetry Readout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#DCE5DA] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs mb-4">
              <span
                className={`font-semibold ${
                  isHardwareActive ? 'text-[#1E5631]' : 'text-amber-800'
                }`}
              >
                {isHardwareActive ? t(language, 'hardware_badge') : t(language, 'simulated_badge')}
              </span>
              <span
                className={sensorOnline ? 'text-[#1E5631] font-medium' : 'text-red-700 font-medium'}
              >
                {t(language, 'sensor_status')}:{' '}
                {sensorOnline ? t(language, 'sensor_online') : t(language, 'sensor_offline')}
              </span>
            </div>

            <p className="text-xs text-[#5E7064] mb-1">
              {isKn ? 'ಪ್ರಸ್ತುತ ಮಣ್ಣಿನ ತೇವಾಂಶ' : 'Current Soil Moisture'}
            </p>
            <div className="flex items-baseline gap-3 mb-2">
              <span className="font-mono text-5xl font-semibold text-[#142019] tabular-nums">
                {sensorOnline && currentReading ? `${moisture.toFixed(1)}%` : '—'}
              </span>
              {sensorOnline && currentReading && (
                <span className={`text-sm font-semibold ${statusStyle.color}`}>
                  {moistureStatusLabel(language, status)}
                </span>
              )}
            </div>

            {/* Visual Moisture Band Bar */}
            <div className="mt-5 mb-2">
              <div className="relative h-3.5 bg-[#EEF2ED] rounded-full overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-[#1E5631]/15 border-x border-[#1E5631]/40"
                  style={{
                    left: `${selectedField.targetMoistureMin}%`,
                    width: `${selectedField.targetMoistureMax - selectedField.targetMoistureMin}%`,
                  }}
                />
                {sensorOnline && currentReading && (
                  <div
                    className={`h-full transition-all duration-300 ${statusStyle.bar}`}
                    style={{ width: `${Math.min(100, Math.max(0, moisture))}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between text-[11px] font-mono text-[#5E7064] mt-1.5 tabular-nums">
                <span>{isKn ? '0% ಒಣಗಿದೆ' : '0% Dry'}</span>
                <span>
                  {isKn ? 'ಸೂಕ್ತ' : 'Optimal'} {selectedField.targetMoistureMin}%–
                  {selectedField.targetMoistureMax}%
                </span>
                <span>{isKn ? '100% ತೇವ' : '100% Wet'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-5 mt-5 border-t border-[#EEF2ED]">
            <div>
              <div className="flex items-center gap-1 text-xs text-[#5E7064] mb-1">
                <Thermometer className="w-3.5 h-3.5" /> {t(language, 'temperature')}
              </div>
              <div className="font-mono text-base font-semibold text-[#142019] tabular-nums">
                {sensorOnline && currentReading
                  ? formatTemperature(language, currentReading.soilTemperature, units)
                  : '—'}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-xs text-[#5E7064] mb-1">
                <Wind className="w-3.5 h-3.5" /> {t(language, 'air_humidity')}
              </div>
              <div className="font-mono text-base font-semibold text-[#142019] tabular-nums">
                {sensorOnline && currentReading ? `${currentReading.airHumidity.toFixed(0)}%` : '—'}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-xs text-[#5E7064] mb-1">
                <Droplets className="w-3.5 h-3.5" /> {t(language, 'tank_level')}
              </div>
              <div className="font-mono text-base font-semibold text-[#142019] tabular-nums">
                {sensorOnline && currentReading
                  ? `${currentReading.waterTankLevel.toFixed(0)}%`
                  : '—'}
              </div>
            </div>
          </div>
          <p className="text-[11px] font-mono text-[#6E7F74] mt-4 tabular-nums">
            {t(language, 'last_update')}:{' '}
            {currentReading
              ? formatDateTime(language, currentReading.createdAtMs)
              : isKn
                ? 'ಮಾಹಿತಿಗಾಗಿ ಕಾಯುತ್ತಿದೆ'
                : 'Waiting for data'}
          </p>
        </div>

        {/* Simulated Sensor Controls */}
        <div className="lg:col-span-7 bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#142019] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#1E5631]" />
                {isKn ? 'ಸಿಮ್ಯುಲೇಷನ್ ಸೆನ್ಸರ್ ನಿಯಂತ್ರಣಗಳು' : 'Simulated IoT Sensor Engine Controls'}
              </h2>
              <p className="text-xs text-[#5E7064]">
                {isKn
                  ? 'ಒಣ ಮಣ್ಣಿನ ಎಚ್ಚರಿಕೆ, ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ, ಟ್ಯಾಂಕ್ ಸುರಕ್ಷತೆ ಮತ್ತು ಸೆನ್ಸರ್ ಕಡಿತವನ್ನು ಇಲ್ಲಿ ಪರೀಕ್ಷಿಸಿ.'
                  : 'Test dry-soil alerts, automatic irrigation, low-tank safety, and sensor disconnection.'}
              </p>
            </div>
            <span className="text-xs font-mono text-amber-800 font-semibold">
              {t(language, 'simulated_badge')}
            </span>
          </div>

          {operatingMode === 'HARDWARE' && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {isKn
                ? 'ಪ್ರಸ್ತುತ ಹಾರ್ಡ್‌ವೇರ್ ಮೋಡ್ ಸಕ್ರಿಯವಾಗಿದೆ — ಜೋಡಿಸಲಾದ ESP32 ಸಾಧನದಿಂದ ಮಾತ್ರ ಮಾಹಿತಿ ಬರುತ್ತದೆ. ಸ್ಲೈಡರ್ ಪರೀಕ್ಷಿಸಲು ಸಿಮ್ಯುಲೇಷನ್ ಅಥವಾ ಹೈಬ್ರಿಡ್ ಮೋಡ್ ಆಯ್ಕೆಮಾಡಿ.'
                : 'Hardware Mode is active — readings come exclusively from your paired ESP32 device. Switch to Simulation or Hybrid Mode to test with sliders below.'}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label className="font-medium text-[#2C3E32]">
                  {isKn
                    ? `ಮಣ್ಣಿನ ತೇವಾಂಶ ಬದಲಾಯಿಸಿ (${selectedField.name})`
                    : `Manual Soil Moisture Override (${selectedField.name})`}
                </label>
                <span className="font-mono font-semibold text-[#142019] tabular-nums">
                  {moisture.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                step={0.5}
                disabled={operatingMode === 'HARDWARE' || !sensorOnline}
                value={moisture}
                onChange={(e) => onManualMoistureChange(Number(e.target.value))}
                className="w-full accent-[#1E5631] cursor-pointer disabled:opacity-40"
              />
              <div className="flex justify-between text-[11px] text-[#6E7F74]">
                <span>{isKn ? '5% (ಅತಿ ಒಣ)' : '5% (Critically Dry)'}</span>
                <span>
                  {isKn ? 'ಗುರಿ:' : 'Target:'} {selectedField.targetMoistureMin}–
                  {selectedField.targetMoistureMax}%
                </span>
                <span>{isKn ? '95% (ಅತಿ ತೇವ)' : '95% (Saturated)'}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label className="font-medium text-[#2C3E32]">
                  {isKn ? 'ನೀರಿನ ಟ್ಯಾಂಕ್ ಮಟ್ಟ ಬದಲಾಯಿಸಿ' : 'Manual Water Tank Level Override'}
                </label>
                <span className="font-mono font-semibold text-[#142019] tabular-nums">
                  {(currentReading?.waterTankLevel ?? 0).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={1}
                disabled={operatingMode === 'HARDWARE' || !sensorOnline}
                value={currentReading?.waterTankLevel ?? 75}
                onChange={(e) => onManualTankChange(Number(e.target.value))}
                className="w-full accent-[#1E5631] cursor-pointer disabled:opacity-40"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-[#2C3E32] mb-1.5">
                  {isKn ? 'ನವೀಕರಣ ವೇಗ' : 'Simulation Update Speed'}
                </label>
                <div className="grid grid-cols-4 gap-1 p-1 bg-[#F2F5F1] rounded-lg">
                  {speedOptions.map((opt) => (
                    <button
                      key={opt.sec}
                      type="button"
                      onClick={() => onChangeSimInterval(opt.sec)}
                      className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        simIntervalSec === opt.sec
                          ? 'bg-white text-[#143D22] shadow-xs'
                          : 'text-[#5E7064] hover:text-[#142019]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <button
                  type="button"
                  onClick={onToggleSimOnline}
                  disabled={operatingMode === 'HARDWARE'}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 border cursor-pointer disabled:opacity-40 ${
                    sensorOnline
                      ? 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  {sensorOnline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
                  {sensorOnline
                    ? isKn
                      ? 'ಆಫ್‌ಲೈನ್ ಪರೀಕ್ಷಿಸಿ'
                      : 'Simulate Offline'
                    : isKn
                      ? 'ಮತ್ತೆ ಸಂಪರ್ಕಿಸಿ'
                      : 'Reconnect Sensor'}
                </button>
                <button
                  type="button"
                  onClick={onResetSimulation}
                  className="py-2 px-3 rounded-lg border border-[#CED9CC] text-xs font-medium text-[#2A3D31] hover:bg-[#F2F6F1] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {isKn ? 'ಮರುಹೊಂದಿಸಿ' : 'Reset'}
                </button>
                <button
                  type="button"
                  onClick={onPersistReadingNow}
                  className="py-2 px-3 rounded-lg bg-[#1E5631] text-white text-xs font-medium hover:bg-[#143D22] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  {isKn ? 'ಈಗ ಉಳಿಸಿ' : 'Log Now'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Historical Moisture & Temperature Chart */}
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#142019]">
              {isKn
                ? `ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ತಾಪಮಾನದ ಇತಿಹಾಸ (${selectedField.name})`
                : `Historical Moisture & Soil Temperature (${selectedField.name})`}
            </h2>
            <p className="text-xs text-[#5E7064]">
              {isKn
                ? `ಹಸಿರು ಪಟ್ಟಿಯು ಬೆಳೆಗೆ ಸೂಕ್ತವಾದ ತೇವಾಂಶ ಮಿತಿಯನ್ನು ತೋರಿಸುತ್ತದೆ (${selectedField.targetMoistureMin}% – ${selectedField.targetMoistureMax}%)`
                : `Shaded green band shows configured optimal moisture range (${selectedField.targetMoistureMin}% – ${selectedField.targetMoistureMax}%)`}
            </p>
          </div>
          <span className="text-xs font-mono text-[#5E7064] tabular-nums">
            {isKn ? `${chartData.length} ಅಳತೆಗಳು` : `${chartData.length} readings loaded`}
          </span>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#5E7064' }} />
              <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 11, fill: '#5E7064' }} unit="%" />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[10, 45]}
                tick={{ fontSize: 11, fill: '#5E7064' }}
                unit="°C"
              />
              <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#DCE5DA', fontSize: 12 }} />
              <ReferenceArea
                yAxisId="left"
                y1={selectedField.targetMoistureMin}
                y2={selectedField.targetMoistureMax}
                fill="#4CA64F"
                fillOpacity={0.12}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="moisture"
                name={isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ (%)' : 'Soil Moisture (%)'}
                stroke="#1E5631"
                strokeWidth={2.5}
                dot={{ r: 2.5 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="soilTemp"
                name={isKn ? 'ಮಣ್ಣಿನ ತಾಪಮಾನ (°C)' : 'Soil Temp (°C)'}
                stroke="#D97706"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
