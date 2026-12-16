import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Play,
  Power,
  ShieldAlert,
  Square,
  Timer,
} from 'lucide-react';
import {
  cropLabel,
  formatDateTime,
  formatNum,
  logStatusLabel,
  pumpModeLabel,
  t,
} from '../../data/translations';
import {
  Farm,
  Field,
  IrrigationDecisionResult,
  IrrigationLog,
  LanguageCode,
  SensorReading,
} from '../../types';

interface IrrigationControlPageProps {
  language: LanguageCode;
  farm: Farm | null;
  fields: Field[];
  selectedField: Field | null;
  onSelectField: (id: string) => void;
  currentReading: SensorReading | null;
  sensorOnline: boolean;
  decision: IrrigationDecisionResult | null;
  pumpElapsedSec: number;
  pumpTargetMin: number;
  onChangePumpMode: (mode: 'MANUAL' | 'AUTOMATIC') => Promise<void>;
  onStartPump: (
    durationMinutes: number,
    targetType: 'SIMULATED_PUMP' | 'FUTURE_ESP32_RELAY'
  ) => Promise<void>;
  onStopPump: (reason?: string) => Promise<void>;
  logs: IrrigationLog[];
}

export const IrrigationControlPage: React.FC<IrrigationControlPageProps> = ({
  language,
  farm,
  fields,
  selectedField,
  onSelectField,
  currentReading,
  sensorOnline,
  decision,
  pumpElapsedSec,
  pumpTargetMin,
  onChangePumpMode,
  onStartPump,
  onStopPump,
  logs,
}) => {
  const isKn = language === 'kn';
  const [durationInput, setDurationInput] = useState('15');
  const [targetType, setTargetType] = useState<'SIMULATED_PUMP' | 'FUTURE_ESP32_RELAY'>(
    'SIMULATED_PUMP'
  );
  const [confirmAction, setConfirmAction] = useState<'start' | 'stop' | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusError, setStatusError] = useState('');

  if (!selectedField || !farm) {
    return (
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-10 text-center">
        <p className="text-sm text-[#5E7064]">
          {isKn
            ? 'ನೀರಾವರಿ ನಿಯಂತ್ರಣ ಬಳಸಲು ಮೊದಲು ನನ್ನ ಹೊಲದಲ್ಲಿ ತಾಕು ಸೇರಿಸಿ.'
            : 'Add a farm and field to use Irrigation Control.'}
        </p>
      </div>
    );
  }

  const tankLevel = currentReading?.waterTankLevel ?? 0;
  const elapsedMin = pumpElapsedSec / 60;
  const liveWaterUsed = selectedField.pumpRunning
    ? Math.round(elapsedMin * selectedField.flowRateLpm)
    : 0;

  const remainingSec = Math.max(0, pumpTargetMin * 60 - pumpElapsedSec);
  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleConfirm = async () => {
    setStatusError('');
    setBusy(true);
    try {
      if (confirmAction === 'start') {
        const mins = Math.max(1, Math.min(180, Number(durationInput) || 15));
        await onStartPump(mins, targetType);
      } else if (confirmAction === 'stop') {
        await onStopPump(
          isKn ? 'ರೈತರು ಕೈಯಾರೆ ಪಂಪ್ ನಿಲ್ಲಿಸಿದ್ದಾರೆ.' : 'Stopped manually by farmer.'
        );
      }
      setConfirmAction(null);
    } catch (err: any) {
      setStatusError(
        err?.message ||
          (isKn
            ? 'ಸುರಕ್ಷತಾ ಪರಿಶೀಲನೆಯಿಂದ ಪಂಪ್ ಆದೇಶ ತಡೆಹಿಡಿಯಲಾಗಿದೆ.'
            : 'Pump command rejected by server safety check.')
      );
      setConfirmAction(null);
    } finally {
      setBusy(false);
    }
  };

  const safetyChecks = [
    {
      label: isKn ? 'ಸೆನ್ಸರ್ ಸಂಪರ್ಕ ಮತ್ತು ದೃಢೀಕರಣ' : 'Sensor Online & Valid',
      ok: sensorOnline && Boolean(currentReading) && !currentReading?.sensorFault,
      detail: sensorOnline
        ? isKn
          ? 'ಸರಿಯಾದ ಮಾಹಿತಿ ಲಭ್ಯ'
          : 'Active readings received'
        : isKn
          ? 'ಸೆನ್ಸರ್ ಆಫ್‌ಲೈನ್ / ದೋಷ'
          : 'Sensor offline / fault',
    },
    {
      label: isKn ? 'ಟ್ಯಾಂಕ್ ಡ್ರೈ-ರನ್ ಸುರಕ್ಷತೆ (>= 15%)' : 'Tank Dry-Run Protection (>= 15%)',
      ok: tankLevel >= 15,
      detail: isKn ? `${tankLevel.toFixed(0)}% ಉಳಿದಿದೆ` : `${tankLevel.toFixed(0)}% remaining`,
    },
    {
      label: isKn ? 'ಮಳೆ ಮುನ್ಸೂಚನೆ ತಡೆ (< 70%)' : 'Rain Forecast Guard (< 70%)',
      ok: (currentReading?.rainfallProbability ?? 0) < 70,
      detail: isKn
        ? `${Math.round(currentReading?.rainfallProbability ?? 0)}% ಸಾಧ್ಯತೆ`
        : `${Math.round(currentReading?.rainfallProbability ?? 0)}% chance`,
    },
    {
      label: isKn ? 'ಗರಿಷ್ಠ ತೇವಾಂಶ ಮಿತಿಗಿಂತ ಕಡಿಮೆ' : 'Below Upper Moisture Cap',
      ok: (currentReading?.soilMoisture ?? 0) < selectedField.targetMoistureMax,
      detail: `${(currentReading?.soilMoisture ?? 0).toFixed(1)}% / ${isKn ? 'ಗರಿಷ್ಠ' : 'max'} ${
        selectedField.targetMoistureMax
      }%`,
    },
  ];

  const fieldLogs = logs.filter((l) => l.fieldId === selectedField.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            {isKn ? 'ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ನಿಯಂತ್ರಣ' : 'Smart Irrigation Control'}
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? 'ಸುರಕ್ಷತಾ ಪರಿಶೀಲನೆ ಸಹಿತ ಸಾಫ್ಟ್‌ವೇರ್ ಪಂಪ್ ಸಿಮ್ಯುಲೇಷನ್ ಮತ್ತು ESP32 ರಿಲೇ ಸಿದ್ಧತೆ.'
              : 'Interactive software pump simulation with server-validated safety checks and extensible ESP32 relay readiness.'}
          </p>
        </div>

        <select
          aria-label={isKn ? 'ತಾಕು ಆಯ್ಕೆಮಾಡಿ' : 'Select field'}
          value={selectedField.id}
          onChange={(e) => onSelectField(e.target.value)}
          className="px-3.5 py-2.5 rounded-lg bg-white border border-[#CED9CC] text-sm font-medium text-[#142019]"
        >
          {fields.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} ({cropLabel(language, f.cropType)})
            </option>
          ))}
        </select>
      </div>

      {/* Prototype Honesty Notice */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-950">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">
            {isKn ? 'ಸಾಫ್ಟ್‌ವೇರ್ ಪಂಪ್ ಸಿಮ್ಯುಲೇಷನ್ ಸೂಚನೆ' : 'Software-Only Pump Simulation'}
          </p>
          <p className="mt-0.5 leading-relaxed">
            {isKn
              ? 'ಇದು ನೀರಿನ ಹರಿವು, ಮಣ್ಣಿನ ತೇವಾಂಶ ಏರಿಕೆ ಮತ್ತು ಟ್ಯಾಂಕ್ ನೀರಿನ ಬಳಕೆಯನ್ನು ಸಾಫ್ಟ್‌ವೇರ್‌ನಲ್ಲಿ ತೋರಿಸುತ್ತದೆ. ಭೌತಿಕ ವಿದ್ಯುತ್ ಮೋಟಾರ್ ಇದಕ್ಕೆ ಜೋಡಿಸಲಾಗಿಲ್ಲ.'
              : 'This prototype simulates irrigation flow, moisture replenishment, and tank drawdown in software. It does not operate physical electrical pumps or relays. Every command passes server-side safety validation.'}
          </p>
        </div>
      </div>

      {statusError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>{statusError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pump Control Deck */}
        <div className="lg:col-span-7 bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#5E7064]">{isKn ? 'ಆಯ್ದ ತಾಕು' : 'Selected Plot'}</p>
              <h2 className="font-display text-xl font-semibold text-[#142019]">
                {selectedField.name} —{' '}
                {selectedField.pumpRunning
                  ? t(language, 'pump_running')
                  : t(language, 'pump_idle')}
              </h2>
            </div>

            <div className="inline-flex p-1 bg-[#EBF0EA] rounded-lg">
              {(['MANUAL', 'AUTOMATIC'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => void onChangePumpMode(m)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    selectedField.pumpMode === m
                      ? 'bg-white text-[#143D22] shadow-xs'
                      : 'text-[#4A5B50] hover:text-[#142019]'
                  }`}
                >
                  {pumpModeLabel(language, m)}
                </button>
              ))}
            </div>
          </div>

          {/* Live Counters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[#F6F8F5] border border-[#E6EEE5]">
            <div>
              <div className="text-xs text-[#5E7064] flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5" /> {isKn ? 'ಉಳಿದ ಸಮಯ' : 'Timer Remaining'}
              </div>
              <div className="font-mono text-2xl font-semibold text-[#142019] mt-1 tabular-nums">
                {selectedField.pumpRunning ? formatClock(remainingSec) : `${durationInput}:00`}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5E7064] flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5" /> {isKn ? 'ನೀರಿನ ಹರಿವು' : 'Live Flow Rate'}
              </div>
              <div className="font-mono text-2xl font-semibold text-[#142019] mt-1 tabular-nums">
                {selectedField.pumpRunning
                  ? `${selectedField.flowRateLpm} ${t(language, 'liters_per_min')}`
                  : `0 ${t(language, 'liters_per_min')}`}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5E7064] flex items-center gap-1.5">
                <Power className="w-3.5 h-3.5" /> {isKn ? 'ಈ ಅವಧಿಯ ನೀರು' : 'Est. Session Volume'}
              </div>
              <div className="font-mono text-2xl font-semibold text-[#142019] mt-1 tabular-nums">
                {formatNum(language, liveWaterUsed)} {t(language, 'liters_short')}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ನೀರಾವರಿ ಸಮಯ (ನಿಮಿಷಗಳು)' : 'Irrigation Timer (Minutes)'}
              </label>
              <input
                type="number"
                min={1}
                max={180}
                disabled={selectedField.pumpRunning}
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-mono disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ನಿಯಂತ್ರಣ ವಿಧಾನ' : 'Actuator Target Architecture'}
              </label>
              <select
                value={targetType}
                disabled={selectedField.pumpRunning}
                onChange={(e) =>
                  setTargetType(e.target.value as 'SIMULATED_PUMP' | 'FUTURE_ESP32_RELAY')
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm bg-white disabled:opacity-50"
              >
                <option value="SIMULATED_PUMP">
                  {isKn ? 'ಸಾಫ್ಟ್‌ವೇರ್ ಪಂಪ್ ಸಿಮ್ಯುಲೇಷನ್ (ಸಕ್ರಿಯ)' : 'Software Pump Simulation (Active)'}
                </option>
                <option value="FUTURE_ESP32_RELAY">
                  {isKn ? 'ಭವಿಷ್ಯದ ESP32 ರಿಲೇ (ಸುರಕ್ಷತಾ ಲಾಕ್)' : 'Future ESP32 Relay (Safety Locked)'}
                </option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!selectedField.pumpRunning ? (
              <button
                onClick={() => setConfirmAction('start')}
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-60 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {t(language, 'start_pump')}
              </button>
            ) : (
              <button
                onClick={() => setConfirmAction('stop')}
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                <Square className="w-4 h-4" />
                {t(language, 'stop_pump')}
              </button>
            )}

            {decision?.decision === 'IRRIGATE_NOW' && !selectedField.pumpRunning && (
              <button
                onClick={() => {
                  setDurationInput(String(decision.recommendedDurationMinutes || 15));
                  setConfirmAction('start');
                }}
                className="px-4 py-3 rounded-lg border border-[#1E5631] text-[#1E5631] text-xs font-medium hover:bg-[#E8F5E9] cursor-pointer"
              >
                {isKn
                  ? `AI ಸಲಹೆ ಸಮಯ ಬಳಸಿ (${decision.recommendedDurationMinutes} ನಿಮಿಷ)`
                  : `Apply AI Duration (${decision.recommendedDurationMinutes} min)`}
              </button>
            )}
          </div>

          {/* Inline Action Confirmation */}
          {confirmAction && (
            <div className="p-4 rounded-xl bg-[#EEF6F0] border border-[#1E5631]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#142019]">
                <p className="font-semibold">
                  {confirmAction === 'start'
                    ? isKn
                      ? `${durationInput} ನಿಮಿಷಗಳಿಗೆ ಪಂಪ್ ಪ್ರಾರಂಭಿಸಬೇಕೇ?`
                      : `Confirm starting simulated pump for ${durationInput} min?`
                    : isKn
                      ? 'ಚಾಲನೆಯಲ್ಲಿರುವ ನೀರಾವರಿಯನ್ನು ನಿಲ್ಲಿಸಬೇಕೇ?'
                      : 'Confirm stopping active irrigation simulation?'}
                </p>
                <p className="text-[#4A5B50] mt-0.5">
                  {confirmAction === 'start'
                    ? isKn
                      ? `${selectedField.name} ಗೆ ಅಂದಾಜು ನೀರು: ${formatNum(language, Number(durationInput || 15) * selectedField.flowRateLpm)} ಲೀ.`
                      : `Est. water: ${formatNum(language, Number(durationInput || 15) * selectedField.flowRateLpm)} L on ${selectedField.name}.`
                    : isKn
                      ? `ಬಳಸಿದ ನೀರು (~${formatNum(language, liveWaterUsed)} ಲೀ) ನಿಮ್ಮ ದಾಖಲೆಯಲ್ಲಿ ಉಳಿಯುತ್ತದೆ.`
                      : `Elapsed volume (~${formatNum(language, liveWaterUsed)} L) will be saved to your irrigation logs.`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleConfirm}
                  disabled={busy}
                  className="px-4 py-2 rounded-lg bg-[#1E5631] text-white text-xs font-medium cursor-pointer"
                >
                  {busy ? (isKn ? 'ಪರಿಶೀಲಿಸುತ್ತಿದೆ...' : 'Validating...') : t(language, 'confirm')}
                </button>
                <button
                  onClick={() => setConfirmAction(null)}
                  className="px-3 py-2 rounded-lg bg-white border border-[#CED9CC] text-xs text-[#4A5B50] cursor-pointer"
                >
                  {t(language, 'cancel')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Safety Interlocks & Tank Monitor */}
        <div className="lg:col-span-5 bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-5">
          <div>
            <h3 className="font-display text-base font-semibold text-[#142019]">
              {isKn ? 'ಸ್ವಯಂಚಾಲಿತ ಸುರಕ್ಷತಾ ಪರಿಶೀಲನೆಗಳು' : 'Automatic Safety Interlocks'}
            </h3>
            <p className="text-xs text-[#5E7064] mt-0.5">
              {selectedField.pumpMode === 'AUTOMATIC'
                ? isKn
                  ? 'ಸ್ವಯಂಚಾಲಿತ ಮೋಡ್ ಈ ನಾಲ್ಕು ಸುರಕ್ಷತಾ ನಿಯಮಗಳನ್ನು ನಿರಂತರವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತದೆ.'
                  : 'Automatic mode monitors these checks continuously before starting water flow.'
                : isKn
                  ? 'ಎಲ್ಲಾ ಸುರಕ್ಷತಾ ನಿಯಮಗಳು ಸರಿಯಿದ್ದಾಗ ಸ್ವಯಂ ನೀರಾವರಿ ನಡೆಯಲು ಸ್ವಯಂಚಾಲಿತ ಮೋಡ್ ಆಯ್ಕೆಮಾಡಿ.'
                  : 'Switch to Automatic mode to let the deterministic decision engine trigger watering when all checks pass.'}
            </p>
          </div>

          <div className="space-y-3">
            {safetyChecks.map((chk) => (
              <div
                key={chk.label}
                className="flex items-center justify-between gap-3 py-2.5 border-b border-[#EEF2ED] last:border-0 text-xs"
              >
                <div className="flex items-center gap-2">
                  {chk.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-[#1E5631] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span className="font-medium text-[#142019]">{chk.label}</span>
                </div>
                <span className="font-mono text-[#5E7064] tabular-nums">{chk.detail}</span>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-[#142019]">{t(language, 'tank_level')}</span>
              <span className="font-mono font-semibold tabular-nums">
                {tankLevel.toFixed(0)}% (
                {formatNum(language, Math.round((tankLevel / 100) * farm.tankCapacityLiters))}{' '}
                {t(language, 'liters_short')})
              </span>
            </div>
            <div className="h-3 bg-[#EEF2ED] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  tankLevel < 20 ? 'bg-red-600' : tankLevel < 40 ? 'bg-amber-500' : 'bg-[#1E5631]'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, tankLevel))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Activity History */}
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
        <h3 className="font-display text-base font-semibold text-[#142019] mb-4">
          {isKn
            ? `ನೀರಾವರಿ ಇತಿಹಾಸ — ${selectedField.name} (${fieldLogs.length})`
            : `Irrigation Activity History — ${selectedField.name} (${fieldLogs.length})`}
        </h3>
        {fieldLogs.length === 0 ? (
          <p className="text-sm text-[#6E7F74] py-6 text-center">
            {isKn
              ? 'ಈ ತಾಕಿಗೆ ಇನ್ನೂ ಯಾವುದೇ ನೀರಾವರಿ ದಾಖಲಾಗಿಲ್ಲ.'
              : 'No completed irrigation runs for this field yet.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DCE5DA] text-[#5E7064]">
                  <th className="py-2 pr-4 font-semibold">{isKn ? 'ಸಮಯ' : 'Timestamp'}</th>
                  <th className="py-2 pr-4 font-semibold">{isKn ? 'ಮೋಡ್' : 'Mode / Source'}</th>
                  <th className="py-2 pr-4 font-semibold">{isKn ? 'ಸ್ಥಿತಿ' : 'Status'}</th>
                  <th className="py-2 pr-4 font-semibold text-right">
                    {isKn ? 'ಅವಧಿ' : 'Duration'}
                  </th>
                  <th className="py-2 pr-4 font-semibold text-right">
                    {isKn ? 'ಬಳಸಿದ ನೀರು' : 'Est. Water'}
                  </th>
                  <th className="py-2 font-semibold text-right">
                    {isKn ? 'ತೇವಾಂಶ ಬದಲಾವಣೆ' : 'Moisture Change'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2ED] font-mono tabular-nums">
                {fieldLogs.slice(0, 15).map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 pr-4 text-[#4A5B50] font-sans">
                      {formatDateTime(language, l.createdAtMs)}
                    </td>
                    <td className="py-2.5 pr-4 font-sans text-[#142019]">
                      {pumpModeLabel(language, l.mode)} ·{' '}
                      {l.source === 'SIMULATED_PUMP'
                        ? isKn
                          ? 'ಸಿಮ್ಯುಲೇಷನ್ ಪಂಪ್'
                          : 'Simulated Pump'
                        : isKn
                          ? 'ESP32 ರಿಲೇ'
                          : 'Hardware Relay'}
                    </td>
                    <td className="py-2.5 pr-4 font-sans font-medium text-[#1E5631]">
                      {logStatusLabel(language, l.status)}
                    </td>
                    <td className="py-2.5 pr-4 text-right">
                      {l.durationMinutes} {t(language, 'minutes_short')}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-semibold">
                      {formatNum(language, Math.round(l.waterConsumedLiters))}{' '}
                      {t(language, 'liters_short')}
                    </td>
                    <td className="py-2.5 text-right text-[#4A5B50]">
                      {l.moistureBefore.toFixed(1)}% → {l.moistureAfter.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
