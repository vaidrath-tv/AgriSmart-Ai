import { CropProfileDefault, CropType, GrowthStage, LanguageCode, SoilRetentionModifier, SoilType } from '../types';

// Prioritized for Mysuru & Old Mysuru region crops (Paddy, Ragi, Sugarcane, Coconut, Maize, Tomato, Groundnut, Vegetables)
export const CROP_OPTIONS: CropType[] = [
  'Rice',
  'Ragi',
  'Sugarcane',
  'Coconut',
  'Maize',
  'Tomato',
  'Vegetables',
  'Groundnut',
  'Wheat',
  'Other',
];

export const SOIL_OPTIONS: SoilType[] = [
  'Red soil',
  'Loamy',
  'Black soil',
  'Clay',
  'Sandy',
  'Silty',
];

export const GROWTH_STAGES: GrowthStage[] = [
  'Germination',
  'Vegetative',
  'Flowering',
  'Grain Filling',
  'Maturity',
];

export const CROP_PROFILES: Record<CropType, CropProfileDefault> = {
  Rice: {
    cropType: 'Rice',
    baseMoistureMin: 60,
    baseMoistureMax: 85,
    optimalTempMin: 20,
    optimalTempMax: 35,
    waterNeedMmPerDay: 7.5,
    notes: 'Requires consistently high root-zone moisture during tillering and panicle initiation.',
  },
  Ragi: {
    cropType: 'Ragi',
    baseMoistureMin: 35,
    baseMoistureMax: 58,
    optimalTempMin: 20,
    optimalTempMax: 34,
    waterNeedMmPerDay: 3.4,
    notes: 'Hardy Mysuru staple millet; avoid waterlogging and irrigate mainly during earhead emergence.',
  },
  Sugarcane: {
    cropType: 'Sugarcane',
    baseMoistureMin: 55,
    baseMoistureMax: 78,
    optimalTempMin: 22,
    optimalTempMax: 36,
    waterNeedMmPerDay: 6.8,
    notes: 'High moisture need during formative and grand growth phases; taper irrigation before harvest.',
  },
  Coconut: {
    cropType: 'Coconut',
    baseMoistureMin: 45,
    baseMoistureMax: 70,
    optimalTempMin: 22,
    optimalTempMax: 35,
    waterNeedMmPerDay: 5.2,
    notes: 'Steady root-zone drip moisture around the palm basin prevents button shedding in summer.',
  },
  Maize: {
    cropType: 'Maize',
    baseMoistureMin: 45,
    baseMoistureMax: 70,
    optimalTempMin: 18,
    optimalTempMax: 32,
    waterNeedMmPerDay: 5.5,
    notes: 'Maintain steady moisture during tasseling and silking for healthy cob fill.',
  },
  Tomato: {
    cropType: 'Tomato',
    baseMoistureMin: 48,
    baseMoistureMax: 72,
    optimalTempMin: 18,
    optimalTempMax: 30,
    waterNeedMmPerDay: 5.0,
    notes: 'Even drip irrigation prevents blossom-end rot and fruit cracking.',
  },
  Vegetables: {
    cropType: 'Vegetables',
    baseMoistureMin: 50,
    baseMoistureMax: 72,
    optimalTempMin: 16,
    optimalTempMax: 30,
    waterNeedMmPerDay: 4.8,
    notes: 'Shallow root zones benefit from shorter, more frequent morning watering cycles.',
  },
  Groundnut: {
    cropType: 'Groundnut',
    baseMoistureMin: 38,
    baseMoistureMax: 62,
    optimalTempMin: 22,
    optimalTempMax: 33,
    waterNeedMmPerDay: 4.2,
    notes: 'Sensitive to dry spells during pegging and pod formation; requires well-drained soil.',
  },
  Wheat: {
    cropType: 'Wheat',
    baseMoistureMin: 40,
    baseMoistureMax: 65,
    optimalTempMin: 12,
    optimalTempMax: 26,
    waterNeedMmPerDay: 4.5,
    notes: 'Crown root initiation and flowering stages are most sensitive to dry spells.',
  },
  Other: {
    cropType: 'Other',
    baseMoistureMin: 42,
    baseMoistureMax: 68,
    optimalTempMin: 18,
    optimalTempMax: 32,
    waterNeedMmPerDay: 4.5,
    notes: 'Balanced general moisture band; customize thresholds to match your local variety.',
  },
};

export const CROP_NOTES_KN: Record<CropType, string> = {
  Rice: 'ಭತ್ತದ ತೆಂಡೆ ಒಡೆಯುವ ಮತ್ತು ತೆನೆ ಬರುವ ಹಂತದಲ್ಲಿ ಬೇರು ಭಾಗದಲ್ಲಿ ನಿರಂತರ ತೇವಾಂಶ ಅಗತ್ಯ.',
  Ragi: 'ಮೈಸೂರು ಭಾಗದ ಗಟ್ಟಿ ರಾಗಿ ಬೆಳೆಗೆ ನೀರು ನಿಲ್ಲದಂತೆ ನೋಡಿಕೊಳ್ಳಿ; ತೆನೆ ಬರುವ ಸಮಯದಲ್ಲಿ ನೀರಾವರಿ ಮುಖ್ಯ.',
  Sugarcane: 'ಕಬ್ಬು ಬೆಳವಣಿಗೆಯ ಮುಖ್ಯ ಹಂತದಲ್ಲಿ ಹೆಚ್ಚಿನ ತೇವಾಂಶ ಬೇಕು; ಕಟಾವಿಗೆ ಮುನ್ನ ನೀರನ್ನು ಕಡಿಮೆ ಮಾಡಿ.',
  Coconut: 'ತೆಂಗಿನ ಮರದ ಬುಡದಲ್ಲಿ ಹನಿ ನೀರಾವರಿ ನೀಡುವುದರಿಂದ ಬೇಸಿಗೆಯಲ್ಲಿ ಕಾಯಿ ಉದುರುವುದನ್ನು ತಡೆಯಬಹುದು.',
  Maize: 'ಮೆಕ್ಕೆಜೋಳದ ಹೂವು ಮತ್ತು ತೆನೆ ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ ಸಮಾನ ತೇವಾಂಶ ಕಾಪಾಡಿ.',
  Tomato: 'ನಿಯಮಿತ ಹನಿ ನೀರಾವರಿಯಿಂದ ಟೊಮೆಟೊ ಹಣ್ಣು ಬಿರುಕು ಬಿಡುವುದನ್ನು ತಡೆಯಬಹುದು.',
  Vegetables: 'ತರಕಾರಿ ಬೆಳೆಗಳ ಬೇರುಗಳು ಆಳವಾಗಿರದ ಕಾರಣ ಬೆಳಿಗ್ಗೆ ಕಡಿಮೆ ಅವಧಿಯ ನೀರಾವರಿ ಉತ್ತಮ.',
  Groundnut: 'ಶೇಂಗಾ ಹೂವು ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ ನೀರಿನ ಕೊರತೆಯಾಗದಂತೆ ನೋಡಿಕೊಳ್ಳಿ.',
  Wheat: 'ಗೋಧಿ ಬೇರು ಬೆಳವಣಿಗೆ ಮತ್ತು ಹೂವು ಬಿಡುವ ಹಂತದಲ್ಲಿ ತೇವಾಂಶ ಅತ್ಯಗತ್ಯ.',
  Other: 'ಸಾಮಾನ್ಯ ತೇವಾಂಶ ಮಿತಿ; ನಿಮ್ಮ ಸ್ಥಳೀಯ ಬೆಳೆಗೆ ತಕ್ಕಂತೆ ಮಿತಿಯನ್ನು ಬದಲಾಯಿಸಬಹುದು.',
};

export const SOIL_MODIFIERS: Record<SoilType, SoilRetentionModifier> = {
  Sandy: {
    soilType: 'Sandy',
    moistureOffset: -5,
    drainageRatePerTick: 1.45,
    absorptionMultiplier: 1.25,
    description: 'Drains rapidly; benefits from shorter, more frequent irrigation bursts.',
  },
  Clay: {
    soilType: 'Clay',
    moistureOffset: 6,
    drainageRatePerTick: 0.55,
    absorptionMultiplier: 0.78,
    description: 'Retains water longer; allow topsoil to breathe to avoid root waterlogging.',
  },
  Loamy: {
    soilType: 'Loamy',
    moistureOffset: 0,
    drainageRatePerTick: 0.9,
    absorptionMultiplier: 1.0,
    description: 'Balanced retention and aeration suited for most smallholder crops.',
  },
  Silty: {
    soilType: 'Silty',
    moistureOffset: 3,
    drainageRatePerTick: 0.75,
    absorptionMultiplier: 0.9,
    description: 'Holds moisture well with moderate infiltration speed.',
  },
  'Black soil': {
    soilType: 'Black soil',
    moistureOffset: 5,
    drainageRatePerTick: 0.6,
    absorptionMultiplier: 0.82,
    description: 'High water-holding capacity; watch for cracking when very dry.',
  },
  'Red soil': {
    soilType: 'Red soil',
    moistureOffset: -3,
    drainageRatePerTick: 1.15,
    absorptionMultiplier: 1.1,
    description: 'Common in Mysuru; porous and friable, losing moisture faster in warm midday sun.',
  },
};

export const SOIL_DESC_KN: Record<SoilType, string> = {
  Sandy: 'ಮರಳು ಮಣ್ಣಿನಲ್ಲಿ ನೀರು ಬೇಗ ಇಂಗುತ್ತದೆ; ಕಡಿಮೆ ಅವಧಿಯಲ್ಲಿ ಹೆಚ್ಚು ಬಾರಿ ನೀರು ಕೊಡುವುದು ಉತ್ತಮ.',
  Clay: 'ಜೇಡಿ ಮಣ್ಣು ಹೆಚ್ಚು ಕಾಲ ತೇವಾಂಶ ಹಿಡಿದಿಡುತ್ತದೆ; ನೀರು ನಿಲ್ಲದಂತೆ ಗಮನಿಸಿ.',
  Loamy: 'ಗೋಡು ಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶ ಮತ್ತು ಗಾಳಿಯ ಸಂಚಾರ ಸಮತೋಲನದಲ್ಲಿರುತ್ತದೆ; ಬಹುತೇಕ ಬೆಳೆಗಳಿಗೆ ಸೂಕ್ತ.',
  Silty: 'ಮೆಕ್ಕಲು ಮಣ್ಣು ತೇವಾಂಶವನ್ನು ಚೆನ್ನಾಗಿ ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುತ್ತದೆ.',
  'Black soil': 'ಕಪ್ಪು ಮಣ್ಣಿಗೆ ನೀರು ಹಿಡಿದಿಡುವ ಶಕ್ತಿ ಹೆಚ್ಚು; ಅತಿಯಾಗಿ ಒಣಗಿದಾಗ ಬಿರುಕು ಬಿಡದಂತೆ ಗಮನಿಸಿ.',
  'Red soil': 'ಮೈಸೂರು ಭಾಗದಲ್ಲಿ ಸಾಮಾನ್ಯವಾಗಿರುವ ಕೆಂಪು ಮಣ್ಣು ಬಿಸಿಲಿನಲ್ಲಿ ಬೇಗ ಒಣಗುತ್ತದೆ; ಬೆಳಿಗ್ಗೆ ನೀರಾವರಿ ಉತ್ತಮ.',
};

export function getCropNotes(cropType: CropType, lang: LanguageCode): string {
  return lang === 'kn' ? CROP_NOTES_KN[cropType] || CROP_NOTES_KN.Other : CROP_PROFILES[cropType]?.notes || CROP_PROFILES.Other.notes;
}

export function getSoilDescription(soilType: SoilType, lang: LanguageCode): string {
  return lang === 'kn' ? SOIL_DESC_KN[soilType] || SOIL_DESC_KN.Loamy : SOIL_MODIFIERS[soilType]?.description || SOIL_MODIFIERS.Loamy.description;
}

export function computeRecommendedMoistureBand(
  cropType: CropType,
  soilType: SoilType
): { min: number; max: number } {
  const crop = CROP_PROFILES[cropType] || CROP_PROFILES.Other;
  const soil = SOIL_MODIFIERS[soilType] || SOIL_MODIFIERS.Loamy;
  const min = Math.max(15, Math.min(82, crop.baseMoistureMin + soil.moistureOffset));
  const max = Math.max(min + 12, Math.min(94, crop.baseMoistureMax + soil.moistureOffset));
  return { min, max };
}

export function estimateGrowthStage(sowingDate: string): GrowthStage {
  const parsed = Date.parse(sowingDate);
  if (Number.isNaN(parsed)) return 'Vegetative';
  const days = Math.max(0, Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24)));
  if (days < 14) return 'Germination';
  if (days < 45) return 'Vegetative';
  if (days < 75) return 'Flowering';
  if (days < 105) return 'Grain Filling';
  return 'Maturity';
}
