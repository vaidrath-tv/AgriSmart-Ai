import { CropType, Fao56DailyWaterResult, GrowthStage, IrrigationMethod } from '../types';

/**
 * FAO-56 Table 12 single crop coefficient (Kc) values.
 * Source: Allen, Pereira, Raes, Smith (1998), FAO Irrigation and Drainage Paper No. 56.
 * Note: "Vegetative" maps to the midpoint of Kc_ini and Kc_mid (crop development stage).
 * "Flowering" and "Grain Filling" map to Kc_mid. "Maturity" maps to Kc_end.
 */
export interface Fao56KcProfile {
  kcIni: number;
  kcMid: number;
  kcEnd: number;
  faoReference: string;
}

export const FAO56_KC_PROFILES: Record<CropType, Fao56KcProfile> = {
  Rice: { kcIni: 1.05, kcMid: 1.2, kcEnd: 0.9, faoReference: 'Rice (paddy), FAO-56 Table 12' },
  Ragi: { kcIni: 0.3, kcMid: 1.0, kcEnd: 0.3, faoReference: 'Millet, FAO-56 Table 12' },
  Sugarcane: { kcIni: 0.4, kcMid: 1.25, kcEnd: 0.75, faoReference: 'Sugarcane, FAO-56 Table 12' },
  Coconut: { kcIni: 0.95, kcMid: 1.0, kcEnd: 1.0, faoReference: 'Palm trees, FAO-56 Table 12' },
  Maize: { kcIni: 0.3, kcMid: 1.2, kcEnd: 0.35, faoReference: 'Maize (field/grain), FAO-56 Table 12' },
  Tomato: { kcIni: 0.6, kcMid: 1.15, kcEnd: 0.8, faoReference: 'Tomato, FAO-56 Table 12' },
  Vegetables: { kcIni: 0.7, kcMid: 1.05, kcEnd: 0.95, faoReference: 'Small vegetables, FAO-56 Table 12' },
  Groundnut: { kcIni: 0.4, kcMid: 1.15, kcEnd: 0.6, faoReference: 'Groundnut (peanut), FAO-56 Table 12' },
  Wheat: { kcIni: 0.3, kcMid: 1.15, kcEnd: 0.4, faoReference: 'Wheat, FAO-56 Table 12' },
  Other: { kcIni: 0.5, kcMid: 1.05, kcEnd: 0.7, faoReference: 'General annual crop estimate (FAO-56 range)' },
};

export const IRRIGATION_EFFICIENCY_PRESETS: Record<Exclude<IrrigationMethod, 'CUSTOM'>, number> = {
  DRIP: 0.9,
  SPRINKLER: 0.75,
  SURFACE: 0.6,
};

/**
 * Effective rainfall assumption:
 * - Daily rainfall below 2.0 mm is treated as 0 mm (evaporates from canopy/topsoil).
 * - For daily rainfall >= 2.0 mm, 75% is assumed to infiltrate the effective root zone
 *   (accounting for runoff and interception losses on smallholder plots).
 */
export const EFFECTIVE_RAINFALL_MIN_MM = 2.0;
export const EFFECTIVE_RAINFALL_FACTOR = 0.75;

export const SQM_PER_ACRE = 4046.8564224;
export const SQM_PER_HECTARE = 10000;

export function areaToSquareMeters(area: number, unit: 'acres' | 'hectares'): number {
  if (!Number.isFinite(area) || area <= 0) return 0;
  return unit === 'hectares' ? area * SQM_PER_HECTARE : area * SQM_PER_ACRE;
}

export function getCropKc(
  cropType: CropType,
  growthStage: GrowthStage
): { kc: number; stageKey: 'kc_ini' | 'kc_dev' | 'kc_mid' | 'kc_end'; reference: string } {
  const profile = FAO56_KC_PROFILES[cropType] || FAO56_KC_PROFILES.Other;
  switch (growthStage) {
    case 'Germination':
      return { kc: profile.kcIni, stageKey: 'kc_ini', reference: profile.faoReference };
    case 'Vegetative':
      return {
        kc: Number(((profile.kcIni + profile.kcMid) / 2).toFixed(2)),
        stageKey: 'kc_dev',
        reference: profile.faoReference,
      };
    case 'Flowering':
    case 'Grain Filling':
      return { kc: profile.kcMid, stageKey: 'kc_mid', reference: profile.faoReference };
    case 'Maturity':
    default:
      return { kc: profile.kcEnd, stageKey: 'kc_end', reference: profile.faoReference };
  }
}

export function computeEffectiveRainfallMm(precipitationMm: number | null): number | null {
  if (precipitationMm === null || !Number.isFinite(precipitationMm) || precipitationMm < 0) {
    return null;
  }
  if (precipitationMm < EFFECTIVE_RAINFALL_MIN_MM) {
    return 0;
  }
  return Number((precipitationMm * EFFECTIVE_RAINFALL_FACTOR).toFixed(2));
}

/**
 * Calculates daily crop water requirement using FAO-56 formulas:
 *   ETc (mm/day) = ET0 × Kc
 *   Net irrigation (mm) = max(0, ETc - effective rainfall)
 *   Litres = net irrigation (mm) × field area (m²) / irrigation efficiency
 * Note: 1 mm of water over 1 m² equals exactly 1 litre.
 * Never fabricates missing weather values: if ET0 or precipitation is null, dependent outputs are null.
 */
export function calculateDailyWaterRequirement(params: {
  et0Mm: number | null;
  precipitationMm: number | null;
  cropType: CropType;
  growthStage: GrowthStage;
  fieldAreaSqm: number;
  irrigationEfficiency: number;
}): Fao56DailyWaterResult {
  const { et0Mm, precipitationMm, cropType, growthStage, fieldAreaSqm, irrigationEfficiency } = params;
  const { kc, stageKey } = getCropKc(cropType, growthStage);
  const safeEfficiency =
    Number.isFinite(irrigationEfficiency) && irrigationEfficiency > 0 && irrigationEfficiency <= 1
      ? irrigationEfficiency
      : IRRIGATION_EFFICIENCY_PRESETS.DRIP;
  const safeAreaSqm = Number.isFinite(fieldAreaSqm) && fieldAreaSqm > 0 ? fieldAreaSqm : 0;

  const validEt0 = et0Mm !== null && Number.isFinite(et0Mm) && et0Mm >= 0 ? et0Mm : null;
  const etcMm = validEt0 !== null ? Number((validEt0 * kc).toFixed(2)) : null;
  const effectiveRainfallMm = computeEffectiveRainfallMm(precipitationMm);

  const netIrrigationMm =
    etcMm !== null && effectiveRainfallMm !== null
      ? Number(Math.max(0, etcMm - effectiveRainfallMm).toFixed(2))
      : null;

  const recommendedLiters =
    netIrrigationMm !== null && safeAreaSqm > 0
      ? Math.round((netIrrigationMm * safeAreaSqm) / safeEfficiency)
      : null;

  return {
    et0Mm: validEt0,
    kc,
    kcStageLabel: stageKey,
    etcMm,
    precipitationMm:
      precipitationMm !== null && Number.isFinite(precipitationMm) ? precipitationMm : null,
    effectiveRainfallMm,
    netIrrigationMm,
    fieldAreaSqm: safeAreaSqm,
    irrigationEfficiency: safeEfficiency,
    recommendedLiters,
  };
}
