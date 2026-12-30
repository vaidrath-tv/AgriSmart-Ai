import { CROP_PROFILES, SOIL_MODIFIERS } from '../data/cropProfiles';
import { cropLabel, formatNum, soilLabel, stageLabel } from '../data/translations';
import {
  Field,
  IrrigationDecisionResult,
  LanguageCode,
  SensorReading,
  WeatherData,
} from '../types';
import {
  areaToSquareMeters,
  calculateDailyWaterRequirement,
  IRRIGATION_EFFICIENCY_PRESETS,
} from './waterRequirement';

export type MoistureBandStatus = 'DRY' | 'BELOW_TARGET' | 'OPTIMAL' | 'ABOVE_TARGET';

export function classifyMoistureStatus(
  moisture: number,
  targetMin: number,
  targetMax: number
): MoistureBandStatus {
  if (moisture < Math.max(15, targetMin - 12)) return 'DRY';
  if (moisture < targetMin) return 'BELOW_TARGET';
  if (moisture <= targetMax) return 'OPTIMAL';
  return 'ABOVE_TARGET';
}

export interface DecisionEngineInput {
  field: Field;
  reading: SensorReading | null;
  sensorOnline: boolean;
  isStale?: boolean;
  weather: WeatherData | null;
  language?: LanguageCode;
}

/**
 * Deterministic, transparent bilingual irrigation decision engine.
 * Never fabricates sensor data or issues automatic irrigation when sensors are offline/faulty/stale.
 */
export function evaluateIrrigationDecision(
  input: DecisionEngineInput
): IrrigationDecisionResult {
  const { field, reading, sensorOnline, isStale = false, weather, language = 'kn' } = input;
  const isKn = language === 'kn';
  const cropProfile = CROP_PROFILES[field.cropType] || CROP_PROFILES.Other;
  const soilMod = SOIL_MODIFIERS[field.soilType] || SOIL_MODIFIERS.Loamy;

  const cropText = cropLabel(language, field.cropType);
  const soilText = soilLabel(language, field.soilType);
  const stageText = stageLabel(language, field.growthStage);

  const weatherAvailable = Boolean(weather && weather.source === 'OPEN_METEO_LIVE');
  const todayForecast = weatherAvailable ? weather?.daily?.[0] ?? null : null;
  const rainProbRaw = weatherAvailable
    ? weather?.current.precipitationProbabilityPct ?? todayForecast?.precipitationProbabilityMax ?? null
    : reading?.rainfallProbability ?? null;
  const rainProb = rainProbRaw ?? 0;

  // Compute FAO-56 daily water demand whenever live Open-Meteo ET0 is present
  const fao56Daily =
    todayForecast && todayForecast.et0Mm !== null
      ? calculateDailyWaterRequirement({
          et0Mm: todayForecast.et0Mm,
          precipitationMm: todayForecast.precipitationSumMm,
          cropType: field.cropType,
          growthStage: field.growthStage,
          fieldAreaSqm: areaToSquareMeters(field.area, field.areaUnit),
          irrigationEfficiency: IRRIGATION_EFFICIENCY_PRESETS.DRIP,
        })
      : null;

  // Guard 1: Missing, offline, stale, or faulty sensor readings
  if (!reading || !sensorOnline || isStale || reading.sensorFault) {
    const reason = isKn
      ? !reading
        ? 'ಈ ತಾಕಿಗೆ ಸೆನ್ಸರ್ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ.'
        : !sensorOnline
          ? 'ಈ ತಾಕಿನ ಸೆನ್ಸರ್ ಪ್ರಸ್ತುತ ಆಫ್‌ಲೈನ್ ಆಗಿದೆ.'
          : isStale
            ? 'ESP32 ಸಾಧನದಿಂದ ಹೊಸ ಮಾಹಿತಿ ಬಂದಿಲ್ಲ (ಹಳೆಯ ಡೇಟಾ).'
            : 'ಹೊಲದ ಸೆನ್ಸರ್‌ನಲ್ಲಿ ದೋಷ ಕಂಡುಬಂದಿದೆ.'
      : !reading
        ? 'No sensor reading is available for this field.'
        : !sensorOnline
          ? 'The assigned sensor node is currently offline.'
          : isStale
            ? 'The latest hardware reading is stale and exceeds the heartbeat timeout.'
            : 'A sensor hardware fault was reported on the field probe.';

    return {
      decision: 'SENSOR_UNAVAILABLE',
      shouldIrrigate: false,
      recommendedDurationMinutes: 0,
      estimatedWaterLiters: 0,
      ruleSummary: isKn
        ? `${reason} ಸುರಕ್ಷತೆಗಾಗಿ ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿಯನ್ನು ತಾತ್ಕಾಲಿಕವಾಗಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ.`
        : `${reason} Automatic irrigation is paused for safety until valid readings resume.`,
      nextAction: isKn
        ? 'ನೀರಾವರಿ ಪ್ರಾರಂಭಿಸುವ ಮುನ್ನ ಸೆನ್ಸರ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಸಿಮ್ಯುಲೇಷನ್ ಮೋಡ್ ಬಳಸಿ.'
        : 'Check sensor connection or switch to Simulation Mode before irrigating.',
      factors: [
        {
          label: isKn ? 'ಸೆನ್ಸರ್ ಸ್ಥಿತಿ' : 'Sensor Status',
          value: isKn
            ? !sensorOnline
              ? 'ಸಂಪರ್ಕ ಕಡಿತ'
              : isStale
                ? 'ಹಳೆಯ ಮಾಹಿತಿ'
                : 'ದೋಷ / ಲಭ್ಯವಿಲ್ಲ'
            : !sensorOnline
              ? 'Offline'
              : isStale
                ? 'Stale'
                : 'Fault / Missing',
          impact: 'warning',
        },
        {
          label: isKn ? 'ಬೆಳೆಯ ಗುರಿ ಮಿತಿ' : 'Crop Target Band',
          value: `${field.targetMoistureMin}% – ${field.targetMoistureMax}%`,
          impact: 'neutral',
        },
        {
          label: isKn ? 'ಹವಾಮಾನ ಮಾಹಿತಿ' : 'Weather Feed',
          value: isKn
            ? weatherAvailable
              ? 'ನೇರ Open-Meteo'
              : 'ಮಾದರಿ / ಲಭ್ಯವಿಲ್ಲ'
            : weatherAvailable
              ? 'Live Open-Meteo'
              : 'Sample / Unavailable',
          impact: 'neutral',
        },
      ],
      dataSource: reading?.source || 'SIMULATED',
      weatherAvailable,
      soilMoistureAtDecision: reading?.soilMoisture ?? 0,
      targetMoistureMin: field.targetMoistureMin,
      rainfallProbability: rainProb,
      tankLevelAtDecision: reading?.waterTankLevel ?? 0,
      fao56Daily,
    };
  }

  const moisture = reading.soilMoisture;
  const tankLevel = reading.waterTankLevel;
  const temp = reading.airTemperature;
  const humidity = reading.airHumidity;
  const moistureDeficit = Math.max(0, field.targetMoistureMin - moisture);

  const factors: IrrigationDecisionResult['factors'] = [
    {
      label: isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ಗುರಿ' : 'Soil Moisture vs Target',
      value: isKn
        ? `${moisture.toFixed(1)}% (ಗುರಿ ${field.targetMoistureMin}–${field.targetMoistureMax}%)`
        : `${moisture.toFixed(1)}% (Target ${field.targetMoistureMin}–${field.targetMoistureMax}%)`,
      impact: moisture < field.targetMoistureMin ? 'warning' : 'positive',
    },
    {
      label: isKn ? 'ಬೆಳೆ ಮತ್ತು ಬೆಳವಣಿಗೆ ಹಂತ' : 'Crop & Growth Stage',
      value: `${cropText} · ${stageText}`,
      impact: 'neutral',
    },
    {
      label: isKn ? 'ಮಣ್ಣಿನ ವಿಧ' : 'Soil Type',
      value: isKn
        ? `${soilText} (${soilMod.drainageRatePerTick > 1 ? 'ಬೇಗ ಒಣಗುವ ಮಣ್ಣು' : 'ಹೆಚ್ಚು ತೇವಾಂಶ ಹಿಡಿಯುವ ಮಣ್ಣು'})`
        : `${soilText} (${soilMod.drainageRatePerTick > 1 ? 'fast drainage' : 'high retention'})`,
      impact: 'neutral',
    },
    {
      label: isKn ? 'ನೀರಿನ ಮಟ್ಟ (ಟ್ಯಾಂಕ್)' : 'Water Level (Tank)',
      value: isKn ? `${tankLevel.toFixed(0)}% ಉಳಿದಿದೆ` : `${tankLevel.toFixed(0)}% remaining`,
      impact: tankLevel < 20 ? 'warning' : 'positive',
    },
    {
      label: isKn
        ? weatherAvailable
          ? 'ಮಳೆ ಮುನ್ಸೂಚನೆ (ನೇರ)'
          : 'ಮಳೆ ಮುನ್ಸೂಚನೆ (ಲಭ್ಯವಿಲ್ಲ)'
        : weatherAvailable
          ? 'Rainfall Forecast (Live)'
          : 'Rainfall Forecast (Unavailable)',
      value:
        rainProbRaw === null
          ? isKn
            ? 'ಮಾಹಿತಿ ಇಲ್ಲ'
            : 'No data'
          : isKn
            ? `${Math.round(rainProbRaw)}% ಸಾಧ್ಯತೆ`
            : `${Math.round(rainProbRaw)}% chance`,
      impact: rainProbRaw !== null && rainProbRaw >= 65 ? 'warning' : 'neutral',
    },
    ...(fao56Daily && fao56Daily.etcMm !== null
      ? [
          {
            label: isKn ? 'FAO-56 ದೈನಂದಿನ ನೀರಿನ ಅಗತ್ಯ (ETc)' : 'FAO-56 Daily Demand (ETc)',
            value:
              fao56Daily.recommendedLiters !== null
                ? `${fao56Daily.etcMm.toFixed(1)} mm · ${formatNum(language, fao56Daily.recommendedLiters)} ${isKn ? 'ಲೀ/ದಿನ' : 'L/day'}`
                : `${fao56Daily.etcMm.toFixed(1)} mm (ET₀ ${fao56Daily.et0Mm?.toFixed(1)} × Kc ${fao56Daily.kc})`,
            impact: 'neutral' as const,
          },
        ]
      : []),
    {
      label: isKn ? 'ತಾಪಮಾನ ಮತ್ತು ಆರ್ದ್ರತೆ' : 'Temperature & Humidity',
      value: `${temp.toFixed(1)}°C / ${humidity.toFixed(0)}%`,
      impact: temp > cropProfile.optimalTempMax ? 'warning' : 'neutral',
    },
  ];

  // Guard 2: Moisture is already optimal or above target
  if (moisture >= field.targetMoistureMin) {
    const above = moisture > field.targetMoistureMax;
    return {
      decision: 'NO_IRRIGATION_NEEDED',
      shouldIrrigate: false,
      recommendedDurationMinutes: 0,
      estimatedWaterLiters: 0,
      ruleSummary: isKn
        ? above
          ? `${cropText} (${soilText}) ತಾಕಿನಲ್ಲಿ ಮಣ್ಣಿನ ತೇವಾಂಶ (${moisture.toFixed(1)}%) ಗರಿಷ್ಠ ಮಿತಿಗಿಂತ (${field.targetMoistureMax}%) ಹೆಚ್ಚಾಗಿದೆ. ಅತಿಯಾದ ನೀರನ್ನು ತಡೆಯಲು ಈಗ ನೀರಾವರಿ ಬೇಡ.`
          : `${cropText} ಬೆಳೆಗೆ ಮಣ್ಣಿನ ತೇವಾಂಶ (${moisture.toFixed(1)}%) ಸೂಕ್ತ ಮಿತಿಯಲ್ಲಿದೆ (${field.targetMoistureMin}–${field.targetMoistureMax}%). ಈಗ ನೀರು ಹಾಯಿಸುವ ಅಗತ್ಯವಿಲ್ಲ.`
        : above
          ? `Soil moisture (${moisture.toFixed(1)}%) is above the configured upper limit (${field.targetMoistureMax}%) for ${cropText} in ${soilText}. Pause irrigation to avoid overwatering.`
          : `Soil moisture (${moisture.toFixed(1)}%) is within the optimal target band (${field.targetMoistureMin}–${field.targetMoistureMax}%) for ${cropText}. No irrigation needed right now.`,
      nextAction: isKn
        ? 'ತೇವಾಂಶವನ್ನು ಗಮನಿಸುತ್ತಾ 4–6 ಗಂಟೆಗಳ ನಂತರ ಮತ್ತೊಮ್ಮೆ ಪರಿಶೀಲಿಸಿ.'
        : 'Continue passive monitoring and recheck in 4–6 hours.',
      factors,
      dataSource: reading.source,
      weatherAvailable,
      soilMoistureAtDecision: moisture,
      targetMoistureMin: field.targetMoistureMin,
      rainfallProbability: rainProb,
      tankLevelAtDecision: tankLevel,
      fao56Daily,
    };
  }

  // Guard 3: High rainfall probability — delay irrigation unless critically dry
  const criticallyDry = moisture < Math.max(18, field.targetMoistureMin - 15);
  if (rainProb >= 65 && !criticallyDry) {
    return {
      decision: 'DELAY_RAIN',
      shouldIrrigate: false,
      recommendedDurationMinutes: 0,
      estimatedWaterLiters: 0,
      ruleSummary: isKn
        ? `ಮಣ್ಣಿನ ತೇವಾಂಶ (${moisture.toFixed(1)}%) ಗುರಿಗಿಂತ (${field.targetMoistureMin}%) ಸ್ವಲ್ಪ ಕಡಿಮೆಯಿದೆ, ಆದರೆ ${Math.round(rainProb)}% ಮಳೆ ಬರುವ ಮುನ್ಸೂಚನೆ ಇದೆ. ಈಗ ನೀರಾವರಿ ಮುಂದೂಡಿದರೆ ನೀರು ಮತ್ತು ವಿದ್ಯುತ್ ಉಳಿತಾಯವಾಗುತ್ತದೆ.`
        : `Soil moisture (${moisture.toFixed(1)}%) is slightly below target (${field.targetMoistureMin}%), but ${Math.round(rainProb)}% rainfall probability is forecast. Delaying irrigation avoids wasting water.`,
      nextAction: isKn
        ? '6–12 ಗಂಟೆಗಳ ಕಾಲ ನೀರಾವರಿ ಮುಂದೂಡಿ, ಮಳೆಯ ನಂತರ ಮತ್ತೊಮ್ಮೆ ತೇವಾಂಶ ಪರಿಶೀಲಿಸಿ.'
        : 'Hold irrigation for 6–12 hours and reassess after expected rainfall.',
      factors,
      dataSource: reading.source,
      weatherAvailable,
      soilMoistureAtDecision: moisture,
      targetMoistureMin: field.targetMoistureMin,
      rainfallProbability: rainProb,
      tankLevelAtDecision: tankLevel,
      fao56Daily,
    };
  }

  // Guard 4: Low water tank level safety block
  if (tankLevel < 15) {
    return {
      decision: 'CHECK_TANK_LOW',
      shouldIrrigate: false,
      recommendedDurationMinutes: 0,
      estimatedWaterLiters: 0,
      ruleSummary: isKn
        ? `${cropText} ಬೆಳೆಗೆ ನೀರು ಬೇಕಾಗಿದೆ (${moisture.toFixed(1)}% < ${field.targetMoistureMin}%), ಆದರೆ ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟ ಅತಿ ಕಡಿಮೆ (${tankLevel.toFixed(0)}%) ಇದೆ. ಮೋಟಾರ್ ಡ್ರೈ-ರನ್ ಆಗದಂತೆ ಪಂಪ್ ತಡೆಹಿಡಿಯಲಾಗಿದೆ.`
        : `Crop needs water (${moisture.toFixed(1)}% < ${field.targetMoistureMin}%), but the farm storage tank is critically low (${tankLevel.toFixed(0)}%). Pump start is blocked to prevent dry-run damage.`,
      nextAction: isKn
        ? 'ಪಂಪ್ ಪ್ರಾರಂಭಿಸುವ ಮುನ್ನ ನೀರಿನ ಟ್ಯಾಂಕ್ ಅನ್ನು ಕನಿಷ್ಠ 20% ಕ್ಕಿಂತ ಹೆಚ್ಚು ತುಂಬಿಸಿ.'
        : 'Refill the water tank above 20% before starting irrigation.',
      factors,
      dataSource: reading.source,
      weatherAvailable,
      soilMoistureAtDecision: moisture,
      targetMoistureMin: field.targetMoistureMin,
      rainfallProbability: rainProb,
      tankLevelAtDecision: tankLevel,
      fao56Daily,
    };
  }

  // Compute duration only when flow rate & field area are configured
  const stageMultiplier =
    field.growthStage === 'Flowering' || field.growthStage === 'Grain Filling'
      ? 1.15
      : field.growthStage === 'Maturity'
        ? 0.85
        : 1.0;
  const heatMultiplier = temp > cropProfile.optimalTempMax ? 1.12 : 1.0;

  const targetMid = (field.targetMoistureMin + field.targetMoistureMax) / 2;
  const gainNeededPct = Math.max(4, targetMid - moisture);
  const areaInAcres = field.areaUnit === 'hectares' ? field.area * 2.471 : field.area;

  let recommendedMinutes = 0;
  let estimatedLiters = 0;

  if (field.flowRateLpm > 0 && areaInAcres > 0) {
    const rawLiters =
      gainNeededPct * 28 * areaInAcres * soilMod.absorptionMultiplier * stageMultiplier * heatMultiplier;
    recommendedMinutes = Math.max(5, Math.min(90, Math.round(rawLiters / field.flowRateLpm)));
    estimatedLiters = Math.round(recommendedMinutes * field.flowRateLpm);
  }

  return {
    decision: 'IRRIGATE_NOW',
    shouldIrrigate: true,
    recommendedDurationMinutes: recommendedMinutes,
    estimatedWaterLiters: estimatedLiters,
    ruleSummary: isKn
      ? `${cropText} (${stageText}) · ${soilText} ತಾಕಿನಲ್ಲಿ ಮಣ್ಣಿನ ತೇವಾಂಶ (${moisture.toFixed(1)}%) ಗುರಿಗಿಂತ ${moistureDeficit.toFixed(1)}% ಕಡಿಮೆಯಾಗಿದೆ. ಟ್ಯಾಂಕ್ ನೀರು (${tankLevel.toFixed(0)}%) ಸುರಕ್ಷಿತವಾಗಿದ್ದು ಮಳೆ ಸಾಧ್ಯತೆ ಕಡಿಮೆ (${Math.round(rainProb)}%) ಇದೆ.`
      : `Soil moisture (${moisture.toFixed(1)}%) dropped ${moistureDeficit.toFixed(1)}% below the ${field.targetMoistureMin}% target for ${cropText} (${stageText}) in ${soilText}. Tank availability (${tankLevel.toFixed(0)}%) is safe and rainfall probability is low (${Math.round(rainProb)}%).`,
    nextAction: isKn
      ? recommendedMinutes > 0
        ? `ಬೆಳಿಗ್ಗೆ ಅಥವಾ ಸಂಜೆ ಸುಮಾರು ${recommendedMinutes} ನಿಮಿಷ ನೀರಾವರಿ ನಡೆಸಿ (ಅಂದಾಜು ${formatNum(language, estimatedLiters)} ಲೀಟರ್).`
        : 'ನಿಖರ ಅವಧಿ ಲೆಕ್ಕಾಚಾರಕ್ಕಾಗಿ ನನ್ನ ಹೊಲದಲ್ಲಿ ಪಂಪ್ ಹರಿವಿನ ದರ ಸೇರಿಸಿ, ನಂತರ ಹಿತವಾಗಿ ನೀರು ಹಾಯಿಸಿ.'
      : recommendedMinutes > 0
        ? `Run irrigation for ~${recommendedMinutes} minutes (est. ${formatNum(language, estimatedLiters)} L) during early morning or evening.`
        : 'Configure pump flow rate in My Farm to calculate exact duration, then irrigate gently.',
    factors,
    dataSource: reading.source,
    weatherAvailable,
    soilMoistureAtDecision: moisture,
    targetMoistureMin: field.targetMoistureMin,
    rainfallProbability: rainProb,
    tankLevelAtDecision: tankLevel,
    fao56Daily,
  };
}

/**
 * Transparent water savings calculation comparing simulated usage against configurable baseline.
 */
export function computeWaterSavings(actualLiters: number, baselineLiters: number) {
  if (baselineLiters <= 0) {
    return { savedLiters: 0, savedPct: 0, overBaseline: false };
  }
  const diff = baselineLiters - actualLiters;
  const pct = Math.round((diff / baselineLiters) * 100);
  return {
    savedLiters: Math.round(diff),
    savedPct: pct,
    overBaseline: diff < 0,
  };
}
