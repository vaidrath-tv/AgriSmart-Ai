import { SOIL_MODIFIERS } from '../data/cropProfiles';
import { Field, SensorReading } from '../types';

export interface FieldSimulationState {
  soilMoisture: number;
  soilTemperature: number;
  airTemperature: number;
  airHumidity: number;
  waterTankLevel: number;
  waterFlowRate: number;
  rainfallProbability: number;
  online: boolean;
  lastUpdatedMs: number;
}

export function createInitialFieldSimulation(field: Field, seedIndex = 0): FieldSimulationState {
  const offset = ((seedIndex * 7) % 15) - 6;
  const startMoisture = Math.max(
    18,
    Math.min(82, Math.round((field.targetMoistureMin + offset) * 10) / 10)
  );
  return {
    soilMoisture: startMoisture,
    soilTemperature: Number((24.2 + (seedIndex % 4) * 0.9).toFixed(1)),
    airTemperature: Number((29.5 + (seedIndex % 3) * 1.1).toFixed(1)),
    airHumidity: Number((58 + (seedIndex % 5) * 3).toFixed(0)),
    waterTankLevel: Math.max(45, 82 - seedIndex * 6),
    waterFlowRate: field.pumpRunning ? field.flowRateLpm : 0,
    rainfallProbability: 15 + (seedIndex % 4) * 8,
    online: true,
    lastUpdatedMs: Date.now(),
  };
}

export function stepFieldSimulation(
  current: FieldSimulationState,
  field: Field,
  tankCapacityLiters: number,
  liveRainProb?: number
): FieldSimulationState {
  if (!current.online) {
    return { ...current, waterFlowRate: 0 };
  }

  const soilMod = SOIL_MODIFIERS[field.soilType] || SOIL_MODIFIERS.Loamy;
  const jitter = (Math.random() - 0.5) * 0.9;

  let nextMoisture = current.soilMoisture;
  let nextTank = current.waterTankLevel;
  let flowRate = 0;

  if (field.pumpRunning && current.waterTankLevel > 5) {
    // Pump actively replenishing simulated soil moisture
    flowRate = field.flowRateLpm;
    const gain = 1.9 * soilMod.absorptionMultiplier + Math.random() * 0.4;
    nextMoisture = Math.min(95, current.soilMoisture + gain);
    const litersUsedPerStep = field.flowRateLpm * 0.35;
    const tankDropPct = (litersUsedPerStep / Math.max(500, tankCapacityLiters)) * 100;
    nextTank = Math.max(5, current.waterTankLevel - Math.max(0.4, tankDropPct));
  } else {
    // Natural evapotranspiration + soil drainage
    const heatFactor = current.airTemperature > 32 ? 1.25 : 1.0;
    const loss = (0.55 * soilMod.drainageRatePerTick * heatFactor) + Math.max(0, jitter * 0.3);
    nextMoisture = Math.max(8, current.soilMoisture - loss);
  }

  const nextAirTemp = Math.max(14, Math.min(44, current.airTemperature + (Math.random() - 0.5) * 0.5));
  const nextSoilTemp = Math.max(12, Math.min(40, current.soilTemperature + (nextAirTemp - current.soilTemperature) * 0.08 + (Math.random() - 0.5) * 0.2));
  const nextHumidity = Math.max(22, Math.min(95, current.airHumidity + (Math.random() - 0.5) * 1.4));
  const nextRainProb =
    typeof liveRainProb === 'number'
      ? liveRainProb
      : Math.max(0, Math.min(95, current.rainfallProbability + (Math.random() - 0.5) * 3));

  return {
    soilMoisture: Number(nextMoisture.toFixed(1)),
    soilTemperature: Number(nextSoilTemp.toFixed(1)),
    airTemperature: Number(nextAirTemp.toFixed(1)),
    airHumidity: Number(nextHumidity.toFixed(0)),
    waterTankLevel: Number(nextTank.toFixed(1)),
    waterFlowRate: Number(flowRate.toFixed(1)),
    rainfallProbability: Math.round(nextRainProb),
    online: true,
    lastUpdatedMs: Date.now(),
  };
}

export function buildSimulatedReading(
  ownerId: string,
  field: Field,
  sim: FieldSimulationState
): SensorReading {
  const now = Date.now();
  return {
    id: `sim_${field.id}_${now}`,
    ownerId,
    farmId: field.farmId,
    fieldId: field.id,
    deviceId: 'sim-engine',
    source: 'SIMULATED',
    soilMoisture: sim.soilMoisture,
    soilTemperature: sim.soilTemperature,
    airTemperature: sim.airTemperature,
    airHumidity: sim.airHumidity,
    waterTankLevel: sim.waterTankLevel,
    waterFlowRate: sim.waterFlowRate,
    rainfallProbability: sim.rainfallProbability,
    sensorFault: !sim.online,
    deviceTimestamp: new Date(now).toISOString(),
    createdAtMs: now,
  };
}

export function generateInitialHistory(
  ownerId: string,
  field: Field,
  currentSim: FieldSimulationState,
  points = 14
): SensorReading[] {
  const history: SensorReading[] = [];
  const now = Date.now();
  let moisture = Math.min(82, currentSim.soilMoisture + 9);

  for (let i = points; i >= 1; i--) {
    const ts = now - i * 3600_000;
    moisture = Math.max(16, Math.min(88, moisture - 0.65 + (Math.random() - 0.45) * 2.2));
    history.push({
      id: `hist_${field.id}_${ts}`,
      ownerId,
      farmId: field.farmId,
      fieldId: field.id,
      deviceId: 'sim-engine',
      source: 'SIMULATED',
      soilMoisture: Number(moisture.toFixed(1)),
      soilTemperature: Number((currentSim.soilTemperature + (Math.random() - 0.5) * 1.6).toFixed(1)),
      airTemperature: Number((currentSim.airTemperature + (Math.random() - 0.5) * 2.5).toFixed(1)),
      airHumidity: Number(Math.max(25, Math.min(92, currentSim.airHumidity + (Math.random() - 0.5) * 6)).toFixed(0)),
      waterTankLevel: Number(Math.min(98, currentSim.waterTankLevel + i * 0.4).toFixed(1)),
      waterFlowRate: 0,
      rainfallProbability: currentSim.rainfallProbability,
      sensorFault: false,
      deviceTimestamp: new Date(ts).toISOString(),
      createdAtMs: ts,
    });
  }
  return history;
}
