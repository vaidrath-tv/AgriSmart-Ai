import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate, formatNum, formatVolume, t } from '../../data/translations';
import { computeWaterSavings } from '../../services/irrigationEngine';
import { Farm, Field, IrrigationLog, LanguageCode, UnitSystem } from '../../types';

interface AnalyticsPageProps {
  language: LanguageCode;
  farm: Farm | null;
  fields: Field[];
  logs: IrrigationLog[];
  units: UnitSystem;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  language,
  farm,
  fields,
  logs,
  units,
}) => {
  const isKn = language === 'kn';
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(7);

  if (!farm) {
    return (
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-10 text-center">
        <p className="text-sm text-[#5E7064]">
          {isKn
            ? 'ನೀರಿನ ಬಳಕೆ ವಿಶ್ಲೇಷಣೆ ನೋಡಲು ಮೊದಲು ನಿಮ್ಮ ಹೊಲವನ್ನು ಸೇರಿಸಿ.'
            : 'Add a farm to view water usage analytics.'}
        </p>
      </div>
    );
  }

  const cutoffMs = Date.now() - rangeDays * 86400_000;
  const filteredLogs = logs.filter((l) => l.createdAtMs >= cutoffMs);

  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyLiters = logs
    .filter((l) => new Date(l.createdAtMs).toISOString().slice(0, 10) === todayKey)
    .reduce((sum, l) => sum + l.waterConsumedLiters, 0);

  const weeklyLiters = logs
    .filter((l) => l.createdAtMs >= Date.now() - 7 * 86400_000)
    .reduce((sum, l) => sum + l.waterConsumedLiters, 0);

  const monthlyLiters = logs
    .filter((l) => l.createdAtMs >= Date.now() - 30 * 86400_000)
    .reduce((sum, l) => sum + l.waterConsumedLiters, 0);

  const rangeTotalLiters = filteredLogs.reduce((sum, l) => sum + l.waterConsumedLiters, 0);
  const rangeBaselineLiters = farm.baselineDailyLiters * rangeDays;
  const savings = computeWaterSavings(rangeTotalLiters, rangeBaselineLiters);

  const formatVol = (liters: number) => formatVolume(language, liters, units);

  // Daily series over selected range (grouped cleanly)
  const bucketCount = rangeDays === 7 ? 7 : rangeDays === 30 ? 10 : 12;
  const daysPerBucket = Math.ceil(rangeDays / bucketCount);
  const trendData = Array.from({ length: bucketCount }, (_, idx) => {
    const startMs = Date.now() - (bucketCount - idx) * daysPerBucket * 86400_000;
    const endMs = startMs + daysPerBucket * 86400_000;
    const used = filteredLogs
      .filter((l) => l.createdAtMs >= startMs && l.createdAtMs < endMs)
      .reduce((s, l) => s + l.waterConsumedLiters, 0);
    return {
      label: formatDate(language, startMs, { month: 'short', day: 'numeric' }),
      simulatedUsage: Math.round(used),
      configuredBaseline: Math.round(farm.baselineDailyLiters * daysPerBucket),
    };
  });

  // Consumption by field
  const byFieldData = fields.map((f) => {
    const used = filteredLogs
      .filter((l) => l.fieldId === f.id)
      .reduce((s, l) => s + l.waterConsumedLiters, 0);
    const runs = filteredLogs.filter((l) => l.fieldId === f.id).length;
    return {
      name: f.name,
      liters: Math.round(used),
      runs,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            {isKn ? 'ನೀರಿನ ಬಳಕೆ ಮತ್ತು ಉಳಿತಾಯ ವಿಶ್ಲೇಷಣೆ' : 'Water Usage Analytics'}
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? `ದಿನದ ಸಾಮಾನ್ಯ ನೀರಿನ ಮಿತಿ (${formatVol(farm.baselineDailyLiters)}/ದಿನ) ಜೊತೆ ಸಿಮ್ಯುಲೇಷನ್ ನೀರಾವರಿ ಬಳಕೆಯನ್ನು ಹೋಲಿಸಿ.`
              : `Compare simulated irrigation volume against your configurable baseline (${formatVol(farm.baselineDailyLiters)}/day).`}
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#EBF0EA] rounded-lg">
          {([7, 30, 90] as const).map((d) => (
            <button
              key={d}
              onClick={() => setRangeDays(d)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                rangeDays === d ? 'bg-white text-[#143D22] shadow-xs' : 'text-[#4A5B50]'
              }`}
            >
              {isKn ? `ಕಳೆದ ${d} ದಿನ` : `Last ${d} Days`}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-5">
          <p className="text-xs text-[#5E7064]">
            {isKn ? 'ಇಂದಿನ ಬಳಕೆ (ಸಿಮ್ಯುಲೇಷನ್)' : 'Today (Simulated)'}
          </p>
          <p className="font-mono text-2xl font-semibold text-[#142019] mt-1 tabular-nums">
            {formatVol(dailyLiters)}
          </p>
        </div>
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-5">
          <p className="text-xs text-[#5E7064]">{isKn ? 'ಕಳೆದ 7 ದಿನಗಳು' : 'Last 7 Days'}</p>
          <p className="font-mono text-2xl font-semibold text-[#142019] mt-1 tabular-nums">
            {formatVol(weeklyLiters)}
          </p>
        </div>
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-5">
          <p className="text-xs text-[#5E7064]">{isKn ? 'ಕಳೆದ 30 ದಿನಗಳು' : 'Last 30 Days'}</p>
          <p className="font-mono text-2xl font-semibold text-[#142019] mt-1 tabular-nums">
            {formatVol(monthlyLiters)}
          </p>
        </div>
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-5">
          <p className="text-xs text-[#5E7064]">
            {isKn ? `ನೀರಾವರಿ ಆವರ್ತನ (${rangeDays} ದಿನ)` : `Irrigation Frequency (${rangeDays}d)`}
          </p>
          <p className="font-mono text-2xl font-semibold text-[#142019] mt-1 tabular-nums">
            {formatNum(language, filteredLogs.length)} {isKn ? 'ಬಾರಿ' : 'runs'}
          </p>
        </div>
        <div className="bg-[#EEF6F0] border border-[#CFE3D2] rounded-xl p-5">
          <p className="text-xs text-[#1E5631] font-medium">
            {isKn ? 'ಅಂದಾಜು ನೀರಿನ ಉಳಿತಾಯ' : 'Est. Variance vs Baseline'}
          </p>
          <p className="font-mono text-2xl font-semibold text-[#143D22] mt-1 tabular-nums">
            {savings.overBaseline ? '+' : '-'}
            {formatVol(Math.abs(savings.savedLiters))}
          </p>
          <p className="text-[11px] text-[#3B4C41] mt-0.5 tabular-nums">
            {isKn
              ? `ಸಾಮಾನ್ಯ ಮಿತಿಗಿಂತ ${savings.savedPct}% ವ್ಯತ್ಯಾಸ`
              : `${savings.savedPct}% vs configurable baseline`}
          </p>
        </div>
      </div>

      {/* Transparent Formula Callout */}
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-5 text-xs text-[#4A5B50] leading-relaxed">
        {isKn ? (
          <>
            <strong className="text-[#142019]">ಪಾರದರ್ಶಕ ನೀರಿನ ಉಳಿತಾಯ ಲೆಕ್ಕಾಚಾರ (ಸಿಮ್ಯುಲೇಷನ್ ಡೇಟಾ): </strong>
            ನಿಗದಿತ ದಿನದ ಸಾಮಾನ್ಯ ಮಿತಿ ({formatVol(farm.baselineDailyLiters)}) × {rangeDays} ದಿನಗಳು ={' '}
            <span className="font-mono font-semibold text-[#142019]">{formatVol(rangeBaselineLiters)}</span>{' '}
            ಕಳೆದ ದಾಖಲಾದ ನೀರಿನ ಬಳಕೆ (
            <span className="font-mono font-semibold text-[#142019]">{formatVol(rangeTotalLiters)}</span>) ={' '}
            <span className="font-mono font-semibold text-[#1E5631]">
              {formatVol(savings.savedLiters)} ({savings.savedPct}%)
            </span>
            . ನಿಮ್ಮ ಹೊಲದ ದಿನದ ಮಿತಿಯನ್ನು ಯಾವಾಗ ಬೇಕಾದರೂ &ldquo;{t(language, 'nav_farm')}&rdquo; ಪುಟದಲ್ಲಿ ಬದಲಾಯಿಸಬಹುದು.
          </>
        ) : (
          <>
            <strong className="text-[#142019]">Transparent Savings Formula (Simulated Data): </strong>
            Configured Daily Baseline ({formatVol(farm.baselineDailyLiters)}) × {rangeDays} days ={' '}
            <span className="font-mono font-semibold text-[#142019]">{formatVol(rangeBaselineLiters)}</span>{' '}
            minus Recorded Simulated Usage (
            <span className="font-mono font-semibold text-[#142019]">{formatVol(rangeTotalLiters)}</span>) ={' '}
            <span className="font-mono font-semibold text-[#1E5631]">
              {formatVol(savings.savedLiters)} ({savings.savedPct}%)
            </span>
            . Adjust your farm&apos;s baseline anytime in My Farm.
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE5DA] rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#142019] mb-1">
            {isKn
              ? `ನೀರಿನ ಬಳಕೆ ಮತ್ತು ಸಾಮಾನ್ಯ ಮಿತಿ (${rangeDays} ದಿನಗಳು)`
              : `Simulated Water Usage vs Configurable Baseline (${rangeDays} Days)`}
          </h2>
          <p className="text-xs text-[#5E7064] mb-4">
            {isKn ? 'ಪ್ರತಿ ಅವಧಿಯ ಲೀಟರ್ ಲೆಕ್ಕಾಚಾರ' : 'Liters per interval'}
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5E7064' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5E7064' }} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#DCE5DA', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="configuredBaseline"
                  name={t(language, 'dash_chart_baseline')}
                  fill="#D2DFD0"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="simulatedUsage"
                  name={t(language, 'dash_chart_used')}
                  fill="#1E5631"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#DCE5DA] rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#142019] mb-1">
            {isKn ? `ತಾಕುವಾರು ನೀರಿನ ಬಳಕೆ (${rangeDays} ದಿನಗಳು)` : `Consumption by Field (${rangeDays} Days)`}
          </h2>
          <p className="text-xs text-[#5E7064] mb-4">
            {isKn ? 'ಪ್ರತಿ ಬೆಳೆ ತಾಕಿನಲ್ಲಿ ಬಳಸಿದ ಒಟ್ಟು ಲೀಟರ್' : 'Total liters logged per crop plot'}
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byFieldData}
                layout="vertical"
                margin={{ top: 10, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#5E7064' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={105}
                  tick={{ fontSize: 11, fill: '#142019' }}
                />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#DCE5DA', fontSize: 12 }} />
                <Bar
                  dataKey="liters"
                  name={isKn ? 'ಬಳಸಿದ ನೀರು (ಲೀ)' : 'Simulated Water (L)'}
                  fill="#3E8E41"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
