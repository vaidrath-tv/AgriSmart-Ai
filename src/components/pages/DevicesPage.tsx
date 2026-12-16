import React, { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Cpu,
  KeyRound,
  Plus,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { cropLabel, formatTime, operatingModeLabel, t } from '../../data/translations';
import {
  fetchIotDocs,
  rotateServerDeviceToken,
  sendTestEsp32Heartbeat,
  sendTestEsp32Reading,
  updateServerDeviceConfig,
} from '../../services/api';
import { Farm, Field, LanguageCode, OperatingMode, RegisteredDevice } from '../../types';

interface DevicesPageProps {
  language: LanguageCode;
  isDemoSandbox: boolean;
  farm: Farm | null;
  fields: Field[];
  devices: RegisteredDevice[];
  operatingMode: OperatingMode;
  onChangeOperatingMode: (mode: OperatingMode) => void;
  onRegisterDevice: (payload: {
    deviceName: string;
    farmId: string;
    fieldId: string;
    hardwareModel: string;
    firmwareVersion: string;
    pollingIntervalSec: number;
    heartbeatTimeoutSec: number;
    targetMoistureMin: number;
    targetMoistureMax: number;
  }) => Promise<{ device: RegisteredDevice; deviceToken: string }>;
  onDeleteDevice: (deviceId: string) => Promise<void>;
  onRefreshDevices: () => Promise<void>;
}

export const DevicesPage: React.FC<DevicesPageProps> = ({
  language,
  isDemoSandbox,
  farm,
  fields,
  devices,
  operatingMode,
  onChangeOperatingMode,
  onRegisterDevice,
  onDeleteDevice,
  onRefreshDevices,
}) => {
  const isKn = language === 'kn';
  const [showRegister, setShowRegister] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [selectedFieldId, setSelectedFieldId] = useState(fields[0]?.id || '');
  const [hardwareModel, setHardwareModel] = useState('ESP32-WROOM-32');
  const [pollingIntervalSec, setPollingIntervalSec] = useState('30');
  const [heartbeatTimeoutSec, setHeartbeatTimeoutSec] = useState('90');

  const [issuedCreds, setIssuedCreds] = useState<{ deviceId: string; token: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [testResult, setTestResult] = useState('');

  // Live ESP32 Test Bench state (sends genuine authenticated HTTP calls to /api/iot/sensors)
  const [testMoisture, setTestMoisture] = useState('33.5');
  const [testSoilTemp, setTestSoilTemp] = useState('25.8');
  const [testAirTemp, setTestAirTemp] = useState('30.6');
  const [testHumidity, setTestHumidity] = useState('56');
  const [testTank, setTestTank] = useState('78');
  const [testSoilOk, setTestSoilOk] = useState(true);

  const [docs, setDocs] = useState<any>(null);
  const [showDocs, setShowDocs] = useState(false);

  useEffect(() => {
    if (!selectedFieldId && fields[0]) setSelectedFieldId(fields[0].id);
  }, [fields, selectedFieldId]);

  useEffect(() => {
    fetchIotDocs().then(setDocs).catch(() => {});
  }, []);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!farm || !selectedFieldId) {
      setError(
        isKn
          ? 'ESP32 ಸಾಧನ ನೋಂದಾಯಿಸುವ ಮೊದಲು ಹೊಲ ಮತ್ತು ಬೆಳೆ ತಾಕು ಸೇರಿಸಿ.'
          : 'Create a farm and field before registering an ESP32 device.'
      );
      return;
    }
    const targetField = fields.find((f) => f.id === selectedFieldId);
    setBusy(true);
    try {
      const res = await onRegisterDevice({
        deviceName: deviceName.trim(),
        farmId: farm.id,
        fieldId: selectedFieldId,
        hardwareModel,
        firmwareVersion: '1.2.0',
        pollingIntervalSec: Number(pollingIntervalSec) || 30,
        heartbeatTimeoutSec: Number(heartbeatTimeoutSec) || 90,
        targetMoistureMin: targetField?.targetMoistureMin || 40,
        targetMoistureMax: targetField?.targetMoistureMax || 65,
      });
      setIssuedCreds({ deviceId: res.device.deviceId, token: res.deviceToken });
      setDeviceName('');
      setShowRegister(false);
    } catch (err: any) {
      setError(err?.message || (isKn ? 'ಸಾಧನ ನೋಂದಣಿ ವಿಫಲವಾಗಿದೆ.' : 'Registration failed.'));
    } finally {
      setBusy(false);
    }
  };

  const handleRotate = async (deviceId: string) => {
    setError('');
    setBusy(true);
    try {
      const res = await rotateServerDeviceToken(isDemoSandbox, deviceId);
      setIssuedCreds({ deviceId: res.deviceId, token: res.deviceToken });
    } catch (err: any) {
      setError(err?.message || (isKn ? 'ಟೋಕನ್ ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.' : 'Failed to rotate token.'));
    } finally {
      setBusy(false);
    }
  };

  const handlePushTestReading = async () => {
    if (!issuedCreds) return;
    setError('');
    setTestResult('');
    setBusy(true);
    try {
      await sendTestEsp32Heartbeat({
        deviceId: issuedCreds.deviceId,
        deviceToken: issuedCreds.token,
        wifiRssi: -62,
        ipAddress: '192.168.1.48',
        uptimeSec: 4200,
      });
      const resp = await sendTestEsp32Reading({
        deviceId: issuedCreds.deviceId,
        deviceToken: issuedCreds.token,
        soilMoisture: Number(testMoisture),
        soilTemperature: Number(testSoilTemp),
        airTemperature: Number(testAirTemp),
        airHumidity: Number(testHumidity),
        waterTankLevel: Number(testTank),
        waterFlowRate: 0,
        sensors: {
          soilSensorOk: testSoilOk,
          dhtSensorOk: true,
          tankSensorOk: true,
          flowSensorOk: false,
        },
      });
      setTestResult(
        isKn
          ? `ದೃಢೀಕೃತ ESP32 ಡೇಟಾ ಕಳುಹಿಸಲಾಗಿದೆ (${resp.reading.source} · ಮಣ್ಣಿನ ತೇವಾಂಶ: ${
              testSoilOk ? `${resp.reading.soilMoisture}%` : 'ಸೆನ್ಸರ್ ದೋಷ'
            }). ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ನವೀಕರಿಸಲಾಗಿದೆ!`
          : `Authenticated POST /api/iot/sensors succeeded (${resp.reading.source} · Moisture: ${
              testSoilOk ? `${resp.reading.soilMoisture}%` : 'FAULT REPORTED'
            }). Dashboard updated!`
      );
      await onRefreshDevices();
    } catch (err: any) {
      setError(
        err?.message || (isKn ? 'ESP32 ಡೇಟಾ ಪರೀಕ್ಷೆ ವಿಫಲವಾಗಿದೆ.' : 'ESP32 telemetry test failed.')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleQuickTimeoutUpdate = async (device: RegisteredDevice, newTimeout: number) => {
    setError('');
    try {
      await updateServerDeviceConfig(isDemoSandbox, device.deviceId, {
        pollingIntervalSec: device.config?.pollingIntervalSec || 30,
        heartbeatTimeoutSec: newTimeout,
        moistureCalibrationDry: device.config?.moistureCalibrationDry || 3200,
        moistureCalibrationWet: device.config?.moistureCalibrationWet || 1450,
        autoControlEnabled: Boolean(device.config?.autoControlEnabled),
      });
      await onRefreshDevices();
    } catch (err: any) {
      setError(err?.message || (isKn ? 'ಸೆಟ್ಟಿಂಗ್ ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.' : 'Unable to update config.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            {isKn ? 'ESP32 ಹಾರ್ಡ್‌ವೇರ್ ಮತ್ತು IoT ಸಾಧನಗಳು' : 'ESP32 Hardware & IoT Devices'}
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? 'ಹೊಲದ ESP32 Wi-Fi ಸಾಧನಗಳನ್ನು ನೋಂದಾಯಿಸಿ, ಭದ್ರತಾ ಟೋಕನ್ ಪಡೆಯಿರಿ ಮತ್ತು ಸೆನ್ಸರ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ.'
              : 'Register ESP32 Wi-Fi nodes, manage bearer credentials, monitor heartbeats, and switch operating modes.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => void onRefreshDevices()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CED9CC] bg-white text-xs font-medium text-[#2A3D31] hover:bg-[#F2F6F1] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {isKn ? 'ಸ್ಥಿತಿ ನವೀಕರಿಸಿ' : 'Refresh Status'}
          </button>
          <button
            onClick={() => setShowDocs((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CED9CC] bg-white text-xs font-medium text-[#2A3D31] hover:bg-[#F2F6F1] cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            {showDocs
              ? isKn
                ? 'API ಮಾಹಿತಿ ಮುಚ್ಚಿ'
                : 'Hide API Docs'
              : isKn
                ? 'ESP32 API ಮಾಹಿತಿ'
                : 'ESP32 API Docs'}
          </button>
          <button
            onClick={() => setShowRegister((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {isKn ? 'ESP32 ನೋಂದಾಯಿಸಿ' : 'Register ESP32'}
          </button>
        </div>
      </div>

      {/* Operating Mode Selector */}
      <div className="bg-white border border-[#DCE5DA] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#142019]">
            {isKn ? 'ಸಕ್ರಿಯ ಡೇಟಾ ಕಾರ್ಯ ಮೋಡ್' : 'Active Data Operating Mode'}
          </h2>
          <p className="text-xs text-[#5E7064] mt-0.5">
            {operatingMode === 'SIMULATION'
              ? isKn
                ? 'ಸಿಮ್ಯುಲೇಷನ್ ಮೋಡ್: ಅಭ್ಯಾಸಕ್ಕಾಗಿ ಎಲ್ಲಾ ತಾಕುಗಳಲ್ಲಿ ಸಿಮ್ಯುಲೇಷನ್ ಸೆನ್ಸರ್ ಡೇಟಾ ಬಳಸುತ್ತದೆ.'
                : 'Simulation Mode: Uses simulated sensor telemetry across all fields (labelled SIMULATED DATA).'
              : operatingMode === 'HARDWARE'
                ? isKn
                  ? 'ಹಾರ್ಡ್‌ವೇರ್ ಮೋಡ್: ಕೇವಲ ದೃಢೀಕೃತ ನೇರ ESP32 ಸೆನ್ಸರ್ ಡೇಟಾವನ್ನು ಮಾತ್ರ ಬಳಸುತ್ತದೆ.'
                  : 'Hardware Mode: Uses ONLY validated live ESP32 readings. Never falls back silently to simulation.'
                : isKn
                  ? 'ಹೈಬ್ರಿಡ್ ಮೋಡ್: ESP32 ಆನ್‌ಲೈನ್ ಇದ್ದಾಗ ನೇರ ಡೇಟಾ, ಇಲ್ಲದಿದ್ದಾಗ ಸಿಮ್ಯುಲೇಷನ್ ಡೇಟಾ ತೋರಿಸುತ್ತದೆ.'
                  : 'Hybrid Mode: Uses live ESP32 readings when online and clearly labelled SIMULATED DATA when hardware is offline.'}
          </p>
        </div>
        <div className="inline-flex flex-wrap p-1 bg-[#EBF0EA] rounded-lg shrink-0 gap-1">
          {(['SIMULATION', 'HYBRID', 'HARDWARE'] as OperatingMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => onChangeOperatingMode(mode)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                operatingMode === mode
                  ? 'bg-white text-[#143D22] shadow-xs'
                  : 'text-[#4A5B50] hover:text-[#142019]'
              }`}
            >
              {operatingModeLabel(language, mode)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      {testResult && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {testResult}
        </div>
      )}

      {/* One-time Issued Token + Live HTTP Test Bench */}
      {issuedCreds && (
        <div className="bg-[#0F2818] text-white rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#8ED095] flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" />
                {isKn
                  ? 'ಸಾಧನದ ರಹಸ್ಯ ಟೋಕನ್ ಸಿದ್ಧವಾಗಿದೆ — ಈಗಲೇ ಕಾಪಿ ಮಾಡಿ (ಒಮ್ಮೆ ಮಾತ್ರ ಕಾಣಿಸುತ್ತದೆ)'
                  : 'Device Credentials Issued — Copy Now (Shown Once)'}
              </p>
              <h3 className="font-display text-lg font-semibold mt-1">
                {isKn ? 'ಸಾಧನ ID:' : 'Device ID:'}{' '}
                <span className="font-mono">{issuedCreds.deviceId}</span>
              </h3>
            </div>
            <button
              onClick={() => copyText('token', issuedCreds.token)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium cursor-pointer"
            >
              {copiedKey === 'token' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedKey === 'token'
                ? isKn
                  ? 'ಟೋಕನ್ ಕಾಪಿ ಆಗಿದೆ'
                  : 'Copied Token'
                : isKn
                  ? 'ಟೋಕನ್ ಕಾಪಿ ಮಾಡಿ'
                  : 'Copy Bearer Token'}
            </button>
          </div>

          <div className="p-3 rounded-lg bg-black/30 font-mono text-xs text-[#D5F0D9] break-all">
            Authorization: Bearer {issuedCreds.token}
          </div>

          {/* Interactive Authenticated ESP32 Payload Tester */}
          <div className="pt-4 border-t border-white/15">
            <p className="text-xs font-semibold text-[#B7E1BE] mb-3">
              {isKn
                ? 'ನೇರ ESP32 ಡೇಟಾ ಪರೀಕ್ಷೆ (/api/iot/heartbeat ಮತ್ತು /api/iot/sensors ಗೆ ದೃಢೀಕೃತ HTTPS ಡೇಟಾ ಕಳುಹಿಸುತ್ತದೆ)'
                : 'Verify Live Hardware Pipeline (Sends Real Authenticated HTTPS POST to /api/iot/heartbeat & /api/iot/sensors)'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
              <div>
                <label className="block text-[11px] text-[#C8DACB] mb-1">
                  {t(language, 'soil_moisture')} (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={testMoisture}
                  onChange={(e) => setTestMoisture(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-white/10 border border-white/20 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#C8DACB] mb-1">
                  {t(language, 'soil_temp')} (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={testSoilTemp}
                  onChange={(e) => setTestSoilTemp(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-white/10 border border-white/20 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#C8DACB] mb-1">
                  {t(language, 'temperature')} (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={testAirTemp}
                  onChange={(e) => setTestAirTemp(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-white/10 border border-white/20 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#C8DACB] mb-1">
                  {t(language, 'air_humidity')} (%)
                </label>
                <input
                  type="number"
                  value={testHumidity}
                  onChange={(e) => setTestHumidity(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-white/10 border border-white/20 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#C8DACB] mb-1">
                  {t(language, 'tank_level')} (%)
                </label>
                <input
                  type="number"
                  value={testTank}
                  onChange={(e) => setTestTank(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-white/10 border border-white/20 text-xs font-mono text-white"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#D5F0D9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={testSoilOk}
                  onChange={(e) => setTestSoilOk(e.target.checked)}
                />
                {isKn
                  ? 'ಮಣ್ಣಿನ ಸೆನ್ಸರ್ ಸರಿಯಾಗಿದೆ (ಸೆನ್ಸರ್ ದೋಷ ಪರೀಕ್ಷಿಸಲು ಟಿಕ್ ತೆಗೆಯಿರಿ)'
                  : 'Soil Probe Healthy (uncheck to test sensor fault vs 0% distinction)'}
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={handlePushTestReading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4CA64F] text-[#0B2214] text-xs font-semibold hover:bg-[#5DB960] disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {isKn ? 'ಪರೀಕ್ಷಾ ESP32 ಡೇಟಾ ಕಳುಹಿಸಿ' : 'Send Authenticated ESP32 Telemetry'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register ESP32 Form */}
      {showRegister && (
        <form
          onSubmit={handleRegister}
          className="bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#142019]">
            {isKn ? 'ಹೊಸ ESP32 Wi-Fi ಸಾಧನ ನೋಂದಾಯಿಸಿ' : 'Register New ESP32 Microcontroller'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಸಾಧನದ ಹೆಸರು *' : 'Device Name *'}
              </label>
              <input
                type="text"
                required
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder={isKn ? 'ಉದಾ: ಭತ್ತದ ಗದ್ದೆ ESP32 ನೋಡ್' : 'e.g., North Plot ESP32 Node'}
                className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {t(language, 'device_id_auto_label')}
              </label>
              <div className="w-full px-3.5 py-2 rounded-lg border border-dashed border-[#CED9CC] bg-[#F7FAF6] text-xs text-[#4F6356]">
                {t(language, 'device_id_auto_hint')}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಬೆಳೆ ತಾಕು ಜೋಡಿಸಿ *' : 'Pair with Field *'}
              </label>
              <select
                required
                value={selectedFieldId}
                onChange={(e) => setSelectedFieldId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm bg-white"
              >
                {fields.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({cropLabel(language, f.cropType)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಹಾರ್ಡ್‌ವೇರ್ ಮಾದರಿ' : 'Hardware Model'}
              </label>
              <select
                value={hardwareModel}
                onChange={(e) => setHardwareModel(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm bg-white"
              >
                <option value="ESP32-WROOM-32">ESP32-WROOM-32 (Wi-Fi)</option>
                <option value="ESP32-S3-DevKit">ESP32-S3-DevKit</option>
                <option value="ESP32-C3-Mini">ESP32-C3-Mini</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಡೇಟಾ ಕಳುಹಿಸುವ ಅಂತರ (ಸೆಕೆಂಡು)' : 'Polling Interval (seconds)'}
              </label>
              <input
                type="number"
                min={5}
                max={3600}
                value={pollingIntervalSec}
                onChange={(e) => setPollingIntervalSec(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಸಂಪರ್ಕ ಕಡಿತ ಅವಧಿ (ಸೆಕೆಂಡು)' : 'Heartbeat Timeout (seconds)'}
              </label>
              <input
                type="number"
                min={15}
                max={7200}
                value={heartbeatTimeoutSec}
                onChange={(e) => setHeartbeatTimeoutSec(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-60 cursor-pointer"
            >
              {busy
                ? isKn
                  ? 'ನೋಂದಾಯಿಸಲಾಗುತ್ತಿದೆ...'
                  : 'Registering...'
                : isKn
                  ? 'ನೋಂದಾಯಿಸಿ ಮತ್ತು ಟೋಕನ್ ಪಡೆಯಿರಿ'
                  : 'Register & Generate Token'}
            </button>
            <button
              type="button"
              onClick={() => setShowRegister(false)}
              className="px-4 py-2 rounded-lg border border-[#CED9CC] text-sm text-[#4A5B50] cursor-pointer"
            >
              {t(language, 'cancel')}
            </button>
          </div>
        </form>
      )}

      {/* Registered Devices List */}
      {devices.length === 0 ? (
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-10 text-center">
          <Cpu className="w-9 h-9 text-[#1E5631] mx-auto mb-3" />
          <h3 className="font-display text-lg font-semibold text-[#142019] mb-1">
            {isKn ? 'ಇನ್ನೂ ಯಾವುದೇ ESP32 ಸಾಧನ ನೋಂದಾಯಿಸಿಲ್ಲ' : 'No ESP32 Hardware Registered Yet'}
          </h3>
          <p className="text-xs text-[#5E7064] max-w-md mx-auto mb-5">
            {isKn
              ? 'ನಿಮ್ಮ ಹೊಲದ ಮಣ್ಣಿನ ತೇವಾಂಶ, ತಾಪಮಾನ (DHT22/SHT31) ಮತ್ತು ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟವನ್ನು ನೇರವಾಗಿ ಪಡೆಯಲು ESP32 ಸಾಧನವನ್ನು ನೋಂದಾಯಿಸಿ.'
              : 'Register an ESP32 node to generate an authenticated HTTPS bearer token and stream real capacitive soil moisture, DHT22/SHT31, and tank level readings.'}
          </p>
          <button
            onClick={() => setShowRegister(true)}
            className="px-4 py-2 rounded-lg bg-[#1E5631] text-white text-sm font-medium cursor-pointer"
          >
            {isKn ? 'ಮೊದಲ ESP32 ಸಾಧನ ನೋಂದಾಯಿಸಿ' : 'Register First ESP32 Device'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {devices.map((dev) => {
            const fieldName = fields.find((f) => f.id === dev.fieldId)?.name || dev.fieldId;
            const online = dev.status === 'ONLINE' || dev.online;
            return (
              <div
                key={dev.deviceId}
                className="bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-semibold text-[#142019]">
                        {dev.deviceName}
                      </h3>
                      <span
                        className={`text-xs font-semibold ${
                          online ? 'text-[#1E5631]' : 'text-amber-700'
                        }`}
                      >
                        · {online ? t(language, 'sensor_online') : t(language, 'sensor_offline')}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-[#5E7064] mt-0.5">
                      ID: {dev.deviceId} · {isKn ? 'ಜೋಡಿಸಿದ ತಾಕು:' : 'Paired:'} {fieldName}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleRotate(dev.deviceId)}
                      title={isKn ? 'ಹೊಸ ಭದ್ರತಾ ಟೋಕನ್ ಪಡೆಯಿರಿ' : 'Rotate device auth token'}
                      className="p-2 rounded-lg border border-[#DCE5DA] text-[#4A5B50] hover:bg-[#F2F6F1] cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => void onDeleteDevice(dev.deviceId)}
                      title={isKn ? 'ಸಾಧನ ಅಳಿಸಿ' : 'Remove device'}
                      className="p-2 rounded-lg border border-[#DCE5DA] text-[#6E7F74] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Connectivity & Health Telemetry */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-[#EEF2ED] text-xs">
                  <div>
                    <span className="text-[#5E7064] block">
                      {isKn ? 'Wi-Fi ಸಿಗ್ನಲ್' : 'Wi-Fi Signal'}
                    </span>
                    <span className="font-mono font-semibold text-[#142019] inline-flex items-center gap-1 mt-0.5">
                      {online ? (
                        <Wifi className="w-3.5 h-3.5 text-[#1E5631]" />
                      ) : (
                        <WifiOff className="w-3.5 h-3.5 text-red-600" />
                      )}
                      {typeof dev.wifiRssi === 'number'
                        ? `${dev.wifiRssi} dBm`
                        : isKn
                          ? 'ನಿರೀಕ್ಷಿಸಲಾಗುತ್ತಿದೆ'
                          : 'Waiting'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5E7064] block">
                      {isKn ? 'ಕೊನೆಯ ಸಂಪರ್ಕ' : 'Last Heartbeat'}
                    </span>
                    <span className="font-mono font-semibold text-[#142019] tabular-nums">
                      {dev.lastHeartbeatAt
                        ? formatTime(language, dev.lastHeartbeatAt, true)
                        : isKn
                          ? 'ಇನ್ನೂ ಇಲ್ಲ'
                          : 'Never'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5E7064] block">
                      {isKn ? 'ಹಾರ್ಡ್‌ವೇರ್' : 'Hardware'}
                    </span>
                    <span className="font-mono font-semibold text-[#142019]">
                      {dev.hardwareModel}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5E7064] block">
                      {isKn ? 'ಕಡಿತ ಅವಧಿ' : 'Timeout'}
                    </span>
                    <select
                      aria-label={isKn ? 'ಸಂಪರ್ಕ ಕಡಿತ ಅವಧಿ' : 'Heartbeat timeout'}
                      value={dev.config?.heartbeatTimeoutSec || 90}
                      onChange={(e) => void handleQuickTimeoutUpdate(dev, Number(e.target.value))}
                      className="font-mono text-xs border border-[#CED9CC] rounded px-1.5 py-0.5 bg-white mt-0.5"
                    >
                      <option value={30}>{isKn ? '30 ಸೆ' : '30s'}</option>
                      <option value={60}>{isKn ? '60 ಸೆ' : '60s'}</option>
                      <option value={90}>{isKn ? '90 ಸೆ' : '90s'}</option>
                      <option value={300}>{isKn ? '5 ನಿ' : '5m'}</option>
                    </select>
                  </div>
                </div>

                {/* Sensor Probe Availability */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4A5B50]">
                  <span className="font-medium text-[#142019]">
                    {t(language, 'sensor_status')}:
                  </span>
                  <span>
                    {isKn ? 'ಮಣ್ಣು:' : 'Soil:'}{' '}
                    {dev.soilSensorOk ? (isKn ? 'ಸರಿಯಾಗಿದೆ' : 'OK') : isKn ? 'ದೋಷ' : 'Fault'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    DHT/SHT:{' '}
                    {dev.dhtSensorOk ? (isKn ? 'ಸರಿಯಾಗಿದೆ' : 'OK') : isKn ? 'ದೋಷ' : 'Fault'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isKn ? 'ಟ್ಯಾಂಕ್:' : 'Tank:'}{' '}
                    {dev.tankSensorOk ? (isKn ? 'ಸರಿಯಾಗಿದೆ' : 'OK') : isKn ? 'ದೋಷ' : 'Fault'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isKn ? 'ಹರಿವು:' : 'Flow:'}{' '}
                    {dev.flowSensorOk
                      ? isKn
                        ? 'ಸಕ್ರಿಯ'
                        : 'Active'
                      : isKn
                        ? 'ಐಚ್ಛಿಕ'
                        : 'Optional'}
                  </span>
                </div>

                {dev.latestReading && (
                  <div className="p-3.5 rounded-lg bg-[#F6F8F5] text-xs font-mono tabular-nums flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#1E5631] font-semibold inline-flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5" />
                      {t(language, 'hardware_badge')}: {t(language, 'soil_moisture')}{' '}
                      {dev.latestReading.soilMoisture}% · {t(language, 'temperature')}{' '}
                      {dev.latestReading.airTemperature}°C · {t(language, 'tank_level')}{' '}
                      {dev.latestReading.waterTankLevel}%
                    </span>
                    {dev.isStale && (
                      <span className="text-red-700 font-semibold">
                        {isKn ? 'ಹಳೆಯ ಡೇಟಾ' : 'STALE'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* API Documentation & Sample ESP32 Payloads */}
      {showDocs && docs && (
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#142019] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#1E5631]" />
              {isKn ? 'ESP32 HTTPS REST API ತಾಂತ್ರಿಕ ಮಾಹಿತಿ' : 'ESP32 HTTPS REST API Documentation'}
            </h2>
            <p className="text-xs text-[#5E7064] mt-1">{docs.architecture}</p>
            <p className="text-xs text-[#2C3E32] mt-1 font-medium">{docs.authentication}</p>
            {docs.baseUrl && (
              <div className="mt-3 p-3 rounded-lg bg-[#F6F8F5] border border-[#DCE5DA] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[#5E7064] block">
                    {isKn ? 'ಸಾರ್ವಜನಿಕ HTTPS API ವಿಳಾಸ (ESP32 ಗಾಗಿ):' : 'Public HTTPS API Base URL (for ESP32):'}
                  </span>
                  <span className="font-mono font-semibold text-[#143D22] break-all">
                    {docs.baseUrl}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText('baseUrl', docs.baseUrl)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white border border-[#CED9CC] text-[#1E5631] font-medium hover:bg-[#EEF6F0] shrink-0 cursor-pointer"
                >
                  {copiedKey === 'baseUrl' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedKey === 'baseUrl'
                    ? isKn
                      ? 'ಕಾಪಿ ಆಗಿದೆ'
                      : 'Copied'
                    : isKn
                      ? 'URL ಕಾಪಿ ಮಾಡಿ'
                      : 'Copy URL'}
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DCE5DA] text-[#5E7064]">
                  <th className="py-2 pr-4 font-semibold">{isKn ? 'ವಿಧಾನ' : 'Method'}</th>
                  <th className="py-2 pr-4 font-semibold">{isKn ? 'ಎಂಡ್‌ಪಾಯಿಂಟ್' : 'Endpoint'}</th>
                  <th className="py-2 pr-4 font-semibold">{isKn ? 'ದೃಢೀಕರಣ' : 'Auth'}</th>
                  <th className="py-2 font-semibold">{isKn ? 'ಉದ್ದೇಶ' : 'Purpose'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2ED]">
                {docs.endpoints.map((ep: any) => (
                  <tr key={`${ep.method}-${ep.path}`}>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-[#1E5631]">
                      {ep.method}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[#142019]">{ep.path}</td>
                    <td className="py-2.5 pr-4 text-[#4A5B50]">{ep.auth}</td>
                    <td className="py-2.5 text-[#4A5B50]">{ep.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-[#142019]">
                  {isKn
                    ? 'ಮಾದರಿ ಸೆನ್ಸರ್ ಡೇಟಾ (POST /api/iot/sensors)'
                    : 'Sample Sensor Payload (POST /api/iot/sensors)'}
                </span>
                <button
                  onClick={() =>
                    copyText(
                      'sensorPayload',
                      JSON.stringify(docs.samplePayloads.sensorSubmission, null, 2)
                    )
                  }
                  className="text-xs text-[#1E5631] hover:underline cursor-pointer"
                >
                  {copiedKey === 'sensorPayload'
                    ? isKn
                      ? 'ಕಾಪಿ ಆಗಿದೆ'
                      : 'Copied'
                    : isKn
                      ? 'JSON ಕಾಪಿ ಮಾಡಿ'
                      : 'Copy JSON'}
                </button>
              </div>
              <pre className="p-3.5 rounded-lg bg-[#142019] text-[#D5F0D9] text-[11px] font-mono overflow-x-auto">
                {JSON.stringify(docs.samplePayloads.sensorSubmission, null, 2)}
              </pre>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-[#142019]">
                  {isKn
                    ? 'ಮಾದರಿ ಹಾರ್ಟ್‌ಬೀಟ್ ಡೇಟಾ (POST /api/iot/heartbeat)'
                    : 'Sample Heartbeat Payload (POST /api/iot/heartbeat)'}
                </span>
                <button
                  onClick={() =>
                    copyText('hbPayload', JSON.stringify(docs.samplePayloads.heartbeat, null, 2))
                  }
                  className="text-xs text-[#1E5631] hover:underline cursor-pointer"
                >
                  {copiedKey === 'hbPayload'
                    ? isKn
                      ? 'ಕಾಪಿ ಆಗಿದೆ'
                      : 'Copied'
                    : isKn
                      ? 'JSON ಕಾಪಿ ಮಾಡಿ'
                      : 'Copy JSON'}
                </button>
              </div>
              <pre className="p-3.5 rounded-lg bg-[#142019] text-[#D5F0D9] text-[11px] font-mono overflow-x-auto">
                {JSON.stringify(docs.samplePayloads.heartbeat, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
