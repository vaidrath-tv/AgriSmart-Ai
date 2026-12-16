import React from 'react';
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
  Cpu,
  Droplets,
  Gauge,
  Play,
  Power,
  Sparkles,
  Square,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  cropLabel,
  decisionTitle,
  formatDate,
  formatDateTime,
  formatTemperature,
  formatTime,
  formatVolume,
  logStatusLabel,
  moistureStatusLabel,
  operatingModeLabel,
  pumpModeLabel,
  severityLabel,
  soilLabel,
  t,
} from '../../data/translations';
import { classifyMoistureStatus } from '../../services/irrigationEngine';
import {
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
} from '../../types';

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
  onNavigate: (page: DashboardPage) => void;
  onQuickPumpToggle: () => void;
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
  onNavigate,
  onQuickPumpToggle,
}) => {
  if (!farm || !field) {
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
          className="px-5 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] transition-colors cursor-pointer"
        >
          {t(language, 'dash_empty_btn')}
        </button>
      </div>
    );
  }

  const moistureStatus = currentReading
    ? classifyMoistureStatus(
        currentReading.soilMoisture,
        field.targetMoistureMin,
        field.targetMoistureMax
      )
    : null;

  const moistureChartData = history.slice(-16).map((r) => ({
    time: formatTime(language, r.createdAtMs),
    moisture: r.soilMoisture,
    source: r.source,
  }));

  const weeklyData = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(Date.now() - (6 - idx) * 86400_000);
    const dayKey = d.toISOString().slice(0, 10);
    const label = formatDate(language, d, { weekday: 'short' });
    const used = logs
      .filter((l) => new Date(l.createdAtMs).toISOString().slice(0, 10) === dayKey)
      .reduce((acc, l) => acc + l.waterConsumedLiters, 0);
    return {
      day: label,
      used: Math.round(used),
      baseline: Math.round(farm.baselineDailyLiters),
    };
  });

  const decisionTone =
    decision?.decision === 'IRRIGATE_NOW'
      ? 'bg-amber-50 border-amber-200 text-amber-950'
      : decision?.decision === 'CHECK_TANK_LOW' || decision?.decision === 'SENSOR_UNAVAILABLE'
        ? 'bg-red-50 border-red-200 text-red-950'
        : 'bg-[#EEF6F0] border-[#CFE3D2] text-[#143D22]';

  const estVolText = decision ? formatVolume(language, decision.estimatedWaterLiters, units) : '';

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <p className="text-xs font-medium text-[#5E7064] mb-1">
            {farm.name} · {farm.location}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019] tracking-tight">
            {t(language, 'welcome')}, {farmerName}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4A5B50]">
            <span
              className={`font-semibold ${
                isHardwareActive ? 'text-[#1E5631]' : 'text-amber-800'
              }`}
            >
              {isHardwareActive ? t(language, 'hardware_badge') : t(language, 'simulated_badge')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t(language, 'dash_mode_label')}: {operatingModeLabel(language, operatingMode)}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={sensorOnline ? 'text-[#1E5631] font-medium' : 'text-red-700 font-medium'}
            >
              {t(language, 'sensor_status')}:{' '}
              {sensorOnline ? t(language, 'sensor_online') : t(language, 'sensor_offline')}
              {linkedDevice ? ` (${linkedDevice.deviceName})` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {t(language, 'last_update')}:{' '}
              {currentReading
                ? formatTime(language, currentReading.createdAtMs, true)
                : t(language, 'no_data')}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={language === 'kn' ? 'ತಾಕು ಆಯ್ಕೆಮಾಡಿ' : 'Select field'}
            value={field.id}
            onChange={(e) => onSelectField(e.target.value)}
            className="px-3.5 py-2.5 rounded-lg bg-white border border-[#CED9CC] text-sm font-medium text-[#142019] focus:outline-none focus:ring-2 focus:ring-[#1E5631]/25"
          >
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({cropLabel(language, f.cropType)} · {soilLabel(language, f.soilType)})
              </option>
            ))}
          </select>

          <button
            onClick={() => onNavigate('advisor')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {t(language, 'run_advisor')}
          </button>
        </div>
      </div>

      {/* Hardware Offline / Stale Warning */}
      {!sensorOnline && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
            className="px-3.5 py-2 rounded-lg bg-white border border-red-300 text-xs font-medium text-red-900 hover:bg-red-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(language, 'dash_inspect_sensor')}
          </button>
        </div>
      )}

      {/* Top 6 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-4">
          <div className="flex items-center justify-between text-[#5E7064] mb-2">
            <span className="text-xs font-medium">{t(language, 'soil_moisture')}</span>
            <Droplets className="w-4 h-4 text-[#1E5631]" />
          </div>
          <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
            {sensorOnline && currentReading ? `${currentReading.soilMoisture.toFixed(1)}%` : '—'}
          </div>
          <p className="text-xs text-[#5E7064] mt-1.5">
            {t(language, 'dash_target_band', {
              min: field.targetMoistureMin,
              max: field.targetMoistureMax,
            })}
            {moistureStatus && sensorOnline
              ? ` · ${moistureStatusLabel(language, moistureStatus)}`
              : ''}
          </p>
        </div>

        <div className="bg-white border border-[#DCE5DA] rounded-xl p-4">
          <div className="flex items-center justify-between text-[#5E7064] mb-2">
            <span className="text-xs font-medium">{t(language, 'temperature')}</span>
            <Thermometer className="w-4 h-4 text-[#1E5631]" />
          </div>
          <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
            {sensorOnline && currentReading
              ? formatTemperature(language, currentReading.soilTemperature, units)
              : '—'}
          </div>
          <p className="text-xs text-[#5E7064] mt-1.5">
            {t(language, 'dash_air_label')}{' '}
            {sensorOnline && currentReading
              ? formatTemperature(language, currentReading.airTemperature, units)
              : '—'}
          </p>
        </div>

        <div className="bg-white border border-[#DCE5DA] rounded-xl p-4">
          <div className="flex items-center justify-between text-[#5E7064] mb-2">
            <span className="text-xs font-medium">{t(language, 'air_humidity')}</span>
            <Wind className="w-4 h-4 text-[#1E5631]" />
          </div>
          <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
            {sensorOnline && currentReading ? `${currentReading.airHumidity.toFixed(0)}%` : '—'}
          </div>
          <p className="text-xs text-[#5E7064] mt-1.5">
            {t(language, 'dash_rain_chance', {
              pct: currentReading ? Math.round(currentReading.rainfallProbability) : '—',
            })}
          </p>
        </div>

        <div className="bg-white border border-[#DCE5DA] rounded-xl p-4">
          <div className="flex items-center justify-between text-[#5E7064] mb-2">
            <span className="text-xs font-medium">{t(language, 'tank_level')}</span>
            <Gauge className="w-4 h-4 text-[#1E5631]" />
          </div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums ${
              currentReading && currentReading.waterTankLevel < 20 ? 'text-red-700' : 'text-[#142019]'
            }`}
          >
            {sensorOnline && currentReading ? `${currentReading.waterTankLevel.toFixed(0)}%` : '—'}
          </div>
          <p className="text-xs text-[#5E7064] mt-1.5">
            {t(language, 'dash_capacity', {
              vol: formatVolume(language, farm.tankCapacityLiters, units),
            })}
          </p>
        </div>

        <div className="bg-white border border-[#DCE5DA] rounded-xl p-4">
          <div className="flex items-center justify-between text-[#5E7064] mb-2">
            <span className="text-xs font-medium">{t(language, 'pump_status')}</span>
            <Power className={`w-4 h-4 ${field.pumpRunning ? 'text-[#3E8E41]' : 'text-[#6E7F74]'}`} />
          </div>
          <div
            className={`font-display text-xl font-semibold ${
              field.pumpRunning ? 'text-[#1E5631]' : 'text-[#142019]'
            }`}
          >
            {field.pumpRunning ? t(language, 'pump_running') : t(language, 'pump_idle')}
          </div>
          <p className="text-xs text-[#5E7064] mt-1.5">
            {pumpModeLabel(language, field.pumpMode)} · {field.flowRateLpm}{' '}
            {t(language, 'liters_per_min')}
          </p>
        </div>

        <div className="bg-white border border-[#DCE5DA] rounded-xl p-4">
          <div className="flex items-center justify-between text-[#5E7064] mb-2">
            <span className="text-xs font-medium">{t(language, 'water_today')}</span>
            <Droplets className="w-4 h-4 text-[#1E5631]" />
          </div>
          <div className="font-mono text-2xl font-semibold text-[#142019] tabular-nums">
            {formatVolume(language, todayWaterLiters, units)}
          </div>
          <p className="text-xs text-[#5E7064] mt-1.5">
            {t(language, 'dash_baseline_day', {
              vol: formatVolume(language, farm.baselineDailyLiters, units),
            })}
          </p>
        </div>
      </div>

      {/* AI Irrigation Recommendation & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-8 border rounded-xl p-6 ${decisionTone}`}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wide opacity-80">
                {t(language, 'dash_ai_rec_label')} ·{' '}
                {isHardwareActive ? t(language, 'hardware_badge') : t(language, 'simulated_badge')}
              </p>
              <h2 className="font-display text-xl font-semibold">
                {decision
                  ? decisionTitle(
                      language,
                      decision.decision,
                      decision.recommendedDurationMinutes,
                      estVolText
                    )
                  : ''}
              </h2>
              <p className="text-sm opacity-90 leading-relaxed max-w-2xl">
                {decision?.ruleSummary}
              </p>
              <p className="text-xs font-medium pt-1">
                {t(language, 'dash_suggested_action')}: {decision?.nextAction}
              </p>
            </div>
            <button
              onClick={() => onNavigate('advisor')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-black/10 text-xs font-semibold text-[#142019] hover:bg-white/80 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'dash_explain_gemini')}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#DCE5DA] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#142019] mb-1">
              {t(language, 'quick_actions')}
            </h2>
            <p className="text-xs text-[#5E7064] mb-4">{t(language, 'dash_quick_sub')}</p>
          </div>
          <div className="space-y-2.5">
            <button
              onClick={onQuickPumpToggle}
              className={`w-full py-3 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                field.pumpRunning
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-[#1E5631] text-white hover:bg-[#143D22]'
              }`}
            >
              {field.pumpRunning ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {field.pumpRunning ? t(language, 'stop_pump') : t(language, 'start_pump')}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onNavigate('soil')}
                className="py-2.5 px-3 rounded-lg border border-[#DCE5DA] text-xs font-medium text-[#2A3D31] hover:bg-[#F2F6F1] cursor-pointer"
              >
                {t(language, 'dash_adjust_sensor')}
              </button>
              <button
                onClick={() => onNavigate('devices')}
                className="py-2.5 px-3 rounded-lg border border-[#DCE5DA] text-xs font-medium text-[#2A3D31] hover:bg-[#F2F6F1] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5" />
                {t(language, 'dash_esp32_setup')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#142019]">
                {t(language, 'dash_moisture_history', { field: field.name })}
              </h2>
              <p className="text-xs text-[#5E7064]">
                {t(language, 'dash_target_band', {
                  min: field.targetMoistureMin,
                  max: field.targetMoistureMax,
                })}{' '}
                · {isHardwareActive ? t(language, 'hardware_badge') : t(language, 'simulated_badge')}
              </p>
            </div>
          </div>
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
                  type="monotone"
                  dataKey="moisture"
                  name={t(language, 'dash_chart_moisture')}
                  stroke="#1E5631"
                  strokeWidth={2}
                  fill="#4CA64F"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#142019]">
                {t(language, 'dash_weekly_water')}
              </h2>
              <p className="text-xs text-[#5E7064]">
                {t(language, 'dash_weekly_water_sub', {
                  vol: formatVolume(language, farm.baselineDailyLiters, units),
                })}
              </p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#5E7064' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5E7064' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: '#DCE5DA',
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="baseline"
                  name={t(language, 'dash_chart_baseline')}
                  fill="#DCE5DA"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="used"
                  name={t(language, 'dash_chart_used')}
                  fill="#1E5631"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activities & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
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

        <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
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
