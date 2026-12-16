export const SAFETY_LIMITS = {
  MIN_TANK_LEVEL_PCT: 15,
  RAIN_BLOCK_PROBABILITY_PCT: 70,
  MIN_DURATION_MINUTES: 1,
  MAX_DURATION_MINUTES: 180,
  DEFAULT_MAX_DAILY_PUMP_MINUTES: 360,
} as const;

export type CommandLanguage = 'en' | 'kn';

export interface ServerDeviceSafetySnapshot {
  exists: boolean;
  online: boolean;
  isStale: boolean;
  targetMoistureMax?: number;
  latestReading?: {
    soilMoisture?: number;
    waterTankLevel?: number;
    rainfallProbability?: number;
    sensorFault?: boolean;
  } | null;
}

export interface ClientSensorSafetySnapshot {
  soilMoisture?: number;
  waterTankLevel?: number;
  rainfallProbability?: number;
  sensorFault?: boolean;
  isStale?: boolean;
  offline?: boolean;
}

export interface EvaluateCommandSafetyInput {
  action: 'START_PUMP' | 'STOP_PUMP';
  mode: 'MANUAL' | 'AUTOMATIC';
  targetType: 'SIMULATED_PUMP' | 'FUTURE_ESP32_RELAY';
  durationMinutes: number;
  language: CommandLanguage;
  enablePhysicalPump: boolean;
  maxDailyPumpMinutes: number;
  dailyMinutesUsedToday: number;
  hasActiveCommand: boolean;
  linkedDevice: ServerDeviceSafetySnapshot | null;
  clientSnapshot?: ClientSensorSafetySnapshot | null;
  clientTargetMoistureMax?: number;
}

export interface EvaluateCommandSafetyResult {
  allowed: boolean;
  httpStatus?: 400 | 409 | 422;
  reason?: string;
  warning?: string;
  trustedSource: 'STOP_OVERRIDE' | 'SERVER_DEVICE' | 'SIMULATED_CLIENT';
}

function msg(lang: CommandLanguage, en: string, kn: string): string {
  return lang === 'kn' ? kn : en;
}

/**
 * Pure server-side pump safety evaluator.
 * Trust boundary:
 * - STOP_PUMP is always allowed.
 * - If a hardware device is linked, server-held telemetry and config are authoritative;
 *   client-supplied sensorSnapshot and targetMoistureMax are ignored.
 * - Client-supplied sensorSnapshot is honored ONLY when targetType === 'SIMULATED_PUMP'
 *   and no hardware device is linked to the field.
 */
export function evaluateCommandSafety(
  input: EvaluateCommandSafetyInput
): EvaluateCommandSafetyResult {
  const {
    action,
    mode,
    targetType,
    durationMinutes,
    language,
    enablePhysicalPump,
    maxDailyPumpMinutes,
    dailyMinutesUsedToday,
    hasActiveCommand,
    linkedDevice,
    clientSnapshot,
    clientTargetMoistureMax,
  } = input;

  if (action === 'STOP_PUMP') {
    return {
      allowed: true,
      trustedSource: 'STOP_OVERRIDE',
    };
  }

  if (targetType === 'FUTURE_ESP32_RELAY' && !enablePhysicalPump) {
    return {
      allowed: false,
      httpStatus: 422,
      trustedSource: linkedDevice?.exists ? 'SERVER_DEVICE' : 'SIMULATED_CLIENT',
      reason: msg(
        language,
        'Physical ESP32 relay actuation is disabled on this server (ENABLE_PHYSICAL_PUMP=false). Use SIMULATED_PUMP for safe testing.',
        'ಈ ಸರ್ವರ್‌ನಲ್ಲಿ ನೇರ ESP32 ರಿಲೇ ಪಂಪ್ ನಿಯಂತ್ರಣ ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಲಾಗಿದೆ. ಸುರಕ್ಷಿತ ಪರೀಕ್ಷೆಗಾಗಿ ಸಿಮ್ಯುಲೇಷನ್ ಪಂಪ್ ಬಳಸಿ.'
      ),
    };
  }

  if (
    typeof durationMinutes !== 'number' ||
    !Number.isFinite(durationMinutes) ||
    durationMinutes < SAFETY_LIMITS.MIN_DURATION_MINUTES ||
    durationMinutes > SAFETY_LIMITS.MAX_DURATION_MINUTES
  ) {
    return {
      allowed: false,
      httpStatus: 400,
      trustedSource: linkedDevice?.exists ? 'SERVER_DEVICE' : 'SIMULATED_CLIENT',
      reason: msg(
        language,
        `Irrigation duration must be between ${SAFETY_LIMITS.MIN_DURATION_MINUTES} and ${SAFETY_LIMITS.MAX_DURATION_MINUTES} minutes.`,
        `ನೀರಾವರಿ ಅವಧಿ ${SAFETY_LIMITS.MIN_DURATION_MINUTES} ರಿಂದ ${SAFETY_LIMITS.MAX_DURATION_MINUTES} ನಿಮಿಷಗಳ ನಡುವೆ ಇರಬೇಕು.`
      ),
    };
  }

  if (hasActiveCommand) {
    return {
      allowed: false,
      httpStatus: 409,
      trustedSource: linkedDevice?.exists ? 'SERVER_DEVICE' : 'SIMULATED_CLIENT',
      reason: msg(
        language,
        'An irrigation cycle is already active for this field. Stop the current cycle before starting a new one.',
        'ಈ ತಾಕಿನಲ್ಲಿ ಈಗಾಗಲೇ ನೀರಾವರಿ ಚಾಲನೆಯಲ್ಲಿದೆ. ಹೊಸ ಚಕ್ರ ಪ್ರಾರಂಭಿಸುವ ಮೊದಲು ಪ್ರಸ್ತುತ ಪಂಪ್ ನಿಲ್ಲಿಸಿ.'
      ),
    };
  }

  const effectiveDailyCap =
    Number.isFinite(maxDailyPumpMinutes) && maxDailyPumpMinutes > 0
      ? maxDailyPumpMinutes
      : SAFETY_LIMITS.DEFAULT_MAX_DAILY_PUMP_MINUTES;

  if (dailyMinutesUsedToday + durationMinutes > effectiveDailyCap) {
    const remaining = Math.max(0, Math.floor(effectiveDailyCap - dailyMinutesUsedToday));
    return {
      allowed: false,
      httpStatus: 422,
      trustedSource: linkedDevice?.exists ? 'SERVER_DEVICE' : 'SIMULATED_CLIENT',
      reason: msg(
        language,
        `Daily pump runtime limit (${effectiveDailyCap} min/day) would be exceeded. Remaining allowance today: ${remaining} min.`,
        `ದಿನದ ಗರಿಷ್ಠ ಪಂಪ್ ಚಾಲನಾ ಮಿತಿ (${effectiveDailyCap} ನಿಮಿಷ/ದಿನ) ಮೀರುತ್ತದೆ. ಇಂದು ಉಳಿದಿರುವ ಅವಧಿ: ${remaining} ನಿಮಿಷ.`
      ),
    };
  }

  // Branch 1: Linked hardware device exists -> server state is authoritative; ignore client snapshot.
  if (linkedDevice?.exists) {
    const reading = linkedDevice.latestReading || null;
    const hasFreshReading = Boolean(reading && linkedDevice.online && !linkedDevice.isStale);

    // Dry-run protection whenever server has any tank reading (both MANUAL and AUTOMATIC)
    if (
      reading &&
      typeof reading.waterTankLevel === 'number' &&
      reading.waterTankLevel < SAFETY_LIMITS.MIN_TANK_LEVEL_PCT
    ) {
      return {
        allowed: false,
        httpStatus: 422,
        trustedSource: 'SERVER_DEVICE',
        reason: msg(
          language,
          `Dry-run protection: server telemetry reports tank level at ${reading.waterTankLevel}% (minimum ${SAFETY_LIMITS.MIN_TANK_LEVEL_PCT}%).`,
          `ಪಂಪ್ ಸುರಕ್ಷತೆ: ಸಾಧನದ ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟ ${reading.waterTankLevel}% ಇದೆ (ಕನಿಷ್ಠ ${SAFETY_LIMITS.MIN_TANK_LEVEL_PCT}% ಅಗತ್ಯ).`
        ),
      };
    }

    if (mode === 'AUTOMATIC') {
      if (!hasFreshReading || !reading) {
        return {
          allowed: false,
          httpStatus: 422,
          trustedSource: 'SERVER_DEVICE',
          reason: msg(
            language,
            'Automatic irrigation blocked: linked ESP32 sensor is offline, stale, or has no fresh telemetry.',
            'ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ತಡೆಹಿಡಿಯಲಾಗಿದೆ: ಜೋಡಿಸಲಾದ ESP32 ಸೆನ್ಸರ್ ಆಫ್‌ಲೈನ್ ಆಗಿದೆ ಅಥವಾ ಹೊಸ ಮಾಹಿತಿ ಇಲ್ಲ.'
          ),
        };
      }

      if (reading.sensorFault) {
        return {
          allowed: false,
          httpStatus: 422,
          trustedSource: 'SERVER_DEVICE',
          reason: msg(
            language,
            'Automatic irrigation blocked: linked ESP32 reports a soil sensor fault.',
            'ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ತಡೆಹಿಡಿಯಲಾಗಿದೆ: ESP32 ಮಣ್ಣಿನ ಸೆನ್ಸರ್‌ನಲ್ಲಿ ದೋಷ ಕಂಡುಬಂದಿದೆ.'
          ),
        };
      }

      if (
        typeof reading.rainfallProbability === 'number' &&
        reading.rainfallProbability >= SAFETY_LIMITS.RAIN_BLOCK_PROBABILITY_PCT
      ) {
        return {
          allowed: false,
          httpStatus: 422,
          trustedSource: 'SERVER_DEVICE',
          reason: msg(
            language,
            `Automatic irrigation skipped: rain probability is ${reading.rainfallProbability}% (>= ${SAFETY_LIMITS.RAIN_BLOCK_PROBABILITY_PCT}%).`,
            `ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ತಡೆಹಿಡಿಯಲಾಗಿದೆ: ಮಳೆಯ ಸಾಧ್ಯತೆ ${reading.rainfallProbability}% ಇದೆ.`
          ),
        };
      }

      if (
        typeof linkedDevice.targetMoistureMax === 'number' &&
        typeof reading.soilMoisture === 'number' &&
        reading.soilMoisture >= linkedDevice.targetMoistureMax
      ) {
        return {
          allowed: false,
          httpStatus: 422,
          trustedSource: 'SERVER_DEVICE',
          reason: msg(
            language,
            `Automatic irrigation skipped: soil moisture (${reading.soilMoisture}%) is already at or above target maximum (${linkedDevice.targetMoistureMax}%).`,
            `ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ಅಗತ್ಯವಿಲ್ಲ: ಮಣ್ಣಿನ ತೇವಾಂಶ (${reading.soilMoisture}%) ಈಗಾಗಲೇ ಗುರಿ ಮಿತಿ (${linkedDevice.targetMoistureMax}%) ತಲುಪಿದೆ.`
          ),
        };
      }

      return {
        allowed: true,
        trustedSource: 'SERVER_DEVICE',
      };
    }

    // MANUAL mode on a linked hardware device
    const hasTankData = Boolean(reading && typeof reading.waterTankLevel === 'number');
    if (!hasTankData) {
      return {
        allowed: true,
        trustedSource: 'SERVER_DEVICE',
        warning: msg(
          language,
          'Manual pump started without verified tank telemetry from the linked ESP32 device. Monitor water level closely.',
          'ಜೋಡಿಸಲಾದ ESP32 ಸಾಧನದಿಂದ ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟದ ಮಾಹಿತಿ ಇಲ್ಲದೆ ಕೈಯಾರೆ ಪಂಪ್ ಪ್ರಾರಂಭಿಸಲಾಗಿದೆ. ನೀರಿನ ಮಟ್ಟವನ್ನು ಗಮನಿಸಿ.'
        ),
      };
    }

    if (!hasFreshReading) {
      return {
        allowed: true,
        trustedSource: 'SERVER_DEVICE',
        warning: msg(
          language,
          'Manual pump started while linked ESP32 telemetry is stale or offline. Tank check used last known reading.',
          'ESP32 ಮಾಹಿತಿ ಹಳೆಯದಾಗಿದೆ ಅಥವಾ ಆಫ್‌ಲೈನ್ ಇದೆ. ಕೊನೆಯ ಟ್ಯಾಂಕ್ ಮಾಹಿತಿಯ ಆಧಾರದ ಮೇಲೆ ಕೈಯಾರೆ ಪಂಪ್ ಪ್ರಾರಂಭಿಸಲಾಗಿದೆ.'
        ),
      };
    }

    return {
      allowed: true,
      trustedSource: 'SERVER_DEVICE',
    };
  }

  // Branch 2: No linked hardware device -> honor client snapshot ONLY for SIMULATED_PUMP
  if (targetType !== 'SIMULATED_PUMP') {
    return {
      allowed: false,
      httpStatus: 422,
      trustedSource: 'SIMULATED_CLIENT',
      reason: msg(
        language,
        'No linked ESP32 hardware device found for this field.',
        'ಈ ತಾಕಿಗೆ ಯಾವುದೇ ESP32 ಸಾಧನ ಜೋಡಿಸಲಾಗಿಲ್ಲ.'
      ),
    };
  }

  const snap = clientSnapshot || {};

  if (
    typeof snap.waterTankLevel === 'number' &&
    snap.waterTankLevel < SAFETY_LIMITS.MIN_TANK_LEVEL_PCT
  ) {
    return {
      allowed: false,
      httpStatus: 422,
      trustedSource: 'SIMULATED_CLIENT',
      reason: msg(
        language,
        `Dry-run protection: water tank level is critically low (${snap.waterTankLevel}%). Refill tank before starting pump.`,
        `ಪಂಪ್ ಸುರಕ್ಷತೆ: ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟ ತುಂಬಾ ಕಡಿಮೆ ಇದೆ (${snap.waterTankLevel}%). ಪಂಪ್ ಚಾಲನೆ ಮಾಡುವ ಮೊದಲು ನೀರು ತುಂಬಿಸಿ.`
      ),
    };
  }

  if (mode === 'AUTOMATIC') {
    if (snap.offline || snap.isStale) {
      return {
        allowed: false,
        httpStatus: 422,
        trustedSource: 'SIMULATED_CLIENT',
        reason: msg(
          language,
          'Automatic irrigation blocked: sensor is offline or reading is stale.',
          'ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ತಡೆಹಿಡಿಯಲಾಗಿದೆ: ಸೆನ್ಸರ್ ಆಫ್‌ಲೈನ್ ಆಗಿದೆ ಅಥವಾ ಮಾಹಿತಿ ಹಳೆಯದಾಗಿದೆ.'
        ),
      };
    }

    if (snap.sensorFault) {
      return {
        allowed: false,
        httpStatus: 422,
        trustedSource: 'SIMULATED_CLIENT',
        reason: msg(
          language,
          'Automatic irrigation blocked: sensor fault detected.',
          'ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ತಡೆಹಿಡಿಯಲಾಗಿದೆ: ಸೆನ್ಸರ್ ದೋಷ ಕಂಡುಬಂದಿದೆ.'
        ),
      };
    }

    if (
      typeof snap.rainfallProbability === 'number' &&
      snap.rainfallProbability >= SAFETY_LIMITS.RAIN_BLOCK_PROBABILITY_PCT
    ) {
      return {
        allowed: false,
        httpStatus: 422,
        trustedSource: 'SIMULATED_CLIENT',
        reason: msg(
          language,
          `Automatic irrigation skipped: rain probability is ${snap.rainfallProbability}% (>= ${SAFETY_LIMITS.RAIN_BLOCK_PROBABILITY_PCT}%).`,
          `ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ತಡೆಹಿಡಿಯಲಾಗಿದೆ: ಮಳೆಯ ಸಾಧ್ಯತೆ ${snap.rainfallProbability}% ಇದೆ.`
        ),
      };
    }

    if (
      typeof clientTargetMoistureMax === 'number' &&
      typeof snap.soilMoisture === 'number' &&
      snap.soilMoisture >= clientTargetMoistureMax
    ) {
      return {
        allowed: false,
        httpStatus: 422,
        trustedSource: 'SIMULATED_CLIENT',
        reason: msg(
          language,
          `Automatic irrigation skipped: soil moisture (${snap.soilMoisture}%) is already above target maximum (${clientTargetMoistureMax}%).`,
          `ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ಅಗತ್ಯವಿಲ್ಲ: ಮಣ್ಣಿನ ತೇವಾಂಶ (${snap.soilMoisture}%) ಈಗಾಗಲೇ ಗುರಿ ಮಿತಿ (${clientTargetMoistureMax}%) ತಲುಪಿದೆ.`
        ),
      };
    }
  }

  return {
    allowed: true,
    trustedSource: 'SIMULATED_CLIENT',
  };
}
