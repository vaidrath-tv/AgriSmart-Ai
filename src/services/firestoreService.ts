import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AiRecommendationRecord,
  AppNotification,
  Farm,
  FarmBoundarySavePayload,
  Field,
  IrrigationLog,
  RegisteredDevice,
  SensorReading,
  UserProfile,
} from '../types';

function requireSignedInUid(): string {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) {
    throw new Error('Please sign in to save and view your farm data.');
  }
  return currentUid;
}

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? Date.now() : parsed;
  }
  return Date.now();
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: d.uid,
      fullName: d.fullName,
      email: d.email,
      phone: d.phone || '',
      farmLocation: d.farmLocation || '',
      preferredLanguage: d.preferredLanguage || 'en',
      units: d.units || 'metric',
      operatingMode: d.operatingMode || 'SIMULATION',
      notificationsEnabled: d.notificationsEnabled ?? true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createOrUpdateUserProfile(
  profile: UserProfile,
  isNew: boolean
): Promise<void> {
  const ownerUid = requireSignedInUid();
  const path = `users/${ownerUid}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', ownerUid), {
        uid: ownerUid,
        fullName: profile.fullName.trim().slice(0, 120) || 'Farmer',
        email: profile.email.trim().slice(0, 200),
        phone: (profile.phone || '').trim().slice(0, 30),
        farmLocation: (profile.farmLocation || 'Mysuru, Karnataka').trim().slice(0, 160),
        preferredLanguage: profile.preferredLanguage,
        units: profile.units,
        operatingMode: profile.operatingMode,
        notificationsEnabled: profile.notificationsEnabled,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', ownerUid), {
        fullName: profile.fullName.trim().slice(0, 120) || 'Farmer',
        phone: (profile.phone || '').trim().slice(0, 30),
        farmLocation: (profile.farmLocation || '').trim().slice(0, 160),
        preferredLanguage: profile.preferredLanguage,
        units: profile.units,
        operatingMode: profile.operatingMode,
        notificationsEnabled: profile.notificationsEnabled,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function listUserFarms(_uid: string): Promise<Farm[]> {
  try {
    const ownerUid = requireSignedInUid();
    const q = query(collection(db, 'farms'), where('ownerId', '==', ownerUid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Farm, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'farms');
  }
}

function sanitizeBoundaryFields(
  input: Partial<FarmBoundarySavePayload>
): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  if (typeof input.latitude === 'number' && Number.isFinite(input.latitude)) {
    out.latitude = Math.max(-90, Math.min(90, Number(input.latitude.toFixed(6))));
  }
  if (typeof input.longitude === 'number' && Number.isFinite(input.longitude)) {
    out.longitude = Math.max(-180, Math.min(180, Number(input.longitude.toFixed(6))));
  }
  if (typeof input.boundaryGeoJson === 'string') {
    out.boundaryGeoJson = input.boundaryGeoJson.slice(0, 16000);
  }
  if (typeof input.boundaryAreaSqm === 'number' && Number.isFinite(input.boundaryAreaSqm)) {
    out.boundaryAreaSqm = Math.max(0, Math.min(1000000000, Number(input.boundaryAreaSqm.toFixed(2))));
  }
  if (typeof input.boundaryAreaAcres === 'number' && Number.isFinite(input.boundaryAreaAcres)) {
    out.boundaryAreaAcres = Math.max(0, Math.min(250000, Number(input.boundaryAreaAcres.toFixed(4))));
  }
  if (typeof input.boundaryAreaGuntas === 'number' && Number.isFinite(input.boundaryAreaGuntas)) {
    out.boundaryAreaGuntas = Math.max(0, Math.min(10000000, Number(input.boundaryAreaGuntas.toFixed(2))));
  }
  return out;
}

export async function createFarmDoc(_uid: string, farm: Omit<Farm, 'id' | 'ownerId'>): Promise<Farm> {
  try {
    const ownerUid = requireSignedInUid();
    const boundaryFields = sanitizeBoundaryFields(farm);
    const payload = {
      ownerId: ownerUid,
      name: farm.name.trim().slice(0, 120),
      location: farm.location.trim().slice(0, 160),
      totalArea: Math.max(0.01, Math.min(100000, Number(farm.totalArea) || 1)),
      areaUnit: farm.areaUnit,
      tankCapacityLiters: Math.max(50, Math.min(10000000, Number(farm.tankCapacityLiters) || 5000)),
      baselineDailyLiters: Math.max(10, Math.min(1000000, Number(farm.baselineDailyLiters) || 1200)),
      ...boundaryFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'farms'), payload);
    return {
      id: ref.id,
      ownerId: ownerUid,
      name: payload.name,
      location: payload.location,
      totalArea: payload.totalArea,
      areaUnit: payload.areaUnit,
      tankCapacityLiters: payload.tankCapacityLiters,
      baselineDailyLiters: payload.baselineDailyLiters,
      ...(boundaryFields as Partial<FarmBoundarySavePayload>),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'farms');
  }
}

export async function updateFarmDoc(
  farmId: string,
  updates: Pick<Farm, 'name' | 'location' | 'totalArea' | 'areaUnit' | 'tankCapacityLiters' | 'baselineDailyLiters'> &
    Partial<FarmBoundarySavePayload>
): Promise<void> {
  try {
    const boundaryFields = sanitizeBoundaryFields(updates);
    await updateDoc(doc(db, 'farms', farmId), {
      name: updates.name.trim().slice(0, 120),
      location: updates.location.trim().slice(0, 160),
      totalArea: Math.max(0.01, Math.min(100000, Number(updates.totalArea) || 1)),
      areaUnit: updates.areaUnit,
      tankCapacityLiters: Math.max(50, Math.min(10000000, Number(updates.tankCapacityLiters) || 5000)),
      baselineDailyLiters: Math.max(10, Math.min(1000000, Number(updates.baselineDailyLiters) || 1200)),
      ...boundaryFields,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `farms/${farmId}`);
  }
}

export async function updateFarmBoundaryDoc(
  farmId: string,
  boundary: FarmBoundarySavePayload
): Promise<void> {
  try {
    const boundaryFields = sanitizeBoundaryFields(boundary);
    await updateDoc(doc(db, 'farms', farmId), {
      ...boundaryFields,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `farms/${farmId}`);
  }
}

export async function listUserFields(_uid: string): Promise<Field[]> {
  try {
    const ownerUid = requireSignedInUid();
    const q = query(collection(db, 'fields'), where('ownerId', '==', ownerUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Field, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'fields');
  }
}

export async function createFieldDoc(_uid: string, field: Omit<Field, 'id' | 'ownerId'>): Promise<Field> {
  try {
    const ownerUid = requireSignedInUid();
    const minM = Math.max(5, Math.min(90, Number(field.targetMoistureMin) || 40));
    const maxM = Math.max(minM + 5, Math.min(100, Number(field.targetMoistureMax) || 68));
    const payload = {
      ownerId: ownerUid,
      farmId: field.farmId,
      name: field.name.trim().slice(0, 120),
      area: Math.max(0.01, Math.min(100000, Number(field.area) || 1)),
      areaUnit: field.areaUnit,
      cropType: field.cropType,
      soilType: field.soilType,
      sowingDate: field.sowingDate.slice(0, 32),
      growthStage: field.growthStage,
      targetMoistureMin: minM,
      targetMoistureMax: maxM,
      flowRateLpm: Math.max(1, Math.min(5000, Number(field.flowRateLpm) || 35)),
      pumpMode: field.pumpMode,
      pumpRunning: Boolean(field.pumpRunning),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'fields'), payload);
    return {
      id: ref.id,
      ownerId: ownerUid,
      farmId: payload.farmId,
      name: payload.name,
      area: payload.area,
      areaUnit: payload.areaUnit,
      cropType: payload.cropType,
      soilType: payload.soilType,
      sowingDate: payload.sowingDate,
      growthStage: payload.growthStage,
      targetMoistureMin: payload.targetMoistureMin,
      targetMoistureMax: payload.targetMoistureMax,
      flowRateLpm: payload.flowRateLpm,
      pumpMode: payload.pumpMode,
      pumpRunning: payload.pumpRunning,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'fields');
  }
}

export async function updateFieldPumpDoc(
  fieldId: string,
  pumpMode: 'MANUAL' | 'AUTOMATIC',
  pumpRunning: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'fields', fieldId), {
      pumpMode,
      pumpRunning,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `fields/${fieldId}`);
  }
}

export async function deleteFieldDoc(fieldId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'fields', fieldId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `fields/${fieldId}`);
  }
}

export async function saveSensorReadingDoc(reading: Omit<SensorReading, 'id' | 'createdAtMs'>): Promise<string> {
  try {
    const ownerUid = requireSignedInUid();
    const ref = await addDoc(collection(db, 'sensorReadings'), {
      ownerId: ownerUid,
      farmId: reading.farmId,
      fieldId: reading.fieldId,
      deviceId: (reading.deviceId || 'sim-engine').slice(0, 128),
      source: reading.source,
      soilMoisture: Math.max(0, Math.min(100, Number(reading.soilMoisture) || 0)),
      soilTemperature: Math.max(-20, Math.min(70, Number(reading.soilTemperature) || 25)),
      airTemperature: Math.max(-30, Math.min(70, Number(reading.airTemperature) || 28)),
      airHumidity: Math.max(0, Math.min(100, Number(reading.airHumidity) || 55)),
      waterTankLevel: Math.max(0, Math.min(100, Number(reading.waterTankLevel) || 75)),
      waterFlowRate: Math.max(0, Math.min(5000, Number(reading.waterFlowRate) || 0)),
      rainfallProbability: Math.max(0, Math.min(100, Number(reading.rainfallProbability) || 0)),
      sensorFault: Boolean(reading.sensorFault),
      deviceTimestamp: reading.deviceTimestamp.slice(0, 64),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'sensorReadings');
  }
}

export async function listSensorReadings(_uid: string): Promise<SensorReading[]> {
  try {
    const ownerUid = requireSignedInUid();
    const q = query(
      collection(db, 'sensorReadings'),
      where('ownerId', '==', ownerUid),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          farmId: data.farmId,
          fieldId: data.fieldId,
          deviceId: data.deviceId,
          source: data.source,
          soilMoisture: data.soilMoisture,
          soilTemperature: data.soilTemperature,
          airTemperature: data.airTemperature,
          airHumidity: data.airHumidity,
          waterTankLevel: data.waterTankLevel,
          waterFlowRate: data.waterFlowRate,
          rainfallProbability: data.rainfallProbability,
          sensorFault: data.sensorFault,
          deviceTimestamp: data.deviceTimestamp,
          createdAtMs: tsToMs(data.createdAt),
        } as SensorReading;
      })
      .reverse();
  } catch (err) {
    // Fallback without orderBy if composite index is building
    try {
      const ownerUid = requireSignedInUid();
      const q2 = query(collection(db, 'sensorReadings'), where('ownerId', '==', ownerUid), limit(60));
      const snap = await getDocs(q2);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            farmId: data.farmId,
            fieldId: data.fieldId,
            deviceId: data.deviceId,
            source: data.source,
            soilMoisture: data.soilMoisture,
            soilTemperature: data.soilTemperature,
            airTemperature: data.airTemperature,
            airHumidity: data.airHumidity,
            waterTankLevel: data.waterTankLevel,
            waterFlowRate: data.waterFlowRate,
            rainfallProbability: data.rainfallProbability,
            sensorFault: data.sensorFault,
            deviceTimestamp: data.deviceTimestamp,
            createdAtMs: tsToMs(data.createdAt),
          } as SensorReading;
        })
        .sort((a, b) => a.createdAtMs - b.createdAtMs);
    } catch (err2) {
      handleFirestoreError(err2, OperationType.LIST, 'sensorReadings');
    }
  }
}

export async function saveIrrigationLogDoc(log: Omit<IrrigationLog, 'id' | 'createdAtMs'>): Promise<string> {
  try {
    const ownerUid = requireSignedInUid();
    const ref = await addDoc(collection(db, 'irrigationLogs'), {
      ownerId: ownerUid,
      farmId: log.farmId,
      fieldId: log.fieldId,
      mode: log.mode,
      source: log.source,
      status: log.status,
      durationMinutes: Math.max(0, Math.min(1440, Number(log.durationMinutes) || 0)),
      waterConsumedLiters: Math.max(0, Math.min(1000000, Number(log.waterConsumedLiters) || 0)),
      moistureBefore: Math.max(0, Math.min(100, Number(log.moistureBefore) || 0)),
      moistureAfter: Math.max(0, Math.min(100, Number(log.moistureAfter) || 0)),
      reason: log.reason.slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'irrigationLogs');
  }
}

export async function listIrrigationLogs(_uid: string): Promise<IrrigationLog[]> {
  try {
    const ownerUid = requireSignedInUid();
    const q = query(collection(db, 'irrigationLogs'), where('ownerId', '==', ownerUid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          farmId: data.farmId,
          fieldId: data.fieldId,
          mode: data.mode,
          source: data.source,
          status: data.status,
          durationMinutes: data.durationMinutes,
          waterConsumedLiters: data.waterConsumedLiters,
          moistureBefore: data.moistureBefore,
          moistureAfter: data.moistureAfter,
          reason: data.reason,
          createdAtMs: tsToMs(data.createdAt),
        } as IrrigationLog;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'irrigationLogs');
  }
}

export async function saveRecommendationDoc(
  rec: Omit<AiRecommendationRecord, 'id' | 'createdAtMs' | 'factors' | 'shouldIrrigate'>
): Promise<string> {
  try {
    const ownerUid = requireSignedInUid();
    const ref = await addDoc(collection(db, 'aiRecommendations'), {
      ownerId: ownerUid,
      farmId: rec.farmId,
      fieldId: rec.fieldId,
      decision: rec.decision,
      recommendedDurationMinutes: Math.max(0, Math.min(360, rec.recommendedDurationMinutes)),
      estimatedWaterLiters: Math.max(0, Math.min(500000, rec.estimatedWaterLiters)),
      ruleSummary: rec.ruleSummary.slice(0, 500),
      aiExplanation: rec.aiExplanation.slice(0, 2000),
      nextAction: rec.nextAction.slice(0, 300),
      dataSource: rec.dataSource,
      weatherAvailable: Boolean(rec.weatherAvailable),
      soilMoistureAtDecision: Math.max(0, Math.min(100, rec.soilMoistureAtDecision)),
      targetMoistureMin: Math.max(5, Math.min(95, rec.targetMoistureMin)),
      rainfallProbability: Math.max(0, Math.min(100, rec.rainfallProbability)),
      tankLevelAtDecision: Math.max(0, Math.min(100, rec.tankLevelAtDecision)),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'aiRecommendations');
  }
}

export async function listRecommendations(_uid: string): Promise<AiRecommendationRecord[]> {
  try {
    const ownerUid = requireSignedInUid();
    const q = query(collection(db, 'aiRecommendations'), where('ownerId', '==', ownerUid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          farmId: data.farmId,
          fieldId: data.fieldId,
          decision: data.decision,
          shouldIrrigate: data.decision === 'IRRIGATE_NOW',
          recommendedDurationMinutes: data.recommendedDurationMinutes,
          estimatedWaterLiters: data.estimatedWaterLiters,
          ruleSummary: data.ruleSummary,
          aiExplanation: data.aiExplanation,
          nextAction: data.nextAction,
          factors: [],
          dataSource: data.dataSource,
          weatherAvailable: data.weatherAvailable,
          soilMoistureAtDecision: data.soilMoistureAtDecision,
          targetMoistureMin: data.targetMoistureMin,
          rainfallProbability: data.rainfallProbability,
          tankLevelAtDecision: data.tankLevelAtDecision,
          createdAtMs: tsToMs(data.createdAt),
        } as AiRecommendationRecord;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'aiRecommendations');
  }
}

export async function saveNotificationDoc(notif: Omit<AppNotification, 'id' | 'createdAtMs'>): Promise<string> {
  try {
    const ownerUid = requireSignedInUid();
    const ref = await addDoc(collection(db, 'notifications'), {
      ownerId: ownerUid,
      farmId: (notif.farmId || '').slice(0, 128),
      fieldId: (notif.fieldId || '').slice(0, 128),
      type: notif.type,
      severity: notif.severity,
      title: notif.title.slice(0, 160),
      message: notif.message.slice(0, 500),
      read: Boolean(notif.read),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'notifications');
  }
}

export async function listNotifications(_uid: string): Promise<AppNotification[]> {
  try {
    const ownerUid = requireSignedInUid();
    const q = query(collection(db, 'notifications'), where('ownerId', '==', ownerUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          farmId: data.farmId,
          fieldId: data.fieldId,
          type: data.type,
          severity: data.severity,
          title: data.title,
          message: data.message,
          read: data.read,
          createdAtMs: tsToMs(data.createdAt),
        } as AppNotification;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationReadDoc(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function deleteNotificationDoc(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `notifications/${id}`);
  }
}

export async function saveDeviceDocs(
  _uid: string,
  device: RegisteredDevice
): Promise<void> {
  try {
    const ownerUid = requireSignedInUid();
    await setDoc(doc(db, 'devices', device.deviceId), {
      ownerId: ownerUid,
      farmId: device.farmId,
      fieldId: device.fieldId,
      deviceName: device.deviceName.slice(0, 120),
      hardwareModel: device.hardwareModel.slice(0, 80),
      firmwareVersion: device.firmwareVersion.slice(0, 40),
      status: device.status,
      soilSensorOk: device.soilSensorOk,
      dhtSensorOk: device.dhtSensorOk,
      tankSensorOk: device.tankSensorOk,
      flowSensorOk: device.flowSensorOk,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'deviceConfigurations', device.deviceId), {
      ownerId: ownerUid,
      deviceId: device.deviceId,
      pollingIntervalSec: device.config?.pollingIntervalSec || 30,
      heartbeatTimeoutSec: device.config?.heartbeatTimeoutSec || 90,
      moistureCalibrationDry: device.config?.moistureCalibrationDry || 3200,
      moistureCalibrationWet: device.config?.moistureCalibrationWet || 1450,
      autoControlEnabled: Boolean(device.config?.autoControlEnabled),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `devices/${device.deviceId}`);
  }
}

export async function listUserDevicesDoc(_uid: string): Promise<RegisteredDevice[]> {
  try {
    const ownerUid = requireSignedInUid();
    const q = query(collection(db, 'devices'), where('ownerId', '==', ownerUid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        deviceId: d.id,
        ownerId: data.ownerId,
        farmId: data.farmId,
        fieldId: data.fieldId,
        deviceName: data.deviceName,
        hardwareModel: data.hardwareModel,
        firmwareVersion: data.firmwareVersion,
        status: data.status,
        wifiRssi: data.wifiRssi ?? null,
        ipAddress: data.ipAddress ?? null,
        soilSensorOk: data.soilSensorOk ?? true,
        dhtSensorOk: data.dhtSensorOk ?? true,
        tankSensorOk: data.tankSensorOk ?? true,
        flowSensorOk: data.flowSensorOk ?? false,
        lastHeartbeatAt: data.lastHeartbeatAt ?? null,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'devices');
  }
}

export async function deleteDeviceDocs(deviceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'deviceConfigurations', deviceId)).catch(() => {});
    await deleteDoc(doc(db, 'devices', deviceId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `devices/${deviceId}`);
  }
}
