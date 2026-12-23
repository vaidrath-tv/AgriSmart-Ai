import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, sendEmailVerification, signOut, User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { auth } from './lib/firebase';
import { AuthView, PendingRegistrationMeta } from './components/AuthView';
import { DashboardLoadingSkeleton } from './components/FarmingAnimations';
import { DashboardShell } from './components/DashboardShell';
import { LandingPage } from './components/LandingPage';
import { AgriAssistantPage } from './components/pages/AgriAssistantPage';
import { AiAdvisorPage } from './components/pages/AiAdvisorPage';
import { AnalyticsPage } from './components/pages/AnalyticsPage';
import { DashboardOverview } from './components/pages/DashboardOverview';
import { DevicesPage } from './components/pages/DevicesPage';
import { IrrigationControlPage } from './components/pages/IrrigationControlPage';
import { MyFarmPage } from './components/pages/MyFarmPage';
import { NotificationsPage } from './components/pages/NotificationsPage';
import { ProfileSettingsPage } from './components/pages/ProfileSettingsPage';
import { SoilMonitoringPage } from './components/pages/SoilMonitoringPage';
import { WeatherPage } from './components/pages/WeatherPage';
import {
  clearDemoSession,
  deleteServerDevice,
  fetchServerDevices,
  fetchWeatherForLocation,
  getOrCreateDemoSession,
  getSampleFallbackWeather,
  registerEsp32Device,
  submitValidatedIrrigationCommand,
} from './services/api';
import {
  createFarmDoc,
  createFieldDoc,
  createOrUpdateUserProfile,
  deleteDeviceDocs,
  deleteFieldDoc,
  deleteNotificationDoc,
  getUserProfile,
  listIrrigationLogs,
  listNotifications,
  listRecommendations,
  listSensorReadings,
  listUserDevicesDoc,
  listUserFarms,
  listUserFields,
  markNotificationReadDoc,
  saveDeviceDocs,
  saveIrrigationLogDoc,
  saveNotificationDoc,
  saveRecommendationDoc,
  saveSensorReadingDoc,
  updateFarmBoundaryDoc,
  updateFarmDoc,
  updateFieldPumpDoc,
} from './services/firestoreService';
import { evaluateIrrigationDecision } from './services/irrigationEngine';
import {
  buildSimulatedReading,
  createInitialFieldSimulation,
  FieldSimulationState,
  generateInitialHistory,
  stepFieldSimulation,
} from './services/sensorSimulator';
import { useLanguage } from './context/LanguageContext';
import { cropLabel, pumpModeLabel, t } from './data/translations';
import {
  AiRecommendationRecord,
  AppNotification,
  DashboardPage,
  Farm,
  Field,
  IrrigationLog,
  LanguageCode,
  NotificationType,
  OperatingMode,
  RegisteredDevice,
  SensorReading,
  UserProfile,
  WeatherData,
} from './types';

function createDemoSeedData(lang: LanguageCode, ownerId: string): {
  profile: UserProfile;
  farm: Farm;
  fields: Field[];
  logs: IrrigationLog[];
  notifications: AppNotification[];
} {
  const isKn = lang === 'kn';
  const farmId = 'demo-farm-01';
  const now = Date.now();
  const profile: UserProfile = {
    uid: ownerId,
    fullName: isKn ? 'ರಮೇಶ್ ಗೌಡ (ಡೆಮೊ)' : 'Ramesh Gowda (Demo)',
    email: 'demo@agrismart.local',
    phone: '+91 98450 12345',
    farmLocation: 'Mysuru, Karnataka',
    preferredLanguage: lang,
    units: 'metric',
    operatingMode: 'SIMULATION',
    notificationsEnabled: true,
  };
  const farm: Farm = {
    id: farmId,
    ownerId,
    name: isKn ? 'ಕಾವೇರಿ ರೈತ ಹೊಲ (ಡೆಮೊ)' : 'Kaveri Smallholder Farm (Demo)',
    location: 'Mysuru, Karnataka',
    totalArea: 4.5,
    areaUnit: 'acres',
    tankCapacityLiters: 5000,
    baselineDailyLiters: 1500,
  };
  const fields: Field[] = [
    {
      id: 'demo-field-paddy',
      ownerId,
      farmId,
      name: isKn ? 'ನಂಜನಗೂಡು ಭತ್ತದ ಗದ್ದೆ' : 'Nanjangud Paddy Plot',
      area: 1.5,
      areaUnit: 'acres',
      cropType: 'Rice',
      soilType: 'Clay',
      sowingDate: new Date(now - 38 * 86400_000).toISOString().slice(0, 10),
      growthStage: 'Vegetative',
      targetMoistureMin: 60,
      targetMoistureMax: 85,
      flowRateLpm: 45,
      pumpMode: 'MANUAL',
      pumpRunning: false,
    },
    {
      id: 'demo-field-ragi',
      ownerId,
      farmId,
      name: isKn ? 'ದಕ್ಷಿಣ ಕೆಂಪು ಮಣ್ಣಿನ ರಾಗಿ ತಾಕು' : 'South Red-Soil Ragi Plot',
      area: 1.5,
      areaUnit: 'acres',
      cropType: 'Ragi',
      soilType: 'Red soil',
      sowingDate: new Date(now - 54 * 86400_000).toISOString().slice(0, 10),
      growthStage: 'Flowering',
      targetMoistureMin: 32,
      targetMoistureMax: 55,
      flowRateLpm: 38,
      pumpMode: 'AUTOMATIC',
      pumpRunning: false,
    },
    {
      id: 'demo-field-coconut',
      ownerId,
      farmId,
      name: isKn ? 'ತೆಂಗಿನ ತೋಟ (ಹನಿ ನೀರಾವರಿ)' : 'Coconut Grove (Drip Plot)',
      area: 1.5,
      areaUnit: 'acres',
      cropType: 'Coconut',
      soilType: 'Loamy',
      sowingDate: new Date(now - 180 * 86400_000).toISOString().slice(0, 10),
      growthStage: 'Maturity',
      targetMoistureMin: 40,
      targetMoistureMax: 65,
      flowRateLpm: 32,
      pumpMode: 'MANUAL',
      pumpRunning: false,
    },
  ];
  const logs: IrrigationLog[] = [
    {
      id: 'demo-log-1',
      ownerId,
      farmId,
      fieldId: 'demo-field-paddy',
      mode: 'AUTOMATIC',
      source: 'SIMULATED_PUMP',
      status: 'COMPLETED',
      durationMinutes: 16,
      waterConsumedLiters: 720,
      moistureBefore: 54.2,
      moistureAfter: 72.6,
      reason: isKn ? 'ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ಪೂರ್ಣಗೊಂಡಿದೆ.' : 'Scheduled simulated irrigation run.',
      createdAtMs: now - 1 * 86400_000,
    },
    {
      id: 'demo-log-2',
      ownerId,
      farmId,
      fieldId: 'demo-field-ragi',
      mode: 'MANUAL',
      source: 'SIMULATED_PUMP',
      status: 'COMPLETED',
      durationMinutes: 14,
      waterConsumedLiters: 532,
      moistureBefore: 29.5,
      moistureAfter: 44.8,
      reason: isKn ? 'ಬೆಳಗಿನ ಕೈಯಾರೆ ನೀರಾವರಿ.' : 'Manual morning irrigation cycle.',
      createdAtMs: now - 2 * 86400_000,
    },
    {
      id: 'demo-log-3',
      ownerId,
      farmId,
      fieldId: 'demo-field-coconut',
      mode: 'AUTOMATIC',
      source: 'SIMULATED_PUMP',
      status: 'COMPLETED',
      durationMinutes: 18,
      waterConsumedLiters: 576,
      moistureBefore: 36.8,
      moistureAfter: 54.2,
      reason: isKn
        ? 'ತೆಂಗಿನ ತೋಟದ ತೇವಾಂಶ 40% ಗಿಂತ ಕಡಿಮೆಯಾದಾಗ ಚಾಲನೆ.'
        : 'Triggered by moisture below 40% target.',
      createdAtMs: now - 4 * 86400_000,
    },
  ];
  const notifications: AppNotification[] = [
    {
      id: 'demo-notif-1',
      ownerId,
      farmId,
      fieldId: 'demo-field-paddy',
      type: 'LOW_MOISTURE',
      severity: 'warning',
      title: isKn
        ? 'ನಂಜನಗೂಡು ಭತ್ತದ ಗದ್ದೆಯಲ್ಲಿ ತೇವಾಂಶ ಕಡಿಮೆಯಾಗುತ್ತಿದೆ'
        : 'Nanjangud Paddy Plot Approaching Moisture Threshold',
      message: isKn
        ? 'ಭತ್ತದ ತಾಕಿನಲ್ಲಿ ಮಣ್ಣಿನ ತೇವಾಂಶ 60% ಕನಿಷ್ಠ ಗುರಿಗೆ ಹತ್ತಿರದಲ್ಲಿದೆ.'
        : 'Simulated soil moisture dipped near the 60% minimum target for Paddy.',
      read: false,
      createdAtMs: now - 35 * 60_000,
    },
  ];
  return { profile, farm, fields, logs, notifications };
}

export default function App() {
  const { language, setLanguage } = useLanguage();
  const languageRef = useRef<LanguageCode>(language);
  languageRef.current = language;

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isDemoSandbox, setIsDemoSandbox] = useState(false);
  const isDemoSandboxRef = useRef(false);
  isDemoSandboxRef.current = isDemoSandbox;
  const [demoSandboxId, setDemoSandboxId] = useState('');
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [activePage, setActivePage] = useState<DashboardPage>('dashboard');
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const [sendingVerification, setSendingVerification] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);

  const pendingRegRef = useRef<PendingRegistrationMeta | null>(null);

  // Domain State
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState<string | null>(null);
  const [fields, setFields] = useState<Field[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [devices, setDevices] = useState<RegisteredDevice[]>([]);
  const [sensorHistory, setSensorHistory] = useState<Record<string, SensorReading[]>>({});
  const [simByField, setSimByField] = useState<Record<string, FieldSimulationState>>({});
  const [simIntervalSec, setSimIntervalSec] = useState<number>(5);
  const [logs, setLogs] = useState<IrrigationLog[]>([]);
  const [recommendations, setRecommendations] = useState<AiRecommendationRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Pump active timer state
  const [pumpMeta, setPumpMeta] = useState<
    Record<string, { startedAtMs: number; targetMinutes: number; moistureBefore: number; mode: 'MANUAL' | 'AUTOMATIC' }>
  >({});
  const [pumpElapsedSec, setPumpElapsedSec] = useState(0);

  // Weather state
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');

  const selectedFarm = useMemo(
    () => farms.find((f) => f.id === selectedFarmId) || farms[0] || null,
    [farms, selectedFarmId]
  );

  const selectedField = useMemo(() => {
    const farmFields = selectedFarm ? fields.filter((f) => f.farmId === selectedFarm.id) : fields;
    return farmFields.find((f) => f.id === selectedFieldId) || farmFields[0] || null;
  }, [fields, selectedFarm, selectedFieldId]);

  const ownerId = isDemoSandbox ? demoSandboxId : firebaseUser?.uid || '';
  const operatingMode: OperatingMode = profile?.operatingMode || 'SIMULATION';

  const handleChangeLanguage = useCallback(
    async (nextLang: LanguageCode) => {
      setLanguage(nextLang);
      setProfile((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, preferredLanguage: nextLang };
        if (!isDemoSandbox && firebaseUser?.emailVerified) {
          void createOrUpdateUserProfile(updated, false).catch(() => {});
        }
        return updated;
      });
    },
    [firebaseUser, isDemoSandbox, setLanguage]
  );

  // Helper to add a notification (local + Firestore when authenticated & verified)
  const pushNotification = useCallback(
    async (
      type: NotificationType,
      severity: 'info' | 'warning' | 'critical',
      title: string,
      message: string,
      fieldId?: string
    ) => {
      if (!profile?.notificationsEnabled && severity === 'info') return;
      const item: AppNotification = {
        id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: ownerId || demoSandboxId || 'local-session',
        farmId: selectedFarm?.id || '',
        fieldId: fieldId || selectedField?.id || '',
        type,
        severity,
        title,
        message,
        read: false,
        createdAtMs: Date.now(),
      };
      setNotifications((prev) => [item, ...prev].slice(0, 60));

      if (!isDemoSandbox && firebaseUser?.emailVerified) {
        try {
          const docId = await saveNotificationDoc({
            ownerId: firebaseUser.uid,
            farmId: item.farmId,
            fieldId: item.fieldId,
            type,
            severity,
            title,
            message,
            read: false,
          });
          setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, id: docId } : n)));
        } catch {
          // Handled cleanly without interrupting field operations
        }
      }
    },
    [firebaseUser, isDemoSandbox, ownerId, profile?.notificationsEnabled, selectedFarm?.id, selectedField?.id]
  );

  // Weather fetcher
  const refreshWeather = useCallback(async (location: string) => {
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const data = await fetchWeatherForLocation(location);
      setWeather(data);
    } catch (err: any) {
      setWeatherError(err?.message || 'Unable to fetch Open-Meteo weather data.');
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  // Load ESP32 devices from backend gateway + merge with Firestore list
  const refreshDevices = useCallback(async () => {
    if (!ownerId) return;
    try {
      const serverList = await fetchServerDevices(isDemoSandbox);
      setDevices((prev) => {
        const map = new Map<string, RegisteredDevice>();
        for (const d of prev) map.set(d.deviceId, d);
        for (const s of serverList) map.set(s.deviceId, s);
        return Array.from(map.values());
      });
    } catch {
      // Keep existing device state on transient network errors
    }
  }, [isDemoSandbox, ownerId]);

  // Initialize simulation states for any new fields
  useEffect(() => {
    if (!ownerId || fields.length === 0) return;
    setSimByField((prev) => {
      const next = { ...prev };
      let changed = false;
      fields.forEach((f, idx) => {
        if (!next[f.id]) {
          next[f.id] = createInitialFieldSimulation(f, idx);
          changed = true;
        }
      });
      return changed ? next : prev;
    });

    setSensorHistory((prev) => {
      const next = { ...prev };
      let changed = false;
      fields.forEach((f, idx) => {
        if (!next[f.id] || next[f.id].length === 0) {
          const initSim = createInitialFieldSimulation(f, idx);
          next[f.id] = generateInitialHistory(ownerId, f, initSim, 12);
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [fields, ownerId]);

  // Helper to format Firestore errors into clear farmer-friendly messages
  const formatWorkspaceError = useCallback((rawErr: unknown, lang: LanguageCode): string => {
    const isKn = lang === 'kn';
    const rawMsg = rawErr instanceof Error ? rawErr.message : String(rawErr || '');
    const lower = rawMsg.toLowerCase();
    if (lower.includes('permission-denied') || lower.includes('permission_denied') || lower.includes('missing or insufficient permissions')) {
      return isKn
        ? 'ನಿಮ್ಮ ಹೊಲ ಮತ್ತು ತಾಕುಗಳ ಡೇಟಾ ಓದಲು ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಸೈನ್ ಇನ್ ಮಾಡಿ ಅಥವಾ ನಿಮ್ಮ ಇಮೇಲ್ ಪರಿಶೀಲಿಸಿ.'
        : 'Permission denied while loading your farm and field data. Please sign in again or check your Firestore rules and database configuration.';
    }
    if (lower.includes('offline') || lower.includes('network') || lower.includes('unavailable')) {
      return isKn
        ? 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ದುರ್ಬಲವಾಗಿದೆ. ನಿಮ್ಮ ಹೊಲದ ಡೇಟಾ ಲೋಡ್ ಮಾಡಲು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
        : 'Unable to reach Firebase right now. Please check your internet connection and retry.';
    }
    if (lower.includes('quota')) {
      return isKn
        ? 'ಡೇಟಾಬೇಸ್ ಉಚಿತ ದೈನಂದಿನ ಮಿತಿ ತಲುಪಿದೆ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
        : 'Firestore free daily quota exceeded. Please try again after the daily reset.';
    }
    return isKn
      ? 'ನಿಮ್ಮ ಹೊಲ ಮತ್ತು ತಾಕುಗಳ ಡೇಟಾ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
      : 'Could not load your saved farm and field data. Please try again.';
  }, []);

  // Reusable workspace hydration (used on auth sign-in, page refresh, and manual retry)
  const loadWorkspace = useCallback(
    async (user: User) => {
      setLoadingWorkspace(true);
      setWorkspaceError('');

      const meta = pendingRegRef.current;
      const fallbackProfile: UserProfile = {
        uid: user.uid,
        fullName:
          meta?.fullName ||
          user.displayName ||
          user.email?.split('@')[0] ||
          (languageRef.current === 'kn' ? 'ರೈತರು' : 'Farmer'),
        email: user.email || '',
        phone: meta?.phone || '',
        farmLocation: meta?.farmLocation || 'Mysuru, Karnataka',
        preferredLanguage: meta?.preferredLanguage || languageRef.current || 'kn',
        units: 'metric',
        operatingMode: 'SIMULATION',
        notificationsEnabled: true,
      };

      try {
        let userProf: UserProfile | null = null;
        try {
          userProf = await getUserProfile(user.uid);
        } catch (profileReadErr) {
          console.warn('Unable to read Firestore user profile, using auth fallback:', profileReadErr);
        }

        if (!userProf) {
          userProf = fallbackProfile;
          pendingRegRef.current = null;
          if (user.emailVerified) {
            await createOrUpdateUserProfile(userProf, true).catch((profileWriteErr) => {
              console.warn('Unable to save initial Firestore user profile:', profileWriteErr);
            });
          }
        }
        setProfile(userProf);
        if (userProf.preferredLanguage === 'kn' || userProf.preferredLanguage === 'en') {
          setLanguage(userProf.preferredLanguage);
        }

        const settled = await Promise.allSettled([
          listUserFarms(user.uid),
          listUserFields(user.uid),
          listIrrigationLogs(user.uid),
          listRecommendations(user.uid),
          listNotifications(user.uid),
          listSensorReadings(user.uid),
          listUserDevicesDoc(user.uid),
        ]);

        const farmsResult = settled[0];
        const fieldsResult = settled[1];

        if (farmsResult.status === 'rejected') {
          console.error('Failed to load farms from Firestore:', farmsResult.reason);
        }
        if (fieldsResult.status === 'rejected') {
          console.error('Failed to load fields from Firestore:', fieldsResult.reason);
        }

        if (farmsResult.status === 'rejected' || fieldsResult.status === 'rejected') {
          const primaryErr =
            farmsResult.status === 'rejected'
              ? farmsResult.reason
              : fieldsResult.status === 'rejected'
                ? fieldsResult.reason
                : null;
          setWorkspaceError(formatWorkspaceError(primaryErr, languageRef.current));
        }

        const loadedFarms = farmsResult.status === 'fulfilled' ? farmsResult.value : [];
        const loadedFields = fieldsResult.status === 'fulfilled' ? fieldsResult.value : [];
        const loadedLogs = settled[2].status === 'fulfilled' ? settled[2].value : [];
        const loadedRecs = settled[3].status === 'fulfilled' ? settled[3].value : [];
        const loadedNotifs = settled[4].status === 'fulfilled' ? settled[4].value : [];
        const loadedReadings = settled[5].status === 'fulfilled' ? settled[5].value : [];
        const fsDevices = settled[6].status === 'fulfilled' ? settled[6].value : [];

        if (farmsResult.status === 'fulfilled') {
          setFarms(loadedFarms);
          setSelectedFarmId((prev) =>
            prev && loadedFarms.some((f) => f.id === prev) ? prev : loadedFarms[0]?.id || null
          );
        }

        if (fieldsResult.status === 'fulfilled') {
          setFields(loadedFields);
          const effectiveFarmId =
            farmsResult.status === 'fulfilled' ? loadedFarms[0]?.id || null : null;
          setSelectedFieldId((prev) => {
            if (prev && loadedFields.some((f) => f.id === prev)) return prev;
            const farmMatch = effectiveFarmId
              ? loadedFields.find((f) => f.farmId === effectiveFarmId)
              : null;
            return farmMatch?.id || loadedFields[0]?.id || null;
          });
        }

        setLogs(loadedLogs);
        setRecommendations(loadedRecs);
        setNotifications(loadedNotifs);
        setDevices(fsDevices);

        if (loadedReadings.length > 0) {
          const grouped: Record<string, SensorReading[]> = {};
          for (const r of loadedReadings) {
            if (!grouped[r.fieldId]) grouped[r.fieldId] = [];
            grouped[r.fieldId].push(r);
          }
          setSensorHistory(grouped);
        }

        const loc = loadedFarms[0]?.location || userProf.farmLocation || 'Mysuru, Karnataka';
        void refreshWeather(loc);
        void fetchServerDevices(false)
          .then((srv) => {
            if (srv.length > 0) {
              setDevices((prev) => {
                const map = new Map<string, RegisteredDevice>();
                prev.forEach((d) => map.set(d.deviceId, d));
                srv.forEach((d) => map.set(d.deviceId, d));
                return Array.from(map.values());
              });
            }
          })
          .catch(() => {});
      } catch (err) {
        console.error('Error hydrating farmer workspace:', err);
        setProfile((prev) => prev || fallbackProfile);
        setWorkspaceError(formatWorkspaceError(err, languageRef.current));
      } finally {
        setLoadingWorkspace(false);
      }
    },
    [formatWorkspaceError, refreshWeather, setLanguage]
  );

  // Complete any pending mobile Google redirect login + subscribe to Firebase Auth
  useEffect(() => {
    void getRedirectResult(auth).catch(() => {});
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUser(null);
        setAuthReady(true);
        if (!isDemoSandboxRef.current) {
          setProfile(null);
          setFarms([]);
          setSelectedFarmId(null);
          setFields([]);
          setSelectedFieldId(null);
          setDevices([]);
          setSensorHistory({});
          setSimByField({});
          setPumpMeta({});
          setLogs([]);
          setRecommendations([]);
          setNotifications([]);
          setWorkspaceError('');
          setVerificationSent(false);
        }
        return;
      }

      setIsDemoSandbox(false);
      setShowAuthScreen(false);
      setLoadingWorkspace(true);
      setWorkspaceError('');
      setFirebaseUser(user);
      setAuthReady(true);

      await loadWorkspace(user);
    });

    return () => unsub();
  }, [loadWorkspace]);

  // Enter Clearly Labelled Demo Sandbox with isolated signed server session
  const enterDemoSandbox = () => {
    const initialId = `demo_pending_${Math.random().toString(36).slice(2, 10)}`;
    const seed = createDemoSeedData(language, initialId);
    setDemoSandboxId(initialId);
    setIsDemoSandbox(true);
    setShowAuthScreen(false);
    setProfile(seed.profile);
    setFarms([seed.farm]);
    setSelectedFarmId(seed.farm.id);
    setFields(seed.fields);
    setSelectedFieldId(seed.fields[0].id);
    setLogs(seed.logs);
    setNotifications(seed.notifications);
    setRecommendations([]);
    setDevices([]);
    setActivePage('dashboard');
    void refreshWeather(seed.farm.location);

    void getOrCreateDemoSession()
      .then((session) => {
        setDemoSandboxId(session.sandboxId);
        setProfile((prev) => (prev ? { ...prev, uid: session.sandboxId } : prev));
        setFarms((prev) => prev.map((f) => ({ ...f, ownerId: session.sandboxId })));
        setFields((prev) => prev.map((f) => ({ ...f, ownerId: session.sandboxId })));
        setLogs((prev) => prev.map((l) => ({ ...l, ownerId: session.sandboxId })));
        setNotifications((prev) => prev.map((n) => ({ ...n, ownerId: session.sandboxId })));
      })
      .catch(() => {
        // Demo UI still functions locally; API calls will retry session issuance on demand
      });
  };

  // Helper: Resolve active reading + source for selected field under SIMULATION / HARDWARE / HYBRID
  const linkedDevice = useMemo(() => {
    if (!selectedField) return null;
    return devices.find((d) => d.fieldId === selectedField.id) || null;
  }, [devices, selectedField]);

  const { activeReading, sensorOnline, isHardwareActive, hardwareStale } = useMemo(() => {
    if (!selectedField) {
      return { activeReading: null, sensorOnline: false, isHardwareActive: false, hardwareStale: false };
    }
    const simState = simByField[selectedField.id];
    const simReading = simState ? buildSimulatedReading(ownerId, selectedField, simState) : null;
    const hwOnline = Boolean(linkedDevice && (linkedDevice.online || linkedDevice.status === 'ONLINE'));
    const hwFresh = Boolean(linkedDevice?.latestReading && !linkedDevice.isStale);

    if (operatingMode === 'HARDWARE') {
      if (linkedDevice && hwOnline && linkedDevice.latestReading) {
        return {
          activeReading: linkedDevice.latestReading,
          sensorOnline: true,
          isHardwareActive: true,
          hardwareStale: Boolean(linkedDevice.isStale),
        };
      }
      return {
        activeReading: linkedDevice?.latestReading || null,
        sensorOnline: false,
        isHardwareActive: true,
        hardwareStale: true,
      };
    }

    if (operatingMode === 'HYBRID' && linkedDevice && hwOnline && hwFresh && linkedDevice.latestReading) {
      return {
        activeReading: linkedDevice.latestReading,
        sensorOnline: true,
        isHardwareActive: true,
        hardwareStale: false,
      };
    }

    return {
      activeReading: simReading,
      sensorOnline: Boolean(simState?.online),
      isHardwareActive: false,
      hardwareStale: false,
    };
  }, [linkedDevice, operatingMode, ownerId, selectedField, simByField]);

  // Deterministic Irrigation Decision
  const currentDecision = useMemo(() => {
    if (!selectedField) return null;
    return evaluateIrrigationDecision({
      field: selectedField,
      reading: activeReading,
      sensorOnline,
      isStale: hardwareStale,
      weather,
      language,
    });
  }, [activeReading, hardwareStale, language, selectedField, sensorOnline, weather]);

  // Stop pump & persist irrigation log
  const handleStopPump = useCallback(
    async (fieldToStop: Field, reason?: string) => {
      const isKn = languageRef.current === 'kn';
      const resolvedReason =
        reason || (isKn ? 'ನೀರಾವರಿ ಚಕ್ರ ಪೂರ್ಣಗೊಂಡಿದೆ.' : 'Irrigation cycle finished.');
      const meta = pumpMeta[fieldToStop.id];
      const elapsedMin = meta
        ? Math.max(1, Math.round((Date.now() - meta.startedAtMs) / 60000))
        : 1;
      const waterUsed = Math.round(elapsedMin * fieldToStop.flowRateLpm);
      const moistureAfter = simByField[fieldToStop.id]?.soilMoisture ?? fieldToStop.targetMoistureMin;

      try {
        await submitValidatedIrrigationCommand(isDemoSandbox, {
          farmId: fieldToStop.farmId,
          fieldId: fieldToStop.id,
          action: 'STOP_PUMP',
          mode: fieldToStop.pumpMode,
          targetType: 'SIMULATED_PUMP',
          durationMinutes: 0,
          targetMoistureMax: fieldToStop.targetMoistureMax,
          language: languageRef.current,
          sensorSnapshot: {
            soilMoisture: moistureAfter,
            waterTankLevel: simByField[fieldToStop.id]?.waterTankLevel ?? 70,
            rainfallProbability: weather?.current.precipitationProbabilityPct ?? 10,
            sensorFault: false,
            isStale: false,
            offline: false,
          },
        });
      } catch {
        // Always allow safe pump stop
      }

      setFields((prev) =>
        prev.map((f) => (f.id === fieldToStop.id ? { ...f, pumpRunning: false } : f))
      );
      setPumpMeta((prev) => {
        const copy = { ...prev };
        delete copy[fieldToStop.id];
        return copy;
      });
      setPumpElapsedSec(0);

      if (!isDemoSandbox && firebaseUser?.emailVerified) {
        await updateFieldPumpDoc(fieldToStop.id, fieldToStop.pumpMode, false).catch(() => {});
      }

      const isCompleted =
        resolvedReason.toLowerCase().includes('completed') || resolvedReason.includes('ಪೂರ್ಣ');
      const newLog: IrrigationLog = {
        id: `log_${Date.now()}`,
        ownerId,
        farmId: fieldToStop.farmId,
        fieldId: fieldToStop.id,
        mode: meta?.mode || fieldToStop.pumpMode,
        source: 'SIMULATED_PUMP',
        status: isCompleted ? 'COMPLETED' : 'STOPPED',
        durationMinutes: elapsedMin,
        waterConsumedLiters: waterUsed,
        moistureBefore: meta?.moistureBefore ?? Math.max(10, moistureAfter - 5),
        moistureAfter,
        reason: resolvedReason,
        createdAtMs: Date.now(),
      };
      setLogs((prev) => [newLog, ...prev]);

      if (!isDemoSandbox && firebaseUser?.emailVerified) {
        try {
          const id = await saveIrrigationLogDoc(newLog);
          setLogs((prev) => prev.map((l) => (l.id === newLog.id ? { ...l, id } : l)));
        } catch {
          // Local log retained
        }
      }

      void pushNotification(
        newLog.status === 'COMPLETED' ? 'IRRIGATION_COMPLETED' : 'PUMP_STOPPED',
        'info',
        isKn
          ? `${fieldToStop.name}: ಪಂಪ್ ${newLog.status === 'COMPLETED' ? 'ಪೂರ್ಣಗೊಂಡಿದೆ' : 'ನಿಲ್ಲಿಸಲಾಗಿದೆ'}`
          : `${fieldToStop.name}: Pump ${newLog.status === 'COMPLETED' ? 'Completed' : 'Stopped'}`,
        isKn
          ? `ನೀರಾವರಿ ${elapsedMin} ನಿಮಿಷ ಚಾಲನೆಯಾಯಿತು (~${waterUsed.toLocaleString('kn-IN')} ಲೀ). ${resolvedReason}`
          : `Simulated cycle ran for ${elapsedMin} min (~${waterUsed.toLocaleString()} L). ${resolvedReason}`,
        fieldToStop.id
      );
    },
    [firebaseUser, isDemoSandbox, ownerId, pumpMeta, pushNotification, simByField, weather]
  );

  // Start pump with server-side safety check
  const handleStartPump = useCallback(
    async (
      fieldToStart: Field,
      durationMinutes: number,
      targetType: 'SIMULATED_PUMP' | 'FUTURE_ESP32_RELAY' = 'SIMULATED_PUMP',
      overrideMode?: 'MANUAL' | 'AUTOMATIC'
    ) => {
      const modeToUse = overrideMode || fieldToStart.pumpMode;
      const reading =
        fieldToStart.id === selectedField?.id
          ? activeReading
          : simByField[fieldToStart.id]
            ? buildSimulatedReading(ownerId, fieldToStart, simByField[fieldToStart.id])
            : null;

      await submitValidatedIrrigationCommand(isDemoSandbox, {
        farmId: fieldToStart.farmId,
        fieldId: fieldToStart.id,
        deviceId: devices.find((d) => d.fieldId === fieldToStart.id)?.deviceId,
        action: 'START_PUMP',
        mode: modeToUse,
        targetType,
        durationMinutes,
        targetMoistureMax: fieldToStart.targetMoistureMax,
        language: languageRef.current,
        sensorSnapshot: {
          soilMoisture: reading?.soilMoisture ?? 0,
          waterTankLevel: reading?.waterTankLevel ?? 0,
          rainfallProbability: weather?.current.precipitationProbabilityPct ?? reading?.rainfallProbability ?? 0,
          sensorFault: Boolean(reading?.sensorFault),
          isStale: fieldToStart.id === selectedField?.id ? hardwareStale : false,
          offline: fieldToStart.id === selectedField?.id ? !sensorOnline : !simByField[fieldToStart.id]?.online,
        },
      });

      setFields((prev) =>
        prev.map((f) => (f.id === fieldToStart.id ? { ...f, pumpRunning: true } : f))
      );
      setPumpMeta((prev) => ({
        ...prev,
        [fieldToStart.id]: {
          startedAtMs: Date.now(),
          targetMinutes: durationMinutes,
          moistureBefore: reading?.soilMoisture ?? 40,
          mode: modeToUse,
        },
      }));
      setPumpElapsedSec(0);

      if (!isDemoSandbox && firebaseUser?.emailVerified) {
        await updateFieldPumpDoc(fieldToStart.id, modeToUse, true).catch(() => {});
      }

      const isKn = languageRef.current === 'kn';
      void pushNotification(
        'PUMP_STARTED',
        'info',
        isKn
          ? `${fieldToStart.name}: ಪಂಪ್ ಪ್ರಾರಂಭಿಸಲಾಗಿದೆ (${pumpModeLabel('kn', modeToUse)})`
          : `${fieldToStart.name}: Simulated Pump Started (${modeToUse})`,
        isKn
          ? `${durationMinutes} ನಿಮಿಷಗಳ ನೀರಾವರಿ (${fieldToStart.flowRateLpm} ಲೀ/ನಿ ವೇಗ) ಪ್ರಾರಂಭವಾಗಿದೆ.`
          : `Running simulated irrigation for ${durationMinutes} minutes at ${fieldToStart.flowRateLpm} L/min.`,
        fieldToStart.id
      );
    },
    [
      activeReading,
      devices,
      firebaseUser,
      hardwareStale,
      isDemoSandbox,
      ownerId,
      pushNotification,
      selectedField?.id,
      sensorOnline,
      simByField,
      weather,
    ]
  );

  // Simulation Ticker
  const lastAlertRef = useRef<Record<string, number>>({});
  useEffect(() => {
    if (!ownerId || simIntervalSec === 0 || fields.length === 0) return;

    const timer = window.setInterval(() => {
      setSimByField((prev) => {
        const next = { ...prev };
        fields.forEach((f) => {
          const curr = prev[f.id];
          if (!curr) return;
          const updated = stepFieldSimulation(
            curr,
            f,
            selectedFarm?.tankCapacityLiters || 5000,
            weather?.current.precipitationProbabilityPct
          );
          next[f.id] = updated;

          const reading = buildSimulatedReading(ownerId, f, updated);
          setSensorHistory((h) => ({
            ...h,
            [f.id]: [...(h[f.id] || []), reading].slice(-36),
          }));

          // Throttled alert triggers (max once per 60s per alert key)
          const now = Date.now();
          const canAlert = (key: string) => {
            if (now - (lastAlertRef.current[key] || 0) < 60_000) return false;
            lastAlertRef.current[key] = now;
            return true;
          };

          const isKn = languageRef.current === 'kn';
          if (updated.online && updated.soilMoisture < f.targetMoistureMin && canAlert(`low_${f.id}`)) {
            void pushNotification(
              'LOW_MOISTURE',
              'warning',
              isKn
                ? `${f.name}: ಮಣ್ಣಿನ ತೇವಾಂಶ ಗುರಿಗಿಂತ ಕಡಿಮೆ`
                : `${f.name}: Soil Moisture Below Target`,
              isKn
                ? `${cropLabel('kn', f.cropType)} ತಾಕಿನಲ್ಲಿ ತೇವಾಂಶ ${updated.soilMoisture}% ಗೆ ಇಳಿದಿದೆ (ಕನಿಷ್ಠ ಗುರಿ ${f.targetMoistureMin}%).`
                : `Simulated moisture dropped to ${updated.soilMoisture}% (below ${f.targetMoistureMin}% target for ${f.cropType}).`,
              f.id
            );
          }

          if (updated.online && updated.waterTankLevel < 20 && canAlert(`tank_${f.id}`)) {
            void pushNotification(
              'LOW_TANK',
              'critical',
              isKn ? 'ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟ ಕಡಿಮೆಯಾಗಿದೆ' : 'Low Water Tank Level',
              isKn
                ? `ನೀರಿನ ಟ್ಯಾಂಕ್ ${updated.waterTankLevel.toFixed(0)}% ತಲುಪಿದೆ. 15% ಗಿಂತ ಕಡಿಮೆಯಾದರೆ ಪಂಪ್ ಸ್ವಯಂ ನಿಲ್ಲುತ್ತದೆ.`
                : `Farm storage tank reached ${updated.waterTankLevel.toFixed(0)}%. Automatic dry-run protection activates below 15%.`,
              f.id
            );
          }

          // Auto stop if tank critically low or moisture reached target max
          if (f.pumpRunning && (updated.waterTankLevel < 15 || updated.soilMoisture >= f.targetMoistureMax)) {
            void handleStopPump(
              f,
              updated.waterTankLevel < 15
                ? isKn
                  ? 'ಸ್ವಯಂ ನಿಲ್ಲಿಸಲಾಗಿದೆ: ನೀರಿನ ಟ್ಯಾಂಕ್ 15% ಸುರಕ್ಷತಾ ಮಿತಿಗಿಂತ ಕಡಿಮೆಯಾಗಿದೆ.'
                  : 'Auto-stopped: water tank dropped below 15% safety threshold.'
                : isKn
                  ? `ಪೂರ್ಣಗೊಂಡಿದೆ: ಮಣ್ಣಿನ ತೇವಾಂಶ ಗರಿಷ್ಠ ಗುರಿ (${f.targetMoistureMax}%) ತಲುಪಿದೆ.`
                  : `Completed: soil moisture reached target ceiling (${f.targetMoistureMax}%).`
            );
          }
        });
        return next;
      });
    }, simIntervalSec * 1000);

    return () => window.clearInterval(timer);
  }, [fields, handleStopPump, ownerId, pushNotification, selectedFarm?.tankCapacityLiters, simIntervalSec, weather]);

  // Active pump 1-second timer tick + automatic mode check
  useEffect(() => {
    if (!selectedField?.pumpRunning) return;
    const meta = pumpMeta[selectedField.id];
    if (!meta) return;

    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - meta.startedAtMs) / 1000);
      setPumpElapsedSec(elapsed);
      if (elapsed >= meta.targetMinutes * 60) {
        const isKn = languageRef.current === 'kn';
        void handleStopPump(
          selectedField,
          isKn
            ? 'ಪೂರ್ಣಗೊಂಡಿದೆ: ನಿಗದಿತ ನೀರಾವರಿ ಸಮಯ ಮುಗಿದಿದೆ.'
            : 'Completed scheduled irrigation timer.'
        );
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [handleStopPump, pumpMeta, selectedField]);

  // Automatic Mode Trigger when decision recommends irrigating
  useEffect(() => {
    if (!selectedField || selectedField.pumpMode !== 'AUTOMATIC' || selectedField.pumpRunning) return;
    if (currentDecision?.decision === 'IRRIGATE_NOW' && sensorOnline && !hardwareStale) {
      const mins = Math.max(5, currentDecision.recommendedDurationMinutes || 12);
      void handleStartPump(selectedField, mins, 'SIMULATED_PUMP', 'AUTOMATIC').catch(() => {});
    }
  }, [currentDecision, handleStartPump, hardwareStale, selectedField, sensorOnline]);

  // Auto-stop running pump if sensor goes offline or becomes stale
  useEffect(() => {
    if (!selectedField?.pumpRunning) return;
    if (!sensorOnline || hardwareStale) {
      const isKn = languageRef.current === 'kn';
      void handleStopPump(
        selectedField,
        isKn
          ? 'ಸ್ವಯಂ ನಿಲ್ಲಿಸಲಾಗಿದೆ: ಸೆನ್ಸರ್ ಆಫ್‌ಲೈನ್ ಆಗಿದೆ ಅಥವಾ ಮಾಹಿತಿ ಹಳೆಯದಾಗಿದೆ.'
          : 'Auto-stopped: sensor went offline or stopped sending fresh readings.'
      );
    }
  }, [selectedField, sensorOnline, hardwareStale, handleStopPump]);

  // Periodic ESP32 hardware polling when user has registered devices
  useEffect(() => {
    if (devices.length === 0 || !ownerId) return;
    const id = window.setInterval(() => {
      void refreshDevices();
    }, 15_000);
    return () => window.clearInterval(id);
  }, [devices.length, ownerId, refreshDevices]);

  // Sign out handler
  const handleSignOut = async () => {
    if (isDemoSandbox) {
      clearDemoSession();
      setIsDemoSandbox(false);
      setDemoSandboxId('');
      setProfile(null);
      setFarms([]);
      setSelectedFarmId(null);
      setFields([]);
      setSelectedFieldId(null);
      setSensorHistory({});
      setSimByField({});
      setPumpMeta({});
      setWorkspaceError('');
      setShowAuthScreen(false);
      return;
    }
    setSelectedFarmId(null);
    setSelectedFieldId(null);
    setWorkspaceError('');
    setVerificationSent(false);
    await signOut(auth);
    setShowAuthScreen(false);
  };

  // Today's simulated water total
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayWaterLiters = logs
    .filter((l) => new Date(l.createdAtMs).toISOString().slice(0, 10) === todayKey)
    .reduce((sum, l) => sum + l.waterConsumedLiters, 0);

  // Loading auth gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F8F5] flex items-center justify-center">
        <div className="text-center space-y-3">
          <img
            src="/assets/agrismart-logo.png"
            alt="AgriSmart AI"
            className="w-14 h-14 mx-auto object-contain rounded-[22%] ring-1 ring-[#D4E1D2]/80 shadow-xs"
          />
          <Loader2 className="w-5 h-5 animate-spin text-[#1E5631] mx-auto" />
          <p className="text-xs text-[#5E7064]">{t(language, 'loading_init')}</p>
        </div>
      </div>
    );
  }

  // Public Landing Page or Auth Screen when not authenticated
  const isAuthenticated = Boolean(firebaseUser) || isDemoSandbox;
  if (!isAuthenticated) {
    if (showAuthScreen) {
      return (
        <AuthView
          initialMode={authInitialMode}
          onBack={() => setShowAuthScreen(false)}
          onEnterDemo={enterDemoSandbox}
          onRegistrationMeta={(meta) => {
            pendingRegRef.current = meta;
          }}
        />
      );
    }
    return (
      <LandingPage
        onLogin={() => {
          setAuthInitialMode('login');
          setShowAuthScreen(true);
        }}
        onGetStarted={() => {
          setAuthInitialMode('register');
          setShowAuthScreen(true);
        }}
        onEnterDemo={enterDemoSandbox}
      />
    );
  }

  if (loadingWorkspace || !profile) {
    return (
      <div className="min-h-screen bg-[#F6F8F5] flex flex-col items-center justify-center py-8">
        <div className="text-center space-y-2 mb-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#1E5631] mx-auto" />
          <p className="text-sm text-[#4A5B50]">{t(language, 'loading_workspace')}</p>
        </div>
        <DashboardLoadingSkeleton />
      </div>
    );
  }

  // One-click Mysuru starter farm setup for freshly registered Firebase farmers
  const handleCreateStarterFarm = async () => {
    if (!firebaseUser?.emailVerified) return;
    const isKn = language === 'kn';
    const farm = await createFarmDoc(firebaseUser.uid, {
      name: isKn
        ? `${profile.fullName.split(' ')[0]} ಅವರ ಹೊಲ`
        : `${profile.fullName.split(' ')[0]}'s Farm`,
      location: profile.farmLocation || 'Mysuru, Karnataka',
      totalArea: 3.0,
      areaUnit: 'acres',
      tankCapacityLiters: 5000,
      baselineDailyLiters: 1400,
    });
    const f1 = await createFieldDoc(firebaseUser.uid, {
      farmId: farm.id,
      name: isKn ? 'ಮುಖ್ಯ ಭತ್ತದ ಗದ್ದೆ' : 'Main Paddy Plot',
      area: 1.5,
      areaUnit: 'acres',
      cropType: 'Rice',
      soilType: 'Clay',
      sowingDate: new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10),
      growthStage: 'Vegetative',
      targetMoistureMin: 60,
      targetMoistureMax: 85,
      flowRateLpm: 42,
      pumpMode: 'MANUAL',
      pumpRunning: false,
    });
    const f2 = await createFieldDoc(firebaseUser.uid, {
      farmId: farm.id,
      name: isKn ? 'ಪೂರ್ವ ರಾಗಿ ತಾಕು' : 'East Ragi Plot',
      area: 1.5,
      areaUnit: 'acres',
      cropType: 'Ragi',
      soilType: 'Red soil',
      sowingDate: new Date(Date.now() - 48 * 86400_000).toISOString().slice(0, 10),
      growthStage: 'Flowering',
      targetMoistureMin: 32,
      targetMoistureMax: 55,
      flowRateLpm: 38,
      pumpMode: 'MANUAL',
      pumpRunning: false,
    });
    setFarms([farm]);
    setSelectedFarmId(farm.id);
    setFields([f1, f2]);
    setSelectedFieldId(f1.id);
    void refreshWeather(farm.location);
  };

  const selectedFieldHistory = selectedField ? sensorHistory[selectedField.id] || [] : [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <DashboardShell
      activePage={activePage}
      onNavigate={setActivePage}
      language={language}
      onChangeLanguage={handleChangeLanguage}
      farmerName={profile.fullName}
      isDemoSandbox={isDemoSandbox}
      operatingMode={operatingMode}
      unreadNotifications={unreadCount}
      onSignOut={handleSignOut}
    >
      {/* First-run starter banner if verified Firebase user genuinely has no farms yet */}
      {!isDemoSandbox && !workspaceError && farms.length === 0 && activePage === 'dashboard' && (
        <div className="mb-6 p-5 rounded-xl bg-[#EEF6F0] border border-[#CFE3D2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-display text-base font-semibold text-[#143D22]">
              {t(language, 'starter_title', { name: profile.fullName })}
            </p>
            <p className="text-xs text-[#3B4C41] mt-0.5">
              {firebaseUser?.emailVerified
                ? t(language, 'starter_verified_sub')
                : t(language, 'starter_unverified_sub')}
            </p>
          </div>
          {firebaseUser?.emailVerified ? (
            <button
              onClick={() => void handleCreateStarterFarm()}
              className="px-4 py-2 rounded-lg bg-[#1E5631] text-white text-xs font-medium hover:bg-[#143D22] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'starter_btn')}
            </button>
          ) : (
            firebaseUser && (
              <button
                disabled={sendingVerification || verificationSent}
                onClick={() => {
                  setSendingVerification(true);
                  void sendEmailVerification(firebaseUser)
                    .then(() => setVerificationSent(true))
                    .catch(() => {})
                    .finally(() => setSendingVerification(false));
                }}
                className="px-4 py-2 rounded-lg bg-[#1E5631] text-white text-xs font-medium hover:bg-[#143D22] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {verificationSent
                  ? language === 'kn'
                    ? 'ಪರಿಶೀಲನಾ ಇಮೇಲ್ ಕಳುಹಿಸಲಾಗಿದೆ'
                    : 'Verification email sent'
                  : sendingVerification
                    ? language === 'kn'
                      ? 'ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ...'
                      : 'Sending...'
                    : language === 'kn'
                      ? 'ಪರಿಶೀಲನಾ ಇಮೇಲ್ ಮರುಕಳುಹಿಸಿ'
                      : 'Resend verification email'}
              </button>
            )
          )}
        </div>
      )}

      {activePage === 'dashboard' && (
        <DashboardOverview
          farmerName={profile.fullName}
          language={language}
          units={profile.units}
          operatingMode={operatingMode}
          farm={selectedFarm}
          field={selectedField}
          fields={fields.filter((f) => !selectedFarm || f.farmId === selectedFarm.id)}
          workspaceLoading={loadingWorkspace}
          workspaceError={workspaceError}
          onRetryWorkspace={firebaseUser ? () => void loadWorkspace(firebaseUser) : undefined}
          onSelectField={setSelectedFieldId}
          currentReading={activeReading}
          sensorOnline={sensorOnline}
          isHardwareActive={isHardwareActive}
          linkedDevice={linkedDevice}
          history={selectedFieldHistory}
          decision={currentDecision}
          logs={logs}
          notifications={notifications}
          todayWaterLiters={todayWaterLiters}
          weather={weather}
          weatherLoading={weatherLoading}
          weatherError={weatherError}
          onRefreshWeather={(loc) => void refreshWeather(loc)}
          pumpElapsedSec={pumpElapsedSec}
          pumpTargetMin={selectedField ? pumpMeta[selectedField.id]?.targetMinutes || 15 : 15}
          onChangePumpMode={(mode) => {
            if (!selectedField) return;
            setFields((prev) =>
              prev.map((f) => (f.id === selectedField.id ? { ...f, pumpMode: mode } : f))
            );
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              void updateFieldPumpDoc(selectedField.id, mode, selectedField.pumpRunning).catch(
                () => {}
              );
            }
          }}
          onStartPumpWithDuration={(durationMinutes) => {
            if (!selectedField) return;
            void handleStartPump(selectedField, durationMinutes, 'SIMULATED_PUMP').catch((err) => {
              void pushNotification(
                'DEVICE_ALERT',
                'critical',
                language === 'kn' ? 'ಪಂಪ್ ಪ್ರಾರಂಭಿಸಲು ತಡೆ' : 'Pump Start Blocked',
                err.message,
                selectedField.id
              );
            });
          }}
          onStopPumpNow={() => {
            if (!selectedField) return;
            void handleStopPump(
              selectedField,
              language === 'kn'
                ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಿಂದ ಪಂಪ್ ನಿಲ್ಲಿಸಲಾಗಿದೆ.'
                : 'Stopped from dashboard pump control.'
            );
          }}
          onNavigate={setActivePage}
          onQuickPumpToggle={() => {
            if (!selectedField) return;
            if (selectedField.pumpRunning) {
              void handleStopPump(
                selectedField,
                language === 'kn'
                  ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತ್ವರಿತ ಕ್ರಿಯೆಯಿಂದ ನಿಲ್ಲಿಸಲಾಗಿದೆ.'
                  : 'Stopped from dashboard quick action.'
              );
            } else {
              void handleStartPump(selectedField, 15, 'SIMULATED_PUMP').catch((err) => {
                void pushNotification(
                  'DEVICE_ALERT',
                  'critical',
                  language === 'kn' ? 'ಪಂಪ್ ಪ್ರಾರಂಭಿಸಲು ತಡೆ' : 'Pump Start Blocked',
                  err.message,
                  selectedField.id
                );
              });
            }
          }}
        />
      )}

      {activePage === 'farm' && (
        <MyFarmPage
          language={language}
          farms={farms}
          selectedFarm={selectedFarm}
          fields={fields}
          selectedFieldId={selectedField?.id || null}
          onSelectFarm={setSelectedFarmId}
          onSelectField={setSelectedFieldId}
          onCreateFarm={async (newFarm) => {
            if (isDemoSandbox) {
              const f: Farm = { id: `farm_${Date.now()}`, ownerId, ...newFarm };
              setFarms((prev) => [...prev, f]);
              setSelectedFarmId(f.id);
              void refreshWeather(f.location);
              return;
            }
            const created = await createFarmDoc(ownerId, newFarm);
            setWorkspaceError('');
            setFarms((prev) => [...prev, created]);
            setSelectedFarmId(created.id);
            void refreshWeather(created.location);
          }}
          onUpdateFarm={async (farmId, updates) => {
            if (!isDemoSandbox) {
              await updateFarmDoc(farmId, updates);
            }
            setFarms((prev) => prev.map((f) => (f.id === farmId ? { ...f, ...updates } : f)));
            void refreshWeather(updates.location);
          }}
          onSaveFarmBoundary={async (farmId, boundary) => {
            if (!isDemoSandbox) {
              await updateFarmBoundaryDoc(farmId, boundary);
            }
            setFarms((prev) => prev.map((f) => (f.id === farmId ? { ...f, ...boundary } : f)));
          }}
          onCreateField={async (newField) => {
            if (isDemoSandbox) {
              const f: Field = { id: `field_${Date.now()}`, ownerId, ...newField };
              setFields((prev) => [...prev, f]);
              setSelectedFieldId(f.id);
              return;
            }
            const created = await createFieldDoc(ownerId, newField);
            setWorkspaceError('');
            setFields((prev) => [...prev, created]);
            setSelectedFieldId(created.id);
          }}
          onDeleteField={async (fieldId) => {
            if (!isDemoSandbox) {
              await deleteFieldDoc(fieldId);
            }
            setFields((prev) => {
              const next = prev.filter((f) => f.id !== fieldId);
              setSelectedFieldId((curr) => (curr === fieldId ? next[0]?.id || null : curr));
              return next;
            });
          }}
        />
      )}

      {activePage === 'soil' && (
        <SoilMonitoringPage
          language={language}
          fields={fields}
          selectedField={selectedField}
          onSelectField={setSelectedFieldId}
          operatingMode={operatingMode}
          onChangeOperatingMode={async (mode) => {
            const updated = { ...profile, operatingMode: mode };
            setProfile(updated);
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await createOrUpdateUserProfile(updated, false).catch(() => {});
            }
          }}
          currentReading={activeReading}
          sensorOnline={sensorOnline}
          isHardwareActive={isHardwareActive}
          history={selectedFieldHistory}
          units={profile.units}
          simIntervalSec={simIntervalSec}
          onChangeSimInterval={setSimIntervalSec}
          onManualMoistureChange={(val) => {
            if (!selectedField) return;
            setSimByField((prev) => ({
              ...prev,
              [selectedField.id]: {
                ...(prev[selectedField.id] || createInitialFieldSimulation(selectedField)),
                soilMoisture: val,
                lastUpdatedMs: Date.now(),
              },
            }));
          }}
          onManualTankChange={(val) => {
            if (!selectedField) return;
            setSimByField((prev) => ({
              ...prev,
              [selectedField.id]: {
                ...(prev[selectedField.id] || createInitialFieldSimulation(selectedField)),
                waterTankLevel: val,
                lastUpdatedMs: Date.now(),
              },
            }));
          }}
          onToggleSimOnline={() => {
            if (!selectedField) return;
            const currentOnline = simByField[selectedField.id]?.online ?? true;
            setSimByField((prev) => ({
              ...prev,
              [selectedField.id]: {
                ...(prev[selectedField.id] || createInitialFieldSimulation(selectedField)),
                online: !currentOnline,
                lastUpdatedMs: Date.now(),
              },
            }));
            if (currentOnline) {
              void pushNotification(
                'SENSOR_OFFLINE',
                'critical',
                language === 'kn'
                  ? `${selectedField.name}: ಸೆನ್ಸರ್ ಸಂಪರ್ಕ ಕಡಿತಗೊಂಡಿದೆ`
                  : `${selectedField.name}: Sensor Disconnected`,
                language === 'kn'
                  ? 'ಸಿಮ್ಯುಲೇಷನ್ ಸೆನ್ಸರ್ ಆಫ್‌ಲೈನ್ ಆಗಿದೆ. ಮತ್ತೆ ಸಂಪರ್ಕಿಸುವವರೆಗೆ ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ.'
                  : 'Simulated sensor was taken offline. Automatic irrigation is paused until reconnected.',
                selectedField.id
              );
            }
          }}
          onResetSimulation={() => {
            if (!selectedField) return;
            const reset = createInitialFieldSimulation(selectedField, 0);
            setSimByField((prev) => ({ ...prev, [selectedField.id]: reset }));
            setSensorHistory((prev) => ({
              ...prev,
              [selectedField.id]: generateInitialHistory(ownerId, selectedField, reset, 12),
            }));
          }}
          onPersistReadingNow={async () => {
            if (!activeReading) return;
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await saveSensorReadingDoc(activeReading);
            }
            void pushNotification(
              'DEVICE_ALERT',
              'info',
              language === 'kn' ? 'ಸೆನ್ಸರ್ ರೀಡಿಂಗ್ ದಾಖಲಿಸಲಾಗಿದೆ' : 'Sensor Snapshot Recorded',
              language === 'kn'
                ? `${activeReading.soilMoisture}% ಮಣ್ಣಿನ ತೇವಾಂಶದ ರೀಡಿಂಗ್ ಅನ್ನು ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.`
                : `Saved ${activeReading.source} reading (${activeReading.soilMoisture}% moisture) to database.`,
              selectedField?.id
            );
          }}
        />
      )}

      {activePage === 'advisor' && (
        <AiAdvisorPage
          isDemoSandbox={isDemoSandbox}
          language={language}
          fields={fields}
          selectedField={selectedField}
          onSelectField={setSelectedFieldId}
          currentReading={activeReading}
          weather={weather}
          decision={currentDecision}
          history={recommendations}
          ownerId={ownerId}
          onSaveRecommendation={async (rec) => {
            setRecommendations((prev) => [rec, ...prev]);
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              const id = await saveRecommendationDoc(rec);
              setRecommendations((prev) => prev.map((r) => (r.id === rec.id ? { ...r, id } : r)));
            }
          }}
        />
      )}

      {activePage === 'weather' && (
        <WeatherPage
          language={language}
          farmLocation={selectedFarm?.location || profile.farmLocation || 'Mysuru, Karnataka'}
          weather={weather}
          loading={weatherLoading}
          error={weatherError}
          units={profile.units}
          onRefreshWeather={refreshWeather}
          onUseSampleFallback={(loc) => {
            setWeather(getSampleFallbackWeather(loc));
            setWeatherError('');
          }}
        />
      )}

      {activePage === 'irrigation' && (
        <IrrigationControlPage
          language={language}
          farm={selectedFarm}
          fields={fields}
          selectedField={selectedField}
          onSelectField={setSelectedFieldId}
          currentReading={activeReading}
          sensorOnline={sensorOnline}
          decision={currentDecision}
          pumpElapsedSec={pumpElapsedSec}
          pumpTargetMin={selectedField ? pumpMeta[selectedField.id]?.targetMinutes || 15 : 15}
          onChangePumpMode={async (mode) => {
            if (!selectedField) return;
            setFields((prev) =>
              prev.map((f) => (f.id === selectedField.id ? { ...f, pumpMode: mode } : f))
            );
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await updateFieldPumpDoc(selectedField.id, mode, selectedField.pumpRunning).catch(() => {});
            }
          }}
          onStartPump={async (mins, targetType) => {
            if (!selectedField) return;
            await handleStartPump(selectedField, mins, targetType);
          }}
          onStopPump={async (reason) => {
            if (!selectedField) return;
            await handleStopPump(selectedField, reason);
          }}
          logs={logs}
        />
      )}

      {activePage === 'devices' && (
        <DevicesPage
          language={language}
          isDemoSandbox={isDemoSandbox}
          farm={selectedFarm}
          fields={fields}
          devices={devices}
          operatingMode={operatingMode}
          onChangeOperatingMode={async (mode) => {
            const updated = { ...profile, operatingMode: mode };
            setProfile(updated);
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await createOrUpdateUserProfile(updated, false).catch(() => {});
            }
          }}
          onRegisterDevice={async (payload) => {
            const res = await registerEsp32Device(isDemoSandbox, payload);
            setDevices((prev) => [res.device, ...prev.filter((d) => d.deviceId !== res.device.deviceId)]);
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await saveDeviceDocs(ownerId, res.device);
            }
            return { device: res.device, deviceToken: res.credentials.deviceToken };
          }}
          onDeleteDevice={async (deviceId) => {
            await deleteServerDevice(isDemoSandbox, deviceId);
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await deleteDeviceDocs(deviceId);
            }
            setDevices((prev) => prev.filter((d) => d.deviceId !== deviceId));
          }}
          onRefreshDevices={refreshDevices}
        />
      )}

      {activePage === 'analytics' && (
        <AnalyticsPage
          language={language}
          farm={selectedFarm}
          fields={fields}
          logs={logs}
          units={profile.units}
        />
      )}

      {activePage === 'notifications' && (
        <NotificationsPage
          language={language}
          notifications={notifications}
          onMarkRead={async (id) => {
            setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await markNotificationReadDoc(id).catch(() => {});
            }
          }}
          onMarkAllRead={async () => {
            const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await Promise.all(unreadIds.map((id) => markNotificationReadDoc(id).catch(() => {})));
            }
          }}
          onClearAll={async () => {
            const ids = notifications.map((n) => n.id);
            setNotifications([]);
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await Promise.all(ids.map((id) => deleteNotificationDoc(id).catch(() => {})));
            }
          }}
        />
      )}

      {activePage === 'assistant' && (
        <AgriAssistantPage
          isDemoSandbox={isDemoSandbox}
          defaultLanguage={language}
          farm={selectedFarm}
          field={selectedField}
          currentReading={activeReading}
          decision={currentDecision}
        />
      )}

      {(activePage === 'profile' || activePage === 'settings') && (
        <ProfileSettingsPage
          language={language}
          section={activePage}
          profile={profile}
          selectedFarm={selectedFarm}
          isDemoSandbox={isDemoSandbox}
          emailVerified={Boolean(firebaseUser?.emailVerified)}
          onResendVerification={
            firebaseUser
              ? async () => {
                  await sendEmailVerification(firebaseUser);
                }
              : undefined
          }
          onSaveProfile={async (updated) => {
            setLanguage(updated.preferredLanguage);
            setProfile(updated);
            if (!isDemoSandbox && firebaseUser?.emailVerified) {
              await createOrUpdateUserProfile(updated, false);
            }
          }}
          onSaveFarmBoundary={async (farmId, boundary) => {
            if (!isDemoSandbox) {
              await updateFarmBoundaryDoc(farmId, boundary);
            }
            setFarms((prev) => prev.map((f) => (f.id === farmId ? { ...f, ...boundary } : f)));
          }}
          onGoToMyFarm={() => setActivePage('farm')}
          onSignOut={handleSignOut}
        />
      )}
    </DashboardShell>
  );
}
