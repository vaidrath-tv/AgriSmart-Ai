export type LanguageCode = 'en' | 'kn';
export type UnitSystem = 'metric' | 'imperial';
export type OperatingMode = 'SIMULATION' | 'HARDWARE' | 'HYBRID';

export type CropType =
  | 'Rice'
  | 'Ragi'
  | 'Sugarcane'
  | 'Coconut'
  | 'Maize'
  | 'Tomato'
  | 'Groundnut'
  | 'Vegetables'
  | 'Wheat'
  | 'Other';

export type SoilType =
  | 'Sandy'
  | 'Clay'
  | 'Loamy'
  | 'Silty'
  | 'Black soil'
  | 'Red soil';

export type GrowthStage =
  | 'Germination'
  | 'Vegetative'
  | 'Flowering'
  | 'Grain Filling'
  | 'Maturity';

export type DataSource = 'SIMULATED' | 'HARDWARE';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  farmLocation?: string;
  preferredLanguage: LanguageCode;
  units: UnitSystem;
  operatingMode: OperatingMode;
  notificationsEnabled: boolean;
}

export interface FarmBoundarySavePayload {
  boundaryGeoJson: string;
  boundaryAreaSqm: number;
  boundaryAreaAcres: number;
  boundaryAreaGuntas: number;
  latitude?: number;
  longitude?: number;
}

export interface Farm {
  id: string;
  ownerId: string;
  name: string;
  location: string;
  latitude?: number;
  longitude?: number;
  totalArea: number;
  areaUnit: 'acres' | 'hectares';
  tankCapacityLiters: number;
  baselineDailyLiters: number;
  boundaryGeoJson?: string;
  boundaryAreaSqm?: number;
  boundaryAreaAcres?: number;
  boundaryAreaGuntas?: number;
}

export interface Field {
  id: string;
  ownerId: string;
  farmId: string;
  name: string;
  area: number;
  areaUnit: 'acres' | 'hectares';
  cropType: CropType;
  soilType: SoilType;
  sowingDate: string;
  growthStage: GrowthStage;
  targetMoistureMin: number;
  targetMoistureMax: number;
  flowRateLpm: number;
  pumpMode: 'MANUAL' | 'AUTOMATIC';
  pumpRunning: boolean;
}

export interface CropProfileDefault {
  cropType: CropType;
  baseMoistureMin: number;
  baseMoistureMax: number;
  optimalTempMin: number;
  optimalTempMax: number;
  waterNeedMmPerDay: number;
  notes: string;
}

export interface SoilRetentionModifier {
  soilType: SoilType;
  moistureOffset: number;
  drainageRatePerTick: number;
  absorptionMultiplier: number;
  description: string;
}

export interface SensorReading {
  id: string;
  ownerId: string;
  farmId: string;
  fieldId: string;
  deviceId?: string;
  source: DataSource;
  soilMoisture: number;
  soilTemperature: number;
  airTemperature: number;
  airHumidity: number;
  waterTankLevel: number;
  waterFlowRate: number;
  rainfallProbability: number;
  sensorFault: boolean;
  deviceTimestamp: string;
  createdAtMs: number;
}

export interface RegisteredDevice {
  deviceId: string;
  ownerId: string;
  farmId: string;
  fieldId: string;
  deviceName: string;
  hardwareModel: string;
  firmwareVersion: string;
  tokenPrefix?: string;
  status: 'ONLINE' | 'OFFLINE' | 'REGISTERED';
  online?: boolean;
  wifiRssi?: number | null;
  ipAddress?: string | null;
  uptimeSec?: number;
  soilSensorOk: boolean;
  dhtSensorOk: boolean;
  tankSensorOk: boolean;
  flowSensorOk: boolean;
  lastHeartbeatAt?: string | null;
  latestReading?: SensorReading | null;
  latestReadingAgeSec?: number | null;
  isStale?: boolean;
  config?: {
    pollingIntervalSec: number;
    heartbeatTimeoutSec: number;
    moistureCalibrationDry: number;
    moistureCalibrationWet: number;
    autoControlEnabled: boolean;
  };
}

export type IrrigationDecisionCode =
  | 'IRRIGATE_NOW'
  | 'DELAY_RAIN'
  | 'NO_IRRIGATION_NEEDED'
  | 'CHECK_TANK_LOW'
  | 'SENSOR_UNAVAILABLE';

export interface IrrigationDecisionResult {
  decision: IrrigationDecisionCode;
  shouldIrrigate: boolean;
  recommendedDurationMinutes: number;
  estimatedWaterLiters: number;
  ruleSummary: string;
  nextAction: string;
  factors: Array<{ label: string; value: string; impact: 'positive' | 'warning' | 'neutral' }>;
  dataSource: DataSource;
  weatherAvailable: boolean;
  soilMoistureAtDecision: number;
  targetMoistureMin: number;
  rainfallProbability: number;
  tankLevelAtDecision: number;
  fao56Daily?: Fao56DailyWaterResult | null;
}

export type IrrigationMethod = 'DRIP' | 'SPRINKLER' | 'SURFACE' | 'CUSTOM';

export interface Fao56DailyWaterResult {
  et0Mm: number | null;
  kc: number;
  kcStageLabel: string;
  etcMm: number | null;
  precipitationMm: number | null;
  effectiveRainfallMm: number | null;
  netIrrigationMm: number | null;
  fieldAreaSqm: number;
  irrigationEfficiency: number;
  recommendedLiters: number | null;
}

export interface AiRecommendationRecord extends IrrigationDecisionResult {
  id: string;
  ownerId: string;
  farmId: string;
  fieldId: string;
  aiExplanation: string;
  createdAtMs: number;
}

export interface IrrigationLog {
  id: string;
  ownerId: string;
  farmId: string;
  fieldId: string;
  mode: 'MANUAL' | 'AUTOMATIC';
  source: 'SIMULATED_PUMP' | 'HARDWARE_RELAY';
  status: 'RUNNING' | 'COMPLETED' | 'STOPPED';
  durationMinutes: number;
  waterConsumedLiters: number;
  moistureBefore: number;
  moistureAfter: number;
  reason: string;
  createdAtMs: number;
}

export type NotificationType =
  | 'LOW_MOISTURE'
  | 'HEAVY_RAIN'
  | 'LOW_TANK'
  | 'PUMP_STARTED'
  | 'PUMP_STOPPED'
  | 'IRRIGATION_COMPLETED'
  | 'SENSOR_OFFLINE'
  | 'DEVICE_ALERT';

export interface AppNotification {
  id: string;
  ownerId: string;
  farmId?: string;
  fieldId?: string;
  type: NotificationType;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  read: boolean;
  createdAtMs: number;
}

export interface GeocodingLocation {
  id?: number;
  name: string;
  admin1?: string;
  admin2?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  elevation: number | null;
  timezone?: string;
}

export interface WeatherSoilMoistureSnapshot {
  time: string | null;
  depth0to1cm: number | null;
  depth3to9cm: number | null;
  depth9to27cm: number | null;
}

export interface WeatherForecastDay {
  date: string;
  weatherCode: number | null;
  tempMax: number | null;
  tempMin: number | null;
  precipitationSumMm: number | null;
  precipitationProbabilityMax: number | null;
  et0Mm: number | null;
  windSpeedMaxKmh: number | null;
  soilMoisture0to1cm?: number | null;
  soilMoisture3to9cm?: number | null;
  soilMoisture9to27cm?: number | null;
}

export interface WeatherData {
  source: 'OPEN_METEO_LIVE' | 'SAMPLE_FALLBACK';
  locationName: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  fetchedAt: string;
  current: {
    temperatureC: number | null;
    humidityPct: number | null;
    precipitationMm: number | null;
    windSpeedKmh: number | null;
    weatherCode: number | null;
    precipitationProbabilityPct: number | null;
  };
  soilMoisture?: WeatherSoilMoistureSnapshot;
  daily: WeatherForecastDay[];
}

export type DashboardPage =
  | 'dashboard'
  | 'farm'
  | 'soil'
  | 'advisor'
  | 'weather'
  | 'irrigation'
  | 'devices'
  | 'analytics'
  | 'notifications'
  | 'assistant'
  | 'profile'
  | 'settings';
