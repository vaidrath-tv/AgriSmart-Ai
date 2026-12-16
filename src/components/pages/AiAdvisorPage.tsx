import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Loader2, Sparkles } from 'lucide-react';
import {
  cropLabel,
  decisionTitle,
  formatDateTime,
  formatNum,
  soilLabel,
  t,
} from '../../data/translations';
import { fetchAiDecisionExplanation } from '../../services/api';
import {
  AiRecommendationRecord,
  Field,
  IrrigationDecisionResult,
  LanguageCode,
  SensorReading,
  WeatherData,
} from '../../types';

interface AiAdvisorPageProps {
  isDemoSandbox: boolean;
  language: LanguageCode;
  fields: Field[];
  selectedField: Field | null;
  onSelectField: (id: string) => void;
  currentReading: SensorReading | null;
  weather: WeatherData | null;
  decision: IrrigationDecisionResult | null;
  history: AiRecommendationRecord[];
  onSaveRecommendation: (rec: AiRecommendationRecord) => Promise<void>;
  ownerId: string;
}

export const AiAdvisorPage: React.FC<AiAdvisorPageProps> = ({
  isDemoSandbox,
  language,
  fields,
  selectedField,
  onSelectField,
  currentReading,
  weather,
  decision,
  history,
  onSaveRecommendation,
  ownerId,
}) => {
  const isKn = language === 'kn';
  const [explainLang, setExplainLang] = useState<LanguageCode>(language);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [latestExplanation, setLatestExplanation] = useState<string>('');

  useEffect(() => {
    setExplainLang(language);
  }, [language]);

  if (!selectedField || !decision) {
    return (
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-10 text-center">
        <p className="text-sm text-[#5E7064]">
          {isKn
            ? 'AI ಸಲಹೆಗಾರ ಬಳಸಲು ಮೊದಲು ನನ್ನ ಹೊಲದಲ್ಲಿ ಒಂದು ತಾಕು ಸೇರಿಸಿ.'
            : 'Select a configured field to run the AI Irrigation Advisor.'}
        </p>
      </div>
    );
  }

  const handleExplainWithGemini = async () => {
    setAiError('');
    setLoadingAi(true);
    try {
      const res = await fetchAiDecisionExplanation({
        isDemoSandbox,
        decision,
        language: explainLang,
        field: {
          name: selectedField.name,
          cropType: selectedField.cropType,
          soilType: selectedField.soilType,
          growthStage: selectedField.growthStage,
          targetMoistureMin: selectedField.targetMoistureMin,
          targetMoistureMax: selectedField.targetMoistureMax,
          area: selectedField.area,
          areaUnit: selectedField.areaUnit,
        },
        sensor: currentReading
          ? {
              source: currentReading.source,
              soilMoisture: currentReading.soilMoisture,
              soilTemperature: currentReading.soilTemperature,
              airTemperature: currentReading.airTemperature,
              airHumidity: currentReading.airHumidity,
              waterTankLevel: currentReading.waterTankLevel,
              sensorFault: currentReading.sensorFault,
            }
          : { available: false },
        weather: weather
          ? {
              source: weather.source,
              locationName: weather.locationName,
              rainfallProbabilityPct: weather.current.precipitationProbabilityPct,
              temperatureC: weather.current.temperatureC,
            }
          : null,
      });

      setLatestExplanation(res.explanation);

      const record: AiRecommendationRecord = {
        ...decision,
        id: `rec_${Date.now()}`,
        ownerId,
        farmId: selectedField.farmId,
        fieldId: selectedField.id,
        aiExplanation: res.explanation,
        createdAtMs: Date.now(),
      };
      await onSaveRecommendation(record);
    } catch (err: any) {
      setAiError(
        err?.message ||
          (isKn
            ? 'AI ವಿವರಣೆ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮೇಲಿನ ನಿಯಮ ಸಲಹೆಯನ್ನು ಬಳಸಬಹುದು.'
            : 'Unable to generate AI explanation.')
      );
    } finally {
      setLoadingAi(false);
    }
  };

  const handleRecordRuleOnly = async () => {
    setAiError('');
    const record: AiRecommendationRecord = {
      ...decision,
      id: `rec_${Date.now()}`,
      ownerId,
      farmId: selectedField.farmId,
      fieldId: selectedField.id,
      aiExplanation: decision.ruleSummary,
      createdAtMs: Date.now(),
    };
    await onSaveRecommendation(record);
  };

  const fieldHistory = history.filter((r) => r.fieldId === selectedField.id);
  const estVolText = `${formatNum(language, decision.estimatedWaterLiters)} ${t(language, 'liters_short')}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            {t(language, 'nav_advisor')}
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? 'ಬೆಳೆ ಮತ್ತು ಮಣ್ಣಿನ ನಿಯಮಗಳ ಆಧಾರದ ಮೇಲೆ ನೀರಾವರಿ ನಿರ್ಧಾರ; ಕೃಷಿ ಮಿತ್ರ AI ಅದನ್ನು ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸರಳವಾಗಿ ವಿವರಿಸುತ್ತದೆ.'
              : 'Deterministic crop-soil rules make the irrigation decision; Krishi Mitra AI explains why in simple Kannada or English without inventing readings.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={isKn ? 'ತಾಕು ಆಯ್ಕೆಮಾಡಿ' : 'Select field'}
            value={selectedField.id}
            onChange={(e) => {
              onSelectField(e.target.value);
              setLatestExplanation('');
            }}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#CED9CC] text-sm font-medium text-[#142019]"
          >
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({cropLabel(language, f.cropType)} · {soilLabel(language, f.soilType)})
              </option>
            ))}
          </select>

          <select
            aria-label={isKn ? 'ವಿವರಣೆಯ ಭಾಷೆ' : 'Explanation language'}
            value={explainLang}
            onChange={(e) => setExplainLang(e.target.value as LanguageCode)}
            className="px-3 py-2 rounded-lg bg-white border border-[#CED9CC] text-sm text-[#142019]"
          >
            <option value="kn">ಕನ್ನಡದಲ್ಲಿ ವಿವರಿಸಿ</option>
            <option value="en">Explain in English</option>
          </select>
        </div>
      </div>

      {/* Main Decision Card */}
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs text-[#5E7064] flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#1E5631]">
                {decision.dataSource === 'HARDWARE'
                  ? t(language, 'hardware_badge')
                  : t(language, 'simulated_badge')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t(language, 'nav_weather')}:{' '}
                {decision.weatherAvailable
                  ? isKn
                    ? 'ನೇರ Open-Meteo ಮುನ್ಸೂಚನೆ'
                    : 'Live Open-Meteo Forecast'
                  : isKn
                    ? 'ಮಾದರಿ / ಲಭ್ಯವಿಲ್ಲ'
                    : 'Sample / Unavailable'}
              </span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#142019]">
              {decisionTitle(language, decision.decision, decision.recommendedDurationMinutes, estVolText)}
            </h2>
            <p className="text-sm text-[#3B4C41] leading-relaxed max-w-3xl">
              {decision.ruleSummary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleExplainWithGemini}
              disabled={loadingAi}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-60 cursor-pointer"
            >
              {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loadingAi
                ? isKn
                  ? 'ವಿವರಣೆ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...'
                  : 'Generating...'
                : isKn
                  ? 'AI ವಿವರಣೆ ಪಡೆಯಿರಿ ಮತ್ತು ಉಳಿಸಿ'
                  : 'Explain & Save with AI'}
            </button>
            <button
              onClick={handleRecordRuleOnly}
              className="px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-xs font-medium text-[#2A3D31] hover:bg-[#F2F6F1] cursor-pointer"
            >
              {isKn ? 'ಸಲಹೆ ದಾಖಲಿಸಿ' : 'Log Rule Decision'}
            </button>
          </div>
        </div>

        {/* Recommended Action & Duration Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-lg bg-[#F6F8F5] border border-[#E6EEE5]">
          <div>
            <span className="text-xs text-[#5E7064] block">
              {isKn ? 'ಮುಂದಿನ ಕ್ರಮ' : 'Suggested Next Action'}
            </span>
            <p className="text-sm font-medium text-[#142019] mt-1">{decision.nextAction}</p>
          </div>
          <div>
            <span className="text-xs text-[#5E7064] block">
              {isKn ? 'ಅಂದಾಜು ನೀರಾವರಿ ಅವಧಿ' : 'Estimated Irrigation Duration'}
            </span>
            <p className="font-mono text-lg font-semibold text-[#142019] mt-0.5 tabular-nums">
              {decision.recommendedDurationMinutes} {t(language, 'minutes_full')}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#5E7064] block">
              {isKn ? 'ಅಂದಾಜು ನೀರಿನ ಪ್ರಮಾಣ' : 'Estimated Water Volume'}
            </span>
            <p className="font-mono text-lg font-semibold text-[#142019] mt-0.5 tabular-nums">
              {estVolText}
            </p>
          </div>
        </div>

        {/* AI Explanation Box */}
        {aiError && (
          <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {isKn ? 'AI ವಿವರಣೆ ಲಭ್ಯವಿಲ್ಲ' : 'AI Explanation Unavailable'}
              </p>
              <p className="mt-0.5">{aiError}</p>
              <p className="mt-1 text-red-700">
                {isKn
                  ? 'ಮೇಲಿನ ನಿಯಮ ಆಧಾರಿತ ನೀರಾವರಿ ಸಲಹೆ ಸರಿಯಾಗಿದ್ದು ಅದನ್ನು ಈಗಲೂ ದಾಖಲಿಸಬಹುದು.'
                  : 'The deterministic rule recommendation above remains valid and can still be logged.'}
              </p>
            </div>
          </div>
        )}

        {latestExplanation && (
          <div className="p-5 rounded-xl bg-[#EEF6F0] border border-[#CFE3D2]">
            <p className="text-xs font-semibold text-[#1E5631] mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {explainLang === 'kn'
                ? 'ಕೃಷಿ ಮಿತ್ರ AI ವಿವರಣೆ (ಕನ್ನಡ)'
                : 'Krishi Mitra AI Explanation (English)'}
            </p>
            <p className="text-sm text-[#142019] leading-relaxed whitespace-pre-line">
              {latestExplanation}
            </p>
          </div>
        )}

        {/* Factors Considered */}
        <div>
          <h3 className="text-xs font-semibold text-[#5E7064] mb-3">
            {isKn ? 'ಪರಿಶೀಲಿಸಲಾದ ಪ್ರಮುಖ ಅಂಶಗಳು' : 'Factors Evaluated by Rule Engine'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {decision.factors.map((f) => (
              <div
                key={f.label}
                className="p-3.5 rounded-lg border border-[#E5ECE4] bg-white flex flex-col justify-between"
              >
                <span className="text-xs text-[#5E7064]">{f.label}</span>
                <span
                  className={`text-sm font-medium mt-1 font-mono tabular-nums ${
                    f.impact === 'warning'
                      ? 'text-amber-800'
                      : f.impact === 'positive'
                        ? 'text-[#1E5631]'
                        : 'text-[#142019]'
                  }`}
                >
                  {f.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommendation History */}
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#142019] mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#1E5631]" />
          {isKn
            ? `ಹಿಂದಿನ ಸಲಹೆಗಳ ಇತಿಹಾಸ (${fieldHistory.length})`
            : `Recommendation History (${fieldHistory.length})`}
        </h2>
        {fieldHistory.length === 0 ? (
          <p className="text-sm text-[#6E7F74] py-6 text-center">
            {isKn
              ? `${selectedField.name} ತಾಕಿಗೆ ಇನ್ನೂ ಯಾವುದೇ ಸಲಹೆ ಉಳಿಸಲಾಗಿಲ್ಲ. ಮೇಲಿನ "AI ವಿವರಣೆ ಪಡೆಯಿರಿ" ಬಟನ್ ಒತ್ತಿ.`
              : `No recommendations saved for ${selectedField.name} yet. Click "Explain & Save with AI" above to record one.`}
          </p>
        ) : (
          <div className="divide-y divide-[#EEF2ED]">
            {fieldHistory.slice(0, 10).map((rec) => (
              <div key={rec.id} className="py-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#142019]">
                    {decisionTitle(language, rec.decision)} ·{' '}
                    {rec.dataSource === 'HARDWARE'
                      ? t(language, 'hardware_badge')
                      : t(language, 'simulated_badge')}{' '}
                    · {t(language, 'soil_moisture')} {rec.soilMoistureAtDecision.toFixed(1)}%
                  </span>
                  <span className="font-mono text-[#5E7064] tabular-nums">
                    {formatDateTime(language, rec.createdAtMs)}
                  </span>
                </div>
                <p className="text-sm text-[#3B4C41] leading-relaxed">{rec.aiExplanation}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
