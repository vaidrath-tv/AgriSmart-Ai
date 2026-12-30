import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  CloudRain,
  CloudSun,
  Cpu,
  Droplets,
  Gauge,
  Leaf,
  Loader2,
  Play,
  Power,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Square,
  Thermometer,
  WifiOff,
  Wind,
  Zap,
} from 'lucide-react';
import {
  CropHealthPlant,
  DashboardLoadingSkeleton,
  PumpPipeFlow,
  SoilMoistureGauge,
  WaterTankWave,
  WeatherSkeleton,
} from '../FarmingAnimations';
import { CROP_PROFILES } from '../../data/cropProfiles';
import {
  cropLabel,
  decisionTitle,
  formatDate,
  formatDateTime,
  formatTemperature,
  formatTime,
  formatVolume,
  logStatusLabel,
  operatingModeLabel,
  pumpModeLabel,
  severityLabel,
  soilLabel,
  stageLabel,
  t,
} from '../../data/translations';
import { computeWaterSavings } from '../../services/irrigationEngine';
import type {
  AppNotification,
  DashboardPage,
  Farm,
  Field,
  IrrigationDecisionResult,
  IrrigationLog,
  LanguageCode,
  OperatingMode,
  RegisteredDevice,
  SensorReading,
  UnitSystem,
  WeatherData,
} from '../../types';

type HealthLevel = 'GOOD' | 'WARNING' | 'CRITICAL' | 'UNKNOWN';
type ChartRange = '24h' | '7d' | '30d';

const MAX_RUNTIME_OPTIONS = [10, 15, 20, 30, 45, 60, 90, 120];
const ASSUMED_PUMP_KW = 0.746; // Typical 1 HP smallholder irrigation pump (clearly shown as estimate)

interface DashboardOverviewProps {
  farmerName: string;
  language: LanguageCode;
  units: UnitSystem;
  operatingMode: OperatingMode;
  farm: Farm | null;
  field: Field | null;
  fields: Field[];
  onSelectField: (fieldId: string) => void;
  currentReading: SensorReading | null;
  sensorOnline: boolean;
  isHardwareActive: boolean;
  linkedDevice: RegisteredDevice | null;
  history: SensorReading[];
  decision: IrrigationDecisionResult | null;
  logs: IrrigationLog[];
  notifications: AppNotification[];
  todayWaterLiters: number;
  weather: WeatherData | null;
  weatherLoading?: boolean;
  weatherError?: string;
  onRefreshWeather?: (location: string) => void;
  pumpElapsedSec?: number;
  pumpTargetMin?: number;
  onChangePumpMode?: (mode: 'MANUAL' | 'AUTOMATIC') => void;
  onStartPumpWithDuration?: (durationMinutes: number) => void;
  onStopPumpNow?: () => void;
  onNavigate: (page: DashboardPage) => void;
  onQuickPumpToggle: () => void;
  workspaceLoading?: boolean;
  workspaceError?: string;
  onRetryWorkspace?: () => void;
}

function getStatusBadge(language: LanguageCode, level: HealthLevel) {
  const isKn = language === 'kn';
  if (level === 'GOOD') {
    return {
      label: isKn ? 'ಉತ್ತಮ' : 'Good',
      className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      dotClass: 'bg-emerald-600',
    };
  }
  if (level === 'WARNING') {
    return {
      label: isKn ? 'ಎಚ್ಚರಿಕೆ' : 'Warning',
      className: 'bg-amber-50 text-amber-900 border-amber-200',
      dotClass: 'bg-amber-500',
    };
  }
  if (level === 'CRITICAL') {
    return {
      label: isKn ? 'ಗಂಭೀರ' : 'Critical',
      className: 'bg-red-50 text-red-800 border-red-200',
      dotClass: 'bg-red-600',
    };
  }
  return {
    label: isKn ? 'ಡೇಟಾ ಇಲ್ಲ' : 'No data',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  };
}

function classifyMoistureHealth(
  val: number,
  targetMin: number,
  targetMax: number
): HealthLevel {
  if (val < Math.max(15, targetMin - 10) || val > targetMax + 15) return 'CRITICAL';
  if (val < targetMin || val > targetMax) return 'WARNING';
  return 'GOOD';
}

function classifyTempHealth(val: number, optMin: number, optMax: number): HealthLevel {
  if (val < optMin - 8 || val > optMax + 8) return 'CRITICAL';
  if (val < optMin || val > optMax) return 'WARNING';
  return 'GOOD';
}

function classifyHumidityHealth(val: number): HealthLevel {
  if (val < 25 || val > 92) return 'CRITICAL';
  if (val < 40 || val > 82) return 'WARNING';
  return 'GOOD';
}

function classifyTankHealth(val: number): HealthLevel {
  if (val < 15) return 'CRITICAL';
  if (val < 35) return 'WARNING';
  return 'GOOD';
}

function getAdviceTimingText(
  language: LanguageCode,
  decision: IrrigationDecisionResult | null
): string {
  const isKn = language === 'kn';
  if (!decision) return isKn ? 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...' : 'Evaluating...';
  switch (decision.decision) {
    case 'IRRIGATE_NOW':
      return isKn ? 'ಈಗಲೇ (ಬೆಳಿಗ್ಗೆ ಅಥವಾ ಸಂಜೆ ಉತ್ತಮ)' : 'Now (early morning or evening best)';
    case 'DELAY_RAIN':
      return isKn ? '6–12 ಗಂಟೆಗಳ ನಂತರ (ಮಳೆಯ ಬಳಿಕ)' : 'In 6–12 hours (after expected rain)';
    case 'CHECK_TANK_LOW':
      return isKn ? 'ಟ್ಯಾಂಕ್ 20%+ ತುಂಬಿದ ನಂತರ' : 'After tank is refilled above 20%';
    case 'SENSOR_UNAVAILABLE':
      return isKn ? 'ಸೆನ್ಸರ್ ಮರುಸಂಪರ್ಕಗೊಂಡ ನಂತರ' : 'Once sensor is back online';
    default:
      return isKn ? '4–6 ಗಂಟೆಗಳಲ್ಲಿ ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ' : 'No watering now (recheck in 4–6 hrs)';
  }
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  farmerName,
  language,
  units,
  operatingMode,
  farm,
  field,
  fields,
  onSelectField,
  currentReading,
  sensorOnline,
  isHardwareActive,
  linkedDevice,
  history,
  decision,
  logs,
  notifications,
  todayWaterLiters,
  weather,
  weatherLoading = false,
  weatherError = '',
  onRefreshWeather,
  pumpElapsedSec = 0,
  pumpTargetMin = 15,
  onChangePumpMode,
  onStartPumpWithDuration,
  onStopPumpNow,
  onNavigate,
  onQuickPumpToggle,
  workspaceLoading = false,
  workspaceError = '',
  onRetryWorkspace,
}) => {
  const isKn = language === 'kn';
  const [chartRange, setChartRange] = useState<ChartRange>('24h');
  const [maxRunTimeMin, setMaxRunTimeMin] = useState<number>(15);

  const cropProfile = field ? CROP_PROFILES[field.cropType] || CROP_PROFILES.Other : null;

  // Filtered sensor moisture chart series for 24h / 7d / 30d
  const moistureChartData = useMemo(() => {
    const now = Date.now();
    const cutoffMs =
      chartRange === '24h'
        ? now - 24 * 3600_000
        : chartRange === '7d'
          ? now - 7 * 86400_000
          : now - 30 * 86400_000;

    const filtered = history.filter((r) => r.createdAtMs >= cutoffMs);
    if (filtered.length === 0) return [];

    // Downsample gently if there are many points so mobile chart stays legible
    const maxPts = chartRange === '24h' ? 24 : 30;
    const step = Math.max(1, Math.ceil(filtered.length / maxPts));
    return filtered
      .filter((_, idx) => idx % step === 0 || idx === filtered.length - 1)
      .map((r) => ({
        time:
          chartRange === '24h'
            ? formatTime(language, r.createdAtMs)
            : formatDate(language, new Date(r.createdAtMs), { month: 'short', day: 'numeric' }),
        moisture: Number(r.soilMoisture.toFixed(1)),
      }));
  }, [history, chartRange, language]);

  // Water usage chart series for 24h / 7d / 30d
  const waterChartData = useMemo(() => {
    if (!farm) return [];
    const now = Date.now();

    if (chartRange === '24h') {
      const cutoff = now - 24 * 3600_000;
      const hourlyBuckets = Array.from({ length: 6 }, (_, idx) => {
        const blockStart = cutoff + idx * 4 * 3600_000;
        const blockEnd = blockStart + 4 * 3600_000;
        const used = logs
          .filter((l) => l.createdAtMs >= blockStart && l.createdAtMs < blockEnd)
          .reduce((acc, l) => acc + l.waterConsumedLiters, 0);
        return {
          label: formatTime(language, blockEnd),
          used: Math.round(used),
          baseline: Math.round(farm.baselineDailyLiters / 6),
        };
      });
      return hourlyBuckets;
    }

    const daysCount = chartRange === '7d' ? 7 : 30;
    return Array.from({ length: daysCount }, (_, idx) => {
      const d = new Date(now - (daysCount - 1 - idx) * 86400_000);
      const dayKey = d.toISOString().slice(0, 10);
      const label =
        daysCount === 7
          ? formatDate(language, d, { weekday: 'short' })
          : formatDate(language, d, { day: 'numeric', month: 'short' });
      const used = logs
        .filter((l) => new Date(l.createdAtMs).toISOString().slice(0, 10) === dayKey)
        .reduce((acc, l) => acc + l.waterConsumedLiters, 0);
      return {
        label,
        used: Math.round(used),
        baseline: Math.round(farm.baselineDailyLiters),
      };
    });
  }, [farm, logs, chartRange, language]);

  const hasWaterDataInRange = waterChartData.some((d) => d.used > 0);

  // Estimated 7-day water & electricity savings (explicitly labeled as estimates)
  const savingsSummary = useMemo(() => {
    if (!farm || !field) return null;
    const sevenDaysAgo = Date.now() - 7 * 86400_000;
    const used7d = logs
      .filter((l) => l.createdAtMs >= sevenDaysAgo)
      .reduce((acc, l) => acc + l.waterConsumedLiters, 0);
    const baseline7d = Math.max(0, farm.baselineDailyLiters) * 7;
    const waterStats = computeWaterSavings(used7d, baseline7d);

    const flowRate = field.flowRateLpm > 0 ? field.flowRateLpm : 40;
    const savedHours = waterStats.savedLiters / (flowRate * 60);
    const savedKwh = Math.round(savedHours * ASSUMED_PUMP_KW * 10) / 10;

    return {
      used7d: Math.round(used7d),
      baseline7d: Math.round(baseline7d),
      savedLiters: waterStats.savedLiters,
      savedPct: waterStats.savedPct,
      overBaseline: waterStats.overBaseline,
      savedKwh,
    };
  }, [farm, field, logs]);

  if (workspaceLoading) {
    return <DashboardLoadingSkeleton />;
  }

  if (workspaceError && !farm) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-10 text-center max-w-xl mx-auto my-12">
        <div className="w-11 h-11 rounded-full bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-3">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <h2 className="font-display text-xl font-semibold text-[#142019] mb-2">
          {language === 'kn' ? 'ಹೊಲದ ಡೇಟಾ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ' : 'Unable to load your farm data'}
        </h2>
        <p className="text-sm text-[#5E7064] mb-6 leading-relaxed">{workspaceError}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {onRetryWorkspace && (
            <button
              onClick={onRetryWorkspace}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              {language === 'kn' ? 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ' : 'Retry'}
            </button>
          )}
          <button
            onClick={() => onNavigate('farm')}
            className="min-h-[44px] px-5 py-2.5 rounded-lg border border-[#DCE5DA] text-[#2C3E32] text-sm font-medium hover:bg-[#F6F8F5] transition-colors cursor-pointer"
          >
            {language === 'kn' ? 'ನನ್ನ ಹೊಲ ತೆರೆಯಿರಿ' : 'Open My Farm'}
          </button>
        </div>
      </div>
    );
  }

  if (!farm) {
    return (
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-10 text-center max-w-xl mx-auto my-12">
        <h2 className="font-display text-2xl font-semibold text-[#142019] mb-2">
          {t(language, 'dash_empty_title')}
        </h2>
        <p className="text-sm text-[#5E7064] mb-6 leading-relaxed">
          {t(language, 'dash_empty_sub')}
        </p>
        <button
          onClick={() => onNavigate('farm')}
          className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] transition-colors cursor-pointer"
        >
          {t(language, 'dash_empty_btn')}
        </button>
      </div>
    );
  }

  if (!field) {
    return (
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-10 text-center max-w-xl mx-auto my-12">
        <h2 className="font-display text-2xl font-semibold text-[#142019] mb-2">
          {language === 'kn'
            ? `${farm.name} ಗಾಗಿ ನಿಮ್ಮ ಮೊದಲ ತಾಕು ಸೇರಿಸಿ`
            : `Add your first field for ${farm.name}`}
        </h2>
        <p className="text-sm text-[#5E7064] mb-6 leading-relaxed">
          {workspaceError
            ? workspaceError
            : language === 'kn'
              ? 'ನಿಮ್ಮ ಹೊಲ ಉಳಿಸಲಾಗಿದೆ. ಈಗ ಬೆಳೆ, ಮಣ್ಣು ಮತ್ತು ತೇವಾಂಶ ಗುರಿಗಳೊಂದಿಗೆ ಕನಿಷ್ಠ ಒಂದು ತಾಕು ಸೇರಿಸಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಪ್ರಾರಂಭಿಸಿ.'
              : 'Your farm is saved. Add at least one field plot with crop and soil details to start seeing readings and irrigation advice.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('farm')}
            className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] transition-colors cursor-pointer"
          >
            {language === 'kn' ? 'ತಾಕು ಸೇರಿಸಿ' : 'Add field in My Farm'}
          </button>
          {workspaceError && onRetryWorkspace && (
            <button
              onClick={onRetryWorkspace}
              className="min-h-[46px] px-5 py-2.5 rounded-lg border border-[#DCE5DA] text-[#2C3E32] text-sm font-medium hover:bg-[#F6F8F5] transition-colors cursor-pointer"
            >
              {language === 'kn' ? 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ' : 'Retry'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Health levels for the 5 sensor cards
  const hasLiveOrValidReading = Boolean(sensorOnline && currentReading);
  const moistureHealth: HealthLevel = hasLiveOrValidReading
    ? classifyMoistureHealth(
        currentReading!.soilMoisture,
        field.targetMoistureMin,
        field.targetMoistureMax
      )
    : 'UNKNOWN';
  const soilTempHealth: HealthLevel =
    hasLiveOrValidReading && cropProfile
      ? classifyTempHealth(
          currentReading!.soilTemperature,
          cropProfile.optimalTempMin - 4,
          cropProfile.optimalTempMax
        )
      : 'UNKNOWN';
  const airTempHealth: HealthLevel =
    hasLiveOrValidReading && cropProfile
      ? classifyTempHealth(
          currentReading!.airTemperature,
          cropProfile.optimalTempMin,
          cropProfile.optimalTempMax + 2
        )
      : 'UNKNOWN';
  const humidityHealth: HealthLevel = hasLiveOrValidReading
    ? classifyHumidityHealth(currentReading!.airHumidity)
    : 'UNKNOWN';
  const tankHealth: HealthLevel = hasLiveOrValidReading
    ? classifyTankHealth(currentReading!.waterTankLevel)
    : 'UNKNOWN';

  // Weather rain guidance
  const rainChanceNow = weather
    ? weather.current.precipitationProbabilityPct !== null
      ? Math.round(weather.current.precipitationProbabilityPct)
      : null
    : currentReading
      ? Math.round(currentReading.rainfallProbability)
      : null;
  const upcomingRainProbs = weather?.daily
    ? weather.daily
        .slice(0, 2)
        .map((d) => d.precipitationProbabilityMax)
        .filter((v): v is number => v !== null && Number.isFinite(v))
        .map((v) => Math.round(v))
    : [];
  const upcomingRainMax =
    upcomingRainProbs.length > 0 ? Math.max(...upcomingRainProbs) : rainChanceNow;
  const rainExpectedSoon = (upcomingRainMax ?? 0) >= 60;

  // Categorized Alerts Panel status
  const isDrySoil =
    hasLiveOrValidReading && currentReading!.soilMoisture < field.targetMoistureMin;
  const isLowTank = hasLiveOrValidReading && currentReading!.waterTankLevel < 20;
  const hasPumpProblem =
    (field.pumpRunning && !sensorOnline) ||
    (field.pumpRunning && hasLiveOrValidReading && currentReading!.waterTankLevel < 15) ||
    notifications.some(
      (n) =>
        !n.read &&
        n.severity === 'critical' &&
        (n.type === 'DEVICE_ALERT' || n.type === 'PUMP_STOPPED')
    );

  const alertCategories = [
    {
      id: 'dry-soil',
      label: isKn ? 'ಒಣ ಮಣ್ಣು' : 'Dry soil',
      active: isDrySoil,
      detail: !hasLiveOrValidReading
        ? isKn
          ? 'ಸೆನ್ಸರ್ ಆಫ್‌ಲೈನ್'
          : 'Waiting for reading'
        : isDrySoil
          ? isKn
            ? `${currentReading!.soilMoisture.toFixed(1)}% (ಗುರಿ ${field.targetMoistureMin}% ಕ್ಕಿಂತ ಕಡಿಮೆ)`
            : `${currentReading!.soilMoisture.toFixed(1)}% (below ${field.targetMoistureMin}% target)`
          : isKn
            ? 'ತೇವಾಂಶ ಸರಿಯಾಗಿದೆ'
            : 'Moisture within or above target',
      icon: Droplets,
      tone: isDrySoil ? 'warning' : hasLiveOrValidReading ? 'ok' : 'neutral',
    },
    {
      id: 'low-tank',
      label: isKn ? 'ಕಡಿಮೆ ಟ್ಯಾಂಕ್ ನೀರು' : 'Low tank',
      active: isLowTank,
      detail: !hasLiveOrValidReading
        ? isKn
          ? 'ಟ್ಯಾಂಕ್ ಮಟ್ಟ ಲಭ್ಯವಿಲ್ಲ'
          : 'Waiting for reading'
        : isLowTank
          ? isKn
            ? `${currentReading!.waterTankLevel.toFixed(0)}% ಉಳಿದಿದೆ (<15% ಪಂಪ್ ನಿಲ್ಲುತ್ತದೆ)`
            : `${currentReading!.waterTankLevel.toFixed(0)}% left (auto-stop below 15%)`
          : isKn
            ? `${currentReading!.waterTankLevel.toFixed(0)}% ನೀರು ಸುರಕ್ಷಿತವಾಗಿದೆ`
            : `${currentReading!.waterTankLevel.toFixed(0)}% level is safe`,
      icon: Gauge,
      tone: isLowTank ? 'critical' : hasLiveOrValidReading ? 'ok' : 'neutral',
    },
    {
      id: 'pump-problem',
      label: isKn ? 'ಪಂಪ್ ಸಮಸ್ಯೆ' : 'Pump problem',
      active: hasPumpProblem,
      detail: hasPumpProblem
        ? isKn
          ? 'ಪಂಪ್ ಸುರಕ್ಷತಾ ತಪಾಸಣೆ ಅಗತ್ಯವಿದೆ'
          : 'Pump safety alert — inspect tank or sensor'
        : isKn
          ? 'ಪಂಪ್ ಸಾಮಾನ್ಯವಾಗಿ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತಿದೆ'
          : 'No pump faults detected',
      icon: ShieldAlert,
      tone: hasPumpProblem ? 'critical' : 'ok',
    },
    {
      id: 'sensor-offline',
      label: isKn ? 'ಸೆನ್ಸರ್ ಆಫ್‌ಲೈನ್' : 'Sensor offline',
      active: !sensorOnline,
      detail: !sensorOnline
        ? isKn
          ? 'ESP32 / ಸೆನ್ಸರ್ ಸಂಪರ್ಕ ಕಡಿತ — ಸ್ವಯಂ ನೀರಾವರಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ'
          : 'ESP32 / sensor offline — auto irrigation paused'
        : isKn
          ? 'ಸೆನ್ಸರ್ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿದೆ'
          : 'Sensor reporting normally',
      icon: WifiOff,
      tone: !sensorOnline ? 'critical' : 'ok',
    },
  ] as const;

  const decisionTone =
    decision?.decision === 'IRRIGATE_NOW'
      ? 'bg-amber-50 border-amber-300 text-amber-950'
      : decision?.decision === 'CHECK_TANK_LOW' || decision?.decision === 'SENSOR_UNAVAILABLE'
        ? 'bg-red-50 border-red-300 text-red-950'
        : 'bg-[#EEF6F0] border-[#BBD6BF] text-[#143D22]';

  const estVolText = decision ? formatVolume(language, decision.estimatedWaterLiters, units) : '';
  const elapsedMin = Math.floor(pumpElapsedSec / 60);
  const elapsedSecRem = pumpElapsedSec % 60;

  const daysSinceSowing = (() => {
    const parsed = Date.parse(field.sowingDate);
    if (!Number.isFinite(parsed)) return null;
    const diff = Math.floor((Date.now() - parsed) / 86400_000);
    return diff >= 0 ? diff : null;
  })();

  const handlePumpStartClick = () => {
    if (field.pumpRunning) {
      if (onStopPumpNow) onStopPumpNow();
      else onQuickPumpToggle();
    } else if (onStartPumpWithDuration) {
      onStartPumpWithDuration(maxRunTimeMin);
    } else {
      onQuickPumpToggle();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row with Device Status + Live/Simulated Label */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#5E7064]">
            {farm.name} · {farm.location}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019] tracking-tight">
            {t(language, 'welcome')}, {farmerName}
          </h1>

          {/* Clear Device Status & Live vs Simulated Pill */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${
                isHardwareActive
                  ? 'bg-[#EEF6F0] text-[#143D22] border-[#9EC7A4]'
                  : 'bg-amber-50 text-amber-900 border-amber-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${isHardwareActive ? 'bg-[#1E5631]' : 'bg-amber-500'}`}
              />
              {isHardwareActive ? (isKn ? 'ಲೈವ್ (ESP32)' : 'Live (ESP32)') : isKn ? 'ಸಿಮ್ಯುಲೇಟೆಡ್ ಡೇಟಾ' : 'Simulated'}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                sensorOnline
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              {sensorOnline ? t(language, 'sensor_online') : t(language, 'sensor_offline')}
              {linkedDevice ? ` · ${linkedDevice.deviceName}` : ''}
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono text-[#3B4C41] bg-[#F1F5F0] border border-[#DCE5DA] tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#5E7064]" />
              {currentReading
                ? formatTime(language, currentReading.createdAtMs, true)
                : t(language, 'no_data')}
            </span>

            <span className="text-xs text-[#5E7064]">
              {operatingModeLabel(language, operatingMode)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={isKn ? 'ತಾಕು ಆಯ್ಕೆಮಾಡಿ' : 'Select field'}
            value={field.id}
            onChange={(e) => onSelectField(e.target.value)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-white border border-[#CED9CC] text-sm font-medium text-[#142019] focus:outline-none focus:ring-2 focus:ring-[#1E5631]/25"
          >
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({cropLabel(language, f.cropType)} · {soilLabel(language, f.soilType)})
              </option>
            ))}
          </select>

          <button
            onClick={() => onNavigate('advisor')}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {t(language, 'run_advisor')}
          </button>
        </div>
      </div>

      {/* Sensor Offline Safety Banner */}
      {!sensorOnline && (
        <div
          role="alert"
          className="as-alert-slide p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-900">
                {t(language, 'dash_sensor_offline_title')}
              </p>
              <p className="text-xs text-red-800 mt-0.5">
                {operatingMode === 'HARDWARE'
                  ? t(language, 'dash_sensor_offline_hw')
                  : t(language, 'dash_sensor_offline_sim')}
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate(operatingMode === 'HARDWARE' ? 'devices' : 'soil')}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white border border-red-300 text-xs font-semibold text-red-900 hover:bg-red-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(language, 'dash_inspect_sensor')}
          </button>
        </div>
      )}

      {/* TOP PRIORITY: Pump Status + Controls & AI Irrigation Advice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* AI Irrigation Advice (Whether, When, How long, Why) */}
        <div className={`lg:col-span-7 border rounded-xl p-5 sm:p-6 ${decisionTone}`}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
            <div className="space-y-1">
              <p className="text-xs font-bold tracking-wide uppercase opacity-80">
                {t(language, 'dash_ai_rec_label')} ·{' '}
                {isHardwareActive
                  ? isKn
                    ? 'ಲೈವ್'
                    : 'Live'
                  : isKn
                    ? 'ಸಿಮ್ಯುಲೇಟೆಡ್'
                    : 'Simulated'}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug">
                {decision
                  ? decisionTitle(
                      language,
                      decision.decision,
                      decision.recommendedDurationMinutes,
                      estVolText
                    )
                  : isKn
                    ? 'ಸಲಹೆ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...'
                    : 'Preparing irrigation advice...'}
              </h2>
            </div>

            <button
              onClick={() => onNavigate('advisor')}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-black/15 text-xs font-semibold text-[#142019] hover:bg-white/80 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'dash_explain_gemini')}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {decision ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
                <div className="p-3 rounded-lg bg-white/75 border border-black/10">
                  <p className="text-[11px] font-semibold opacity-75">
                    {isKn ? 'ನೀರು ಹಾಯಿಸಬೇಕೇ?' : 'Irrigate?'}
                  </p>
                  <p className="text-sm font-bold mt-0.5">
                    {decision.shouldIrrigate
                      ? isKn
                        ? 'ಹೌದು — ನೀರು ಬೇಕು'
                        : 'Yes — Needed'
                      : isKn
                        ? 'ಬೇಡ — ಈಗ ನಿಲ್ಲಿಸಿ'
                        : 'No — Hold'}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-white/75 border border-black/10">
                  <p className="text-[11px] font-semibold opacity-75">
                    {isKn ? 'ಯಾವಾಗ?' : 'When?'}
                  </p>
                  <p className="text-sm font-bold mt-0.5 leading-snug">
                    {getAdviceTimingText(language, decision)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-white/75 border border-black/10">
                  <p className="text-[11px] font-semibold opacity-75">
                    {isKn ? 'ಎಷ್ಟು ಹೊತ್ತು?' : 'How long?'}
                  </p>
                  <p className="text-sm font-bold mt-0.5 tabular-nums">
                    {decision.recommendedDurationMinutes > 0
                      ? `${decision.recommendedDurationMinutes} ${t(language, 'minutes_short')} (${estVolText})`
                      : isKn
                        ? '0 ನಿಮಿಷ'
                        : '0 min'}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-sm leading-relaxed">
                <p>
                  <span className="font-semibold">{isKn ? 'ಕಾರಣ: ' : 'Why: '}</span>
                  {decision.ruleSummary}
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm opacity-80">
              {isKn
                ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ಹವಾಮಾನ ಡೇಟಾ ಬಂದ ನಂತರ AI ಸಲಹೆ ಇಲ್ಲಿ ತೋರಿಸುತ್ತದೆ.'
                : 'AI irrigation advice will appear once sensor and weather data are available.'}
            </p>
          )}
        </div>

        {/* Pump Status & Controls */}
        <div className="lg:col-span-5 bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#5E7064]">{t(language, 'pump_status')}</p>
                <div className="flex items-center gap-2.5 mt-1">
                  <span
                    className={`w-3.5 h-3.5 rounded-full ${
                      field.pumpRunning ? 'bg-emerald-600 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  <span
                    className={`font-display text-2xl font-bold ${
                      field.pumpRunning ? 'text-[#143D22]' : 'text-[#142019]'
                    }`}
                  >
                    {field.pumpRunning ? t(language, 'pump_running') : t(language, 'pump_idle')}
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-[#F2F6F1] border border-[#DCE5DA] text-xs font-semibold text-[#143D22]">
                {pumpModeLabel(language, field.pumpMode)}
              </span>
            </div>

            {/* Water drops flow along pipe ONLY while pump is ON */}
            <div className="pt-0.5">
              <PumpPipeFlow
                running={field.pumpRunning}
                labelActive={isKn ? 'ನೀರು ಹರಿಯುತ್ತಿದೆ' : 'Flowing'}
                labelIdle={isKn ? 'ನೀರು ನಿಂತಿದೆ' : 'Idle'}
              />
            </div>

            {field.pumpRunning && (
              <div className="as-alert-slide p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-950 font-mono tabular-nums">
                <span>{isKn ? 'ಚಾಲನೆ ಸಮಯ' : 'Elapsed / Max'}</span>
                <span className="font-bold">
                  {elapsedMin}:{String(elapsedSecRem).padStart(2, '0')} / {pumpTargetMin}:00 min
                </span>
              </div>
            )}

            {/* Auto / Manual Mode Toggle */}
            <div className="grid grid-cols-2 gap-2">
              {(['MANUAL', 'AUTOMATIC'] as const).map((m) => {
                const active = field.pumpMode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChangePumpMode?.(m)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#143D22] text-white border-[#143D22]'
                        : 'bg-[#F6F8F5] text-[#2A3D31] border-[#CED9CC] hover:bg-[#EAF1E8]'
                    }`}
                  >
                    {pumpModeLabel(language, m)}
                  </button>
                );
              })}
            </div>

            {/* Max Run Time Selector */}
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="dash-max-runtime"
                className="text-xs font-semibold text-[#3B4C41] whitespace-nowrap"
              >
                {isKn ? 'ಗರಿಷ್ಠ ಚಾಲನೆ ಸಮಯ' : 'Max run time'}
              </label>
              <select
                id="dash-max-runtime"
                value={maxRunTimeMin}
                disabled={field.pumpRunning}
                onChange={(e) => setMaxRunTimeMin(Number(e.target.value))}
                className="min-h-[42px] px-3 py-1.5 rounded-lg border border-[#CED9CC] bg-white text-sm font-mono font-semibold text-[#142019] disabled:opacity-60"
              >
                {MAX_RUNTIME_OPTIONS.map((mins) => (
                  <option key={mins} value={mins}>
                    {mins} {t(language, 'minutes_short')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handlePumpStartClick}
              className={`btn-press w-full min-h-[50px] py-3 px-4 rounded-xl text-base font-bold flex items-center justify-center gap-2 cursor-pointer ${
                field.pumpRunning
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-[#1E5631] text-white hover:bg-[#143D22]'
              }`}
            >
              {field.pumpRunning ? <Square className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              {field.pumpRunning
                ? t(language, 'stop_pump')
                : isKn
                  ? `ಪಂಪ್ ಪ್ರಾರಂಭಿಸಿ (${maxRunTimeMin} ನಿ)`
                  : `Start Pump (${maxRunTimeMin} min)`}
            </button>

            <p className="text-[11px] text-[#5E7064] leading-snug">
              {isKn
                ? 'ಸುರಕ್ಷತೆ: ಟ್ಯಾಂಕ್ ನೀರು 15% ಗಿಂತ ಕಡಿಮೆಯಾದರೆ ಅಥವಾ ಸೆನ್ಸರ್ ಆಫ್‌ಲೈನ್ ಆದರೆ ಪಂಪ್ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ನಿಲ್ಲುತ್ತದೆ.'
                : 'Auto-stop safety: pump stops automatically if the tank drops below 15% or the sensor goes offline.'}
            </p>
          </div>
        </div>
      </div>

      {/* 5 Individual Sensor Cards with Good / Warning / Critical Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            key: 'soil-moisture',
            label: t(language, 'soil_moisture'),
            icon: Droplets,
            value: hasLiveOrValidReading ? `${currentReading!.soilMoisture.toFixed(1)}%` : '—',
            sub: t(language, 'dash_target_band', {
              min: field.targetMoistureMin,
              max: field.targetMoistureMax,
            }),
            badge: getStatusBadge(language, moistureHealth),
          },
          {
            key: 'soil-temp',
            label: isKn ? 'ಮಣ್ಣಿನ ತಾಪಮಾನ' : 'Soil Temperature',
            icon: Thermometer,
            value: hasLiveOrValidReading
              ? formatTemperature(language, currentReading!.soilTemperature, units)
              : '—',
            sub: cropProfile
              ? isKn
                ? `ಬೆಳೆ ಸೂಕ್ತ: ${cropProfile.optimalTempMin - 4}–${cropProfile.optimalTempMax}°C`
                : `Optimal: ${cropProfile.optimalTempMin - 4}–${cropProfile.optimalTempMax}°C`
              : '',
            badge: getStatusBadge(language, soilTempHealth),
          },
          {
            key: 'air-temp',
            label: isKn ? 'ಗಾಳಿಯ ತಾಪಮಾನ' : 'Air Temperature',
            icon: Thermometer,
            value: hasLiveOrValidReading
              ? formatTemperature(language, currentReading!.airTemperature, units)
              : '—',
            sub: cropProfile
              ? isKn
                ? `ಸೂಕ್ತ ಮಿತಿ: ${cropProfile.optimalTempMin}–${cropProfile.optimalTempMax + 2}°C`
                : `Good range: ${cropProfile.optimalTempMin}–${cropProfile.optimalTempMax + 2}°C`
              : '',
            badge: getStatusBadge(language, airTempHealth),
          },
          {
            key: 'humidity',
            label: t(language, 'air_humidity'),
            icon: Wind,
            value: hasLiveOrValidReading ? `${currentReading!.airHumidity.toFixed(0)}%` : '—',
            sub: isKn ? 'ಸೂಕ್ತ ಮಿತಿ: 40–82%' : 'Good range: 40–82%',
            badge: getStatusBadge(language, humidityHealth),
          },
          {
            key: 'tank',
            label: t(language, 'tank_level'),
            icon: Gauge,
            value: hasLiveOrValidReading ? `${currentReading!.waterTankLevel.toFixed(0)}%` : '—',
            sub: t(language, 'dash_capacity', {
              vol: formatVolume(language, farm.tankCapacityLiters, units),
            }),
            badge: getStatusBadge(language, tankHealth),
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className="card-lift bg-white border border-[#DCE5DA] rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#4A5B50] leading-tight">
                  {card.label}
                </span>
                <Icon className="w-4 h-4 text-[#1E5631] shrink-0" />
              </div>

              {card.key === 'soil-moisture' ? (
                <div className="flex items-end justify-between gap-2">
                  <div className="font-mono text-2xl font-bold text-[#142019] tabular-nums">
                    {card.value}
                  </div>
                  <SoilMoistureGauge
                    valuePct={hasLiveOrValidReading ? currentReading!.soilMoisture : null}
                    targetMin={field.targetMoistureMin}
                    targetMax={field.targetMoistureMax}
                    offline={!hasLiveOrValidReading}
                  />
                </div>
              ) : card.key === 'tank' ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="font-mono text-2xl font-bold text-[#142019] tabular-nums">
                    {card.value}
                  </div>
                  <WaterTankWave
                    levelPct={hasLiveOrValidReading ? currentReading!.waterTankLevel : null}
                    offline={!hasLiveOrValidReading}
                    className="w-11 h-12"
                  />
                </div>
              ) : (
                <div className="font-mono text-2xl font-bold text-[#142019] tabular-nums">
                  {card.value}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-bold ${card.badge.className}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${card.badge.dotClass}`} />
                  {card.badge.label}
                </span>
                <span className="text-[11px] text-[#5E7064] truncate">{card.sub}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Weather Forecast & Skip-Irrigation Advice + Alerts Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-display text-base font-semibold text-[#142019] flex items-center gap-2">
                <CloudSun className="w-4 h-4 text-[#1E5631]" />
                {isKn ? 'ಹವಾಮಾನ ಮತ್ತು ಮಳೆ ಮುನ್ಸೂಚನೆ' : 'Weather Forecast & Rain Advice'}
              </h2>
              <p className="text-xs text-[#5E7064] mt-0.5">
                {weather
                  ? weather.source === 'OPEN_METEO_LIVE'
                    ? isKn
                      ? `${weather.locationName} · ನೇರ Open-Meteo ಡೇಟಾ`
                      : `${weather.locationName} · Live Open-Meteo feed`
                    : isKn
                      ? `${weather.locationName} · ಮಾದರಿ ಹವಾಮಾನ ಡೇಟಾ`
                      : `${weather.locationName} · Sample fallback weather`
                  : farm.location}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {onRefreshWeather && (
                <button
                  type="button"
                  disabled={weatherLoading}
                  onClick={() => onRefreshWeather(farm.location)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#CED9CC] text-xs font-medium text-[#142019] hover:bg-[#F2F6F1] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
                  {isKn ? 'ನವೀಕರಿಸಿ' : 'Refresh'}
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('weather')}
                className="text-xs font-medium text-[#1E5631] hover:underline cursor-pointer"
              >
                {t(language, 'dash_view_all')}
              </button>
            </div>
          </div>

          {weatherLoading && !weather ? (
            <WeatherSkeleton />
          ) : weatherError && !weather ? (
            <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
              {weatherError}
            </div>
          ) : !weather ? (
            <p className="py-8 text-center text-sm text-[#5E7064]">
              {isKn
                ? 'ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ ಲಭ್ಯವಿಲ್ಲ. "ನವೀಕರಿಸಿ" ಬಟನ್ ಒತ್ತಿ.'
                : 'No weather forecast data yet. Tap Refresh to load the forecast.'}
            </p>
          ) : (
            <>
              {/* Rain skip banner */}
              <div
                className={`p-3.5 rounded-lg border flex items-start gap-2.5 text-sm ${
                  rainExpectedSoon
                    ? 'bg-sky-50 border-sky-300 text-sky-950'
                    : 'bg-[#F6F8F5] border-[#DCE5DA] text-[#142019]'
                }`}
              >
                <CloudRain
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    rainExpectedSoon ? 'text-sky-700' : 'text-[#5E7064]'
                  }`}
                />
                <div>
                  <p className="font-semibold">
                    {rainExpectedSoon
                      ? isKn
                        ? `ಮಳೆ ಸಾಧ್ಯತೆ ${upcomingRainMax}% — ಈಗ ನೀರಾವರಿ ಬಿಡಿ`
                        : `Rain expected (${upcomingRainMax}% chance) — Skip irrigation`
                      : rainChanceNow === null
                        ? isKn
                          ? 'ಇಂದಿನ ಮಳೆ ಸಾಧ್ಯತೆ: ಮಾಹಿತಿ ಇಲ್ಲ'
                          : 'Rain chance today: No data'
                        : isKn
                          ? `ಇಂದು ಮಳೆ ಸಾಧ್ಯತೆ: ${rainChanceNow}%`
                          : `Low rain chance today (${rainChanceNow}%)`}
                  </p>
                  <p className="text-xs opacity-85 mt-0.5">
                    {rainExpectedSoon
                      ? isKn
                        ? 'ಮಳೆ ಬರುವ ನಿರೀಕ್ಷೆಯಿರುವುದರಿಂದ ನೀರು ಮತ್ತು ವಿದ್ಯುತ್ ಉಳಿಸಲು ಪಂಪ್ ಆನ್ ಮಾಡಬೇಡಿ.'
                        : 'Hold off on running the pump to save water and electricity; recheck soil moisture after rain.'
                      : isKn
                        ? 'ಮಣ್ಣು ಒಣಗಿದ್ದರೆ ಅಗತ್ಯಕ್ಕೆ ತಕ್ಕಂತೆ ನೀರಾವರಿ ನಡೆಸಬಹುದು.'
                        : 'No heavy rain expected soon — water based on your soil moisture target.'}
                  </p>
                </div>
              </div>

              {/* 4-Day Forecast Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {weather.daily.slice(0, 4).map((day, idx) => (
                  <div
                    key={day.date}
                    className="p-3 rounded-lg bg-[#F6F8F5] border border-[#DCE5DA] text-center space-y-1"
                  >
                    <p className="text-xs font-semibold text-[#142019]">
                      {idx === 0
                        ? isKn
                          ? 'ಇಂದು'
                          : 'Today'
                        : formatDate(language, new Date(`${day.date}T00:00:00`), {
                            weekday: 'short',
                            day: 'numeric',
                          })}
                    </p>
                    <p className="font-mono text-sm font-bold text-[#142019] tabular-nums">
                      {day.tempMax !== null ? `${Math.round(day.tempMax)}°` : '—'} /{' '}
                      {day.tempMin !== null ? `${Math.round(day.tempMin)}°` : '—'}
                    </p>
                    <p
                      className={`text-xs font-semibold tabular-nums ${
                        (day.precipitationProbabilityMax ?? 0) >= 60
                          ? 'text-sky-700'
                          : 'text-[#5E7064]'
                      }`}
                    >
                      {day.precipitationProbabilityMax !== null
                        ? `${Math.round(day.precipitationProbabilityMax)}% ${isKn ? 'ಮಳೆ' : 'rain'}`
                        : '—'}
                    </p>
                    <p className="text-[11px] font-mono text-[#5E7064] tabular-nums">
                      {day.precipitationSumMm !== null
                        ? `${day.precipitationSumMm.toFixed(1)} mm`
                        : '—'}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#6E7F74] text-right mt-2">
                <a
                  href="https://open-meteo.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline hover:text-[#1E5631]"
                >
                  Weather data by Open-Meteo.com
                </a>{' '}
                (CC BY 4.0)
              </p>
            </>
          )}
        </div>

        {/* Dedicated Alerts Panel (Dry soil, Low tank, Pump problem, Sensor offline) */}
        <div className="lg:col-span-5 bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#142019] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1E5631]" />
              {isKn ? 'ಎಚ್ಚರಿಕೆಗಳು ಮತ್ತು ಸ್ಥಿತಿ' : 'Farm Alerts'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-medium text-[#1E5631] hover:underline cursor-pointer"
            >
              {t(language, 'dash_view_all')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {alertCategories.map((item, idx) => {
              const Icon = item.icon;
              const style =
                item.tone === 'critical'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : item.tone === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : item.tone === 'ok'
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700';
              return (
                <div
                  key={item.id}
                  style={{ animationDelay: `${idx * 65}ms` }}
                  className={`as-alert-slide p-3 rounded-lg border ${style}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      {item.label}
                    </span>
                    {item.tone === 'ok' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    ) : item.tone === 'critical' || item.tone === 'warning' ? (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    ) : null}
                  </div>
                  <p className="text-[11px] mt-1 leading-snug opacity-90">{item.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* History Charts with 24h / 7d / 30d Switcher */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#142019]">
              {isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ನೀರಿನ ಇತಿಹಾಸ' : 'History Charts'}
            </h2>
            <p className="text-xs text-[#5E7064]">
              {isHardwareActive ? t(language, 'hardware_badge') : t(language, 'simulated_badge')}
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[#CED9CC] bg-white p-1 self-start sm:self-auto">
            {(
              [
                { id: '24h', label: isKn ? '24 ಗಂಟೆ' : '24 Hours' },
                { id: '7d', label: isKn ? '7 ದಿನ' : '7 Days' },
                { id: '30d', label: isKn ? '30 ದಿನ' : '30 Days' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChartRange(opt.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  chartRange === opt.id
                    ? 'bg-[#143D22] text-white'
                    : 'text-[#3B4C41] hover:bg-[#F2F6F1]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6">
            <div className="mb-4">
              <h3 className="font-display text-base font-semibold text-[#142019]">
                {t(language, 'dash_moisture_history', { field: field.name })}
              </h3>
              <p className="text-xs text-[#5E7064]">
                {t(language, 'dash_target_band', {
                  min: field.targetMoistureMin,
                  max: field.targetMoistureMax,
                })}
              </p>
            </div>
            {moistureChartData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-sm text-[#5E7064] text-center px-4">
                {isKn
                  ? 'ಆಯ್ಕೆಮಾಡಿದ ಅವಧಿಗೆ ಯಾವುದೇ ತೇವಾಂಶ ರೀಡಿಂಗ್ ಲಭ್ಯವಿಲ್ಲ.'
                  : 'No soil moisture readings recorded for this time range yet.'}
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={moistureChartData}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#5E7064' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5E7064' }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 8,
                        borderColor: '#DCE5DA',
                        fontSize: 12,
                      }}
                    />
                    <ReferenceLine y={field.targetMoistureMin} stroke="#D97706" strokeDasharray="4 4" />
                    <ReferenceLine y={field.targetMoistureMax} stroke="#1E5631" strokeDasharray="4 4" />
                    <Area
                      key={`moisture-area-${chartRange}`}
                      type="monotone"
                      dataKey="moisture"
                      name={t(language, 'dash_chart_moisture')}
                      stroke="#1E5631"
                      strokeWidth={2}
                      fill="#4CA64F"
                      fillOpacity={0.18}
                      isAnimationActive={true}
                      animationDuration={650}
                      animationEasing="ease-out"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6">
            <div className="mb-4">
              <h3 className="font-display text-base font-semibold text-[#142019]">
                {isKn ? 'ನೀರಿನ ಬಳಕೆ' : 'Water Use'} ({chartRange})
              </h3>
              <p className="text-xs text-[#5E7064]">
                {t(language, 'dash_weekly_water_sub', {
                  vol: formatVolume(language, farm.baselineDailyLiters, units),
                })}
              </p>
            </div>
            {!hasWaterDataInRange ? (
              <div className="h-64 flex items-center justify-center text-sm text-[#5E7064] text-center px-4">
                {isKn
                  ? 'ಆಯ್ಕೆಮಾಡಿದ ಅವಧಿಗೆ ಯಾವುದೇ ನೀರಾವರಿ ಬಳಕೆ ದಾಖಲಾಗಿಲ್ಲ.'
                  : 'No irrigation water use logged for this time range yet.'}
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={waterChartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5E7064' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#5E7064' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 8,
                        borderColor: '#DCE5DA',
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      key={`water-base-${chartRange}`}
                      dataKey="baseline"
                      name={t(language, 'dash_chart_baseline')}
                      fill="#DCE5DA"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={true}
                      animationDuration={600}
                      animationEasing="ease-out"
                    />
                    <Bar
                      key={`water-used-${chartRange}`}
                      dataKey="used"
                      name={t(language, 'dash_chart_used')}
                      fill="#1E5631"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={true}
                      animationDuration={680}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Crop Profile & Estimated Savings Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Crop Profile Card with Moisture-Reactive Plant */}
        <div className="card-lift lg:col-span-6 bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CropHealthPlant
                moisturePct={hasLiveOrValidReading ? currentReading!.soilMoisture : null}
                targetMin={field.targetMoistureMin}
                offline={!hasLiveOrValidReading}
                sizeClassName="w-12 h-12"
              />
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold text-[#142019] flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-[#1E5631] shrink-0" />
                  <span className="truncate">
                    {isKn ? 'ಬೆಳೆ ವಿವರ (Crop Profile)' : 'Crop Profile'}
                  </span>
                </h2>
                <p className="text-[11px] text-[#5E7064] truncate">
                  {!hasLiveOrValidReading
                    ? isKn
                      ? 'ಸೆನ್ಸರ್ ಮಾಹಿತಿಗಾಗಿ ಕಾಯುತ್ತಿದೆ'
                      : 'Waiting for moisture reading'
                    : currentReading!.soilMoisture < Math.max(15, field.targetMoistureMin - 10)
                      ? isKn
                        ? 'ಬೆಳೆ ಒಣಗುತ್ತಿದೆ — ನೀರು ಅಗತ್ಯ'
                        : 'Dry stress — plant drooping'
                      : currentReading!.soilMoisture < field.targetMoistureMin
                        ? isKn
                          ? 'ಸ್ವಲ್ಪ ಬಾಯಾರಿಕೆಯಾಗಿದೆ'
                          : 'Slightly thirsty'
                        : isKn
                          ? 'ತೇವಾಂಶ ಉತ್ತಮ — ಬೆಳೆ ತಾಜಾವಾಗಿದೆ'
                          : 'Healthy & hydrated'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('farm')}
              className="btn-press text-xs font-medium text-[#1E5631] hover:underline shrink-0 cursor-pointer"
            >
              {isKn ? 'ಬದಲಿಸಿ' : 'Edit'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-[#F6F8F5] border border-[#DCE5DA]">
              <p className="text-[11px] font-medium text-[#5E7064]">
                {isKn ? 'ಬೆಳೆ' : 'Crop type'}
              </p>
              <p className="font-semibold text-[#142019] mt-0.5">
                {cropLabel(language, field.cropType)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[#F6F8F5] border border-[#DCE5DA]">
              <p className="text-[11px] font-medium text-[#5E7064] flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {isKn ? 'ಬಿತ್ತನೆ ದಿನಾಂಕ' : 'Sowing date'}
              </p>
              <p className="font-semibold text-[#142019] mt-0.5 font-mono text-xs sm:text-sm tabular-nums">
                {field.sowingDate || '—'}
              </p>
              {daysSinceSowing !== null && (
                <p className="text-[11px] text-[#5E7064]">
                  {isKn ? `${daysSinceSowing} ದಿನಗಳು` : `Day ${daysSinceSowing}`}
                </p>
              )}
            </div>
            <div className="p-3 rounded-lg bg-[#F6F8F5] border border-[#DCE5DA]">
              <p className="text-[11px] font-medium text-[#5E7064]">
                {isKn ? 'ಬೆಳವಣಿಗೆ ಹಂತ' : 'Growth stage'}
              </p>
              <p className="font-semibold text-[#142019] mt-0.5">
                {stageLabel(language, field.growthStage)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[#F6F8F5] border border-[#DCE5DA]">
              <p className="text-[11px] font-medium text-[#5E7064]">
                {isKn ? 'ಮಣ್ಣಿನ ವಿಧ' : 'Soil type'}
              </p>
              <p className="font-semibold text-[#142019] mt-0.5">
                {soilLabel(language, field.soilType)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[#F6F8F5] border border-[#DCE5DA] col-span-2 sm:col-span-2">
              <p className="text-[11px] font-medium text-[#5E7064]">
                {isKn ? 'ತೇವಾಂಶ ಗುರಿ ಮಿತಿ' : 'Moisture thresholds'}
              </p>
              <p className="font-semibold text-[#142019] mt-0.5 font-mono tabular-nums">
                {field.targetMoistureMin}% – {field.targetMoistureMax}% · {field.flowRateLpm}{' '}
                {t(language, 'liters_per_min')}
              </p>
            </div>
          </div>
        </div>

        {/* Savings Summary Card (Explicitly marked as Estimates) */}
        <div className="lg:col-span-6 bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="font-display text-base font-semibold text-[#142019] flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#1E5631]" />
              {isKn ? 'ಉಳಿತಾಯ ಸಾರಾಂಶ (7 ದಿನ)' : 'Savings Summary (7 days)'}
            </h2>
            <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900">
              {isKn ? 'ಅಂದಾಜು ಮಾತ್ರ' : 'Estimated'}
            </span>
          </div>

          {savingsSummary && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-[#EEF6F0] border border-[#CFE3D2]">
                  <p className="text-xs font-medium text-[#143D22] flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5" />
                    {isKn ? 'ಅಂದಾಜು ಉಳಿತಾಯವಾದ ನೀರು' : 'Est. Water Saved'}
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#143D22] mt-1 tabular-nums">
                    {savingsSummary.overBaseline ? '+' : ''}
                    {formatVolume(language, Math.abs(savingsSummary.savedLiters), units)}
                    {savingsSummary.overBaseline ? (isKn ? ' ಹೆಚ್ಚು' : ' over') : ''}
                  </p>
                  <p className="text-[11px] text-[#3B4C41] mt-1 tabular-nums">
                    {isKn
                      ? `ಬಳಕೆ: ${formatVolume(language, savingsSummary.used7d, units)} · ಸಾಮಾನ್ಯ: ${formatVolume(language, savingsSummary.baseline7d, units)}`
                      : `Used ${formatVolume(language, savingsSummary.used7d, units)} vs ${formatVolume(language, savingsSummary.baseline7d, units)} baseline`}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F6F8F5] border border-[#DCE5DA]">
                  <p className="text-xs font-medium text-[#3B4C41] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-600" />
                    {isKn ? 'ಅಂದಾಜು ಉಳಿತಾಯವಾದ ವಿದ್ಯುತ್' : 'Est. Electricity Saved'}
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#142019] mt-1 tabular-nums">
                    {Math.max(0, savingsSummary.savedKwh).toFixed(1)} kWh
                  </p>
                  <p className="text-[11px] text-[#5E7064] mt-1">
                    {isKn
                      ? `1 HP (0.75 kW) ಪಂಪ್ @ ${field.flowRateLpm} ಲೀ/ನಿ ಆಧಾರದ ಅಂದಾಜು.`
                      : `Estimate assuming 1 HP (~0.75 kW) pump at ${field.flowRateLpm} L/min.`}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#5E7064] pt-1">
                <span>
                  {isKn
                    ? `ಇಂದಿನ ನೀರಿನ ಬಳಕೆ: ${formatVolume(language, todayWaterLiters, units)}`
                    : `Today's water use: ${formatVolume(language, todayWaterLiters, units)}`}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="font-medium text-[#1E5631] hover:underline cursor-pointer"
                >
                  {isKn ? 'ವಿವರವಾದ ವಿಶ್ಲೇಷಣೆ' : 'Open analytics'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent Activities & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#142019]">
              {t(language, 'dash_recent_irrigation')}
            </h2>
            <button
              onClick={() => onNavigate('irrigation')}
              className="text-xs font-medium text-[#1E5631] hover:underline cursor-pointer"
            >
              {t(language, 'dash_view_control')}
            </button>
          </div>
          {logs.length === 0 ? (
            <p className="text-sm text-[#6E7F74] py-6 text-center">{t(language, 'dash_no_logs')}</p>
          ) : (
            <div className="divide-y divide-[#EEF2ED]">
              {logs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-[#142019] truncate">
                      {fields.find((f) => f.id === log.fieldId)?.name ||
                        t(language, 'dash_field_fallback')}{' '}
                      · {pumpModeLabel(language, log.mode)}
                    </p>
                    <p className="text-xs text-[#5E7064] truncate">
                      {logStatusLabel(language, log.status)} ·{' '}
                      {formatDateTime(language, log.createdAtMs)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 font-mono text-xs tabular-nums">
                    <div className="font-semibold text-[#142019]">
                      {formatVolume(language, log.waterConsumedLiters, units)}
                    </div>
                    <div className="text-[#5E7064]">
                      {log.durationMinutes} {t(language, 'minutes_short')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#142019] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1E5631]" />
              {t(language, 'dash_recent_notifs')}
            </h2>
            <button
              onClick={() => onNavigate('notifications')}
              className="text-xs font-medium text-[#1E5631] hover:underline cursor-pointer"
            >
              {t(language, 'dash_view_all')}
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-[#6E7F74] py-6 text-center">
              {t(language, 'dash_no_notifs')}
            </p>
          ) : (
            <div className="divide-y divide-[#EEF2ED]">
              {notifications.slice(0, 5).map((n) => (
                <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#142019]">
                      <span
                        className={`mr-1.5 text-xs font-semibold ${
                          n.severity === 'critical'
                            ? 'text-red-700'
                            : n.severity === 'warning'
                              ? 'text-amber-700'
                              : 'text-[#1E5631]'
                        }`}
                      >
                        [{severityLabel(language, n.severity)}]
                      </span>
                      {n.title}
                    </p>
                    <p className="text-xs text-[#5E7064] mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                  <span className="text-[11px] font-mono text-[#6E7F74] whitespace-nowrap shrink-0 tabular-nums">
                    {formatTime(language, n.createdAtMs)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
