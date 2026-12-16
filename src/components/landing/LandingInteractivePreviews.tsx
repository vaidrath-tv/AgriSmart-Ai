import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CheckCircle2,
  CloudRain,
  Cpu,
  Droplets,
  Gauge,
  Power,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Wifi,
  Wind,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const SMART_ILLUSTRATION_IMG =
  '/src/assets/images/smart_irrigation_illustration_1797250949276.jpg';

const SUBSYSTEMS = {
  en: [
    {
      id: 'moisture',
      index: '01',
      title: 'Soil Moisture Monitoring',
      summary:
        'Capacitive probes placed directly in the active root zone measure volumetric soil moisture without corrosion, sending validated percentage readings to the platform.',
      detail: 'Tracks Dry, Below Target, Optimal, and Above Target zones continuously.',
    },
    {
      id: 'crop',
      index: '02',
      title: 'Crop-Specific Irrigation Requirements',
      summary:
        'Each plot uses configurable moisture bands tailored to Mysuru regional crops — Paddy, Ragi, Sugarcane, Coconut, Maize, Tomato, and Vegetables.',
      detail: 'Red soil, Black soil, Loamy, Clay, and Sandy plots each use tailored rules.',
    },
    {
      id: 'tank',
      index: '03',
      title: 'Water Availability Monitoring',
      summary:
        'Ultrasonic or float tank level sensing tracks remaining farm storage capacity before every irrigation cycle to protect pumps from dry-run damage.',
      detail: 'Automatic safety lock blocks pump starts if tank storage falls below 15%.',
    },
    {
      id: 'advisor',
      index: '04',
      title: 'AI Irrigation Recommendations',
      summary:
        'Deterministic agronomy rules combine soil moisture, tank levels, and Open-Meteo rain forecasts, while Krishi Mitra explains each decision in Kannada or English.',
      detail: 'Never fabricates sensor measurements or overrides safety thresholds.',
    },
    {
      id: 'pump',
      index: '05',
      title: 'Controlled Pump Management',
      summary:
        'Operate manual or automatic pump simulation with countdown timers, flow-rate tracking, and server-side safety verification ready for ESP32 relay hardware.',
      detail: 'Logs every cycle duration, estimated volume, and moisture recovery.',
    },
  ],
  kn: [
    {
      id: 'moisture',
      index: '01',
      title: 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಮೇಲ್ವಿಚಾರಣೆ',
      summary:
        'ಬೆಳೆಯ ಬೇರು ಭಾಗದಲ್ಲಿ ಇರಿಸುವ ಸೆನ್ಸರ್‌ಗಳು ಮಣ್ಣಿನ ತೇವಾಂಶವನ್ನು ನಿಖರವಾಗಿ ಅಳೆದು ನೇರವಾಗಿ ನಿಮ್ಮ ಫೋನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಕಳುಹಿಸುತ್ತವೆ.',
      detail: 'ಒಣಗಿದ, ಕಡಿಮೆ, ಸೂಕ್ತ ಮತ್ತು ಹೆಚ್ಚು ತೇವಾಂಶದ ಹಂತಗಳನ್ನು ನಿರಂತರವಾಗಿ ತೋರಿಸುತ್ತದೆ.',
    },
    {
      id: 'crop',
      index: '02',
      title: 'ಬೆಳೆಗೆ ತಕ್ಕ ನೀರಾವರಿ ಮಿತಿಗಳು',
      summary:
        'ಮೈಸೂರು ಭಾಗದ ಪ್ರಮುಖ ಬೆಳೆಗಳಾದ ಭತ್ತ, ರಾಗಿ, ಕಬ್ಬು, ತೆಂಗು, ಮೆಕ್ಕೆಜೋಳ, ಟೊಮೆಟೊ ಮತ್ತು ತರಕಾರಿಗಳಿಗೆ ಪ್ರತ್ಯೇಕ ತೇವಾಂಶ ಮಿತಿಗಳನ್ನು ನಿಗದಿಪಡಿಸಬಹುದು.',
      detail: 'ಕೆಂಪು ಮಣ್ಣು, ಕಪ್ಪು ಮಣ್ಣು, ಗೋಡು ಮತ್ತು ಜೇಡಿ ಮಣ್ಣಿಗೆ ಪ್ರತ್ಯೇಕ ಲೆಕ್ಕಾಚಾರ.',
    },
    {
      id: 'tank',
      index: '03',
      title: 'ನೀರಿನ ಟ್ಯಾಂಕ್ ಮಟ್ಟ ಪರಿಶೀಲನೆ',
      summary:
        'ನೀರಾವರಿ ಪ್ರಾರಂಭಿಸುವ ಮುನ್ನ ಟ್ಯಾಂಕ್ ಅಥವಾ ಸಂಪ್‌ನಲ್ಲಿ ಎಷ್ಟು ನೀರು ಉಳಿದಿದೆ ಎಂಬುದನ್ನು ಸೆನ್ಸರ್ ಪರಿಶೀಲಿಸಿ ಪಂಪ್ ಸುರಕ್ಷಿತವಾಗಿರುವಂತೆ ನೋಡಿಕೊಳ್ಳುತ್ತದೆ.',
      detail: 'ನೀರಿನ ಮಟ್ಟ 15% ಕ್ಕಿಂತ ಕಡಿಮೆಯಾದರೆ ಮೋಟಾರ್ ಡ್ರೈ-ರನ್ ಆಗದಂತೆ ಸ್ವಯಂ ತಡೆ.',
    },
    {
      id: 'advisor',
      index: '04',
      title: 'AI ನೀರಾವರಿ ಸಲಹೆಗಾರ',
      summary:
        'ಮಣ್ಣಿನ ತೇವಾಂಶ, ಟ್ಯಾಂಕ್ ನೀರು ಮತ್ತು ಮಳೆ ಮುನ್ಸೂಚನೆ ಆಧರಿಸಿ ನೀರು ಹಾಯಿಸಬೇಕೇ ಬೇಡವೇ ಎಂದು ಸ್ಪಷ್ಟವಾಗಿ ಸರಳ ಕನ್ನಡದಲ್ಲಿ ತಿಳಿಸುತ್ತದೆ.',
      detail: 'ಯಾವುದೇ ಸೆನ್ಸರ್ ಅಂಕಿಅಂಶಗಳನ್ನು ಊಹಿಸುವುದಿಲ್ಲ; ನಿಜವಾದ ಡೇಟಾ ಮಾತ್ರ ಬಳಸುತ್ತದೆ.',
    },
    {
      id: 'pump',
      index: '05',
      title: 'ಸುರಕ್ಷಿತ ಪಂಪ್ ನಿಯಂತ್ರಣ',
      summary:
        'ನಿಗದಿತ ಸಮಯಕ್ಕೆ ಕೈಯಾರೆ ಅಥವಾ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪಂಪ್ ಸಿಮ್ಯುಲೇಷನ್ ನಡೆಸಿ, ಎಷ್ಟು ಲೀಟರ್ ನೀರು ಬಳಕೆಯಾಗಿದೆ ಎಂಬುದನ್ನು ದಾಖಲಿಸಿಕೊಳ್ಳಿ.',
      detail: 'ಪ್ರತಿ ನೀರಾವರಿ ಅವಧಿ, ನೀರಿನ ಪ್ರಮಾಣ ಮತ್ತು ತೇವಾಂಶದ ಬದಲಾವಣೆ ದಾಖಲಾಗುತ್ತದೆ.',
    },
  ],
};

export const SmartIrrigationSection: React.FC = () => {
  const { language } = useLanguage();
  const isKn = language === 'kn';
  const items = SUBSYSTEMS[language];
  const [activeSub, setActiveSub] = useState(items[0].id);
  const current = items.find((s) => s.id === activeSub) || items[0];

  return (
    <section className="bg-white border-y border-[#E2E9E0]">
      <div className="max-w-7xl mx-auto px-6 py-24 lg:py-28">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#2A6F3E] mb-3">
            {isKn ? 'ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ವ್ಯವಸ್ಥೆ' : 'Smart Irrigation System'}
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#112118] tracking-tight leading-[1.16] mb-4"
            style={{ textWrap: 'balance' }}
          >
            {isKn
              ? 'ಬೆಳೆಯ ಬೇರು ಭಾಗದ ಅಗತ್ಯಕ್ಕೆ ತಕ್ಕ ನಿಖರ ನೀರಾವರಿ.'
              : 'Precision water delivery built around root-zone science.'}
          </h2>
          <p className="text-base text-[#4A5B50] leading-relaxed">
            {isKn
              ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ, ಬೆಳೆ ಪ್ರಕಾರ, ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟ ಮತ್ತು ಪಂಪ್ ನಿಯಂತ್ರಣ ಹೇಗೆ ಒಂದಕ್ಕೊಂದು ಸಂಪರ್ಕಗೊಂಡಿವೆ ಎಂಬುದನ್ನು ನೋಡಿ.'
              : 'Explore how AgriSmart AI links soil sensing, crop thresholds, tank levels, and controlled pump scheduling into one cohesive field loop.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7"
          >
            <div className="rounded-xl overflow-hidden border border-[#DCE5DA] bg-[#F8FAF7]">
              <img
                src={SMART_ILLUSTRATION_IMG}
                alt={
                  isKn
                    ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಸೆನ್ಸರ್, ESP32 ನಿಯಂತ್ರಕ, ನೀರಿನ ಟ್ಯಾಂಕ್ ಮತ್ತು ಹನಿ ನೀರಾವರಿ ವಿನ್ಯಾಸ ಚಿತ್ರ'
                    : 'Architectural isometric illustration showing root-zone capacitive soil sensor, ESP32 controller, rainwater storage tank with level gauge, and drip irrigated crop beds'
                }
                referrerPolicy="no-referrer"
                className="w-full h-auto object-cover"
              />
              <div className="px-6 py-4 bg-white border-t border-[#E6EEE5] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5B50]">
                <span className="font-medium text-[#143D22]">
                  {isKn ? 'ಆಯ್ದ ಹಂತ:' : 'Active Stage:'} {current.index}. {current.title}
                </span>
                <span>{current.detail}</span>
              </div>
            </div>
          </motion.div>

          <div className="lg:col-span-5 space-y-2.5">
            {items.map((item) => {
              const isSelected = item.id === activeSub;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSub(item.id)}
                  className={`w-full text-left p-5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#F2F7F1] border-[#1E5631]'
                      : 'bg-white border-[#E5ECE4] hover:border-[#BDCEBA]'
                  }`}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs font-semibold text-[#2A6F3E] tabular-nums">
                      {item.index}
                    </span>
                    <div className="flex-1">
                      <h3 className="font-display text-base font-semibold text-[#112118]">
                        {item.title}
                      </h3>
                      {isSelected && (
                        <p className="text-sm text-[#4A5B50] leading-relaxed mt-2">
                          {item.summary}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// SECTION 8: Real-Time Field Monitoring Preview
// ============================================================================
export const FieldMonitoringPreviewSection: React.FC<{ onLaunchDemo: () => void }> = ({
  onLaunchDemo,
}) => {
  const { language } = useLanguage();
  const isKn = language === 'kn';
  const [sourceMode, setSourceMode] = useState<'DEMO' | 'HARDWARE_SPEC'>('DEMO');

  const metrics =
    sourceMode === 'DEMO'
      ? isKn
        ? {
            badge: 'ಅಭ್ಯಾಸ ಡೇಟಾ (ಸಿಮ್ಯುಲೇಷನ್)',
            plotTitle: 'ನಂಜನಗೂಡು ತಾಕು · ಭತ್ತ / ಟೊಮೆಟೊ (ಕೆಂಪು ಮಣ್ಣು)',
            moisture: '43.6%',
            moistureNote: '48% ಗುರಿಗಿಂತ ಕಡಿಮೆ · ನೀರು ಅಗತ್ಯ',
            temp: '25.8 °C',
            airTemp: 'ಗಾಳಿ ತಾಪಮಾನ 30.4 °C',
            humidity: '57%',
            rain: '18% ಮಳೆ ಸಾಧ್ಯತೆ',
            tank: '76%',
            tankNote: '5,000 ಲೀ ನಲ್ಲಿ 3,800 ಲೀ ಲಭ್ಯ',
            connectivity: 'ಸಿಮ್ಯುಲೇಟರ್ ಆನ್‌ಲೈನ್',
            connDetail: 'ಪ್ರತಿ 5 ಸೆಕೆಂಡ್ ನವೀಕರಣ',
            pump: 'ನಿಂತಿದೆ (ಸಿದ್ಧ)',
            pumpDetail: 'ಕೈಯಾರೆ / ಸ್ವಯಂ · 35 ಲೀ/ನಿ',
          }
        : {
            badge: 'DEMONSTRATION DATA (SIMULATED)',
            plotTitle: 'Mysuru North Plot · Tomato / Paddy (Red Soil)',
            moisture: '43.6%',
            moistureNote: 'Below 48% target · Irrigation advised',
            temp: '25.8 °C',
            airTemp: 'Air 30.4 °C',
            humidity: '57%',
            rain: '18% rain probability',
            tank: '76%',
            tankNote: '3,800 L of 5,000 L available',
            connectivity: 'Simulator Online',
            connDetail: '5s interval · Virtual Node',
            pump: 'Idle (Ready)',
            pumpDetail: 'Manual / Auto · 35 L/min',
          }
      : isKn
        ? {
            badge: 'ESP32 ಹಾರ್ಡ್‌ವೇರ್ ಮೋಡ್ (ಸಾಧನ ಸಂಪರ್ಕ ಅಗತ್ಯ)',
            plotTitle: 'ESP32 Wi-Fi ಹೊಲದ ಸೆನ್ಸರ್ ನೋಡ್',
            moisture: 'ಲೈವ್ %',
            moistureNote: 'ಮಣ್ಣಿನ ಸೆನ್ಸರ್ ಮೂಲಕ ನೇರ ಮಾಹಿತಿ',
            temp: 'ಲೈವ್ °C',
            airTemp: 'DHT22 / SHT31 ತಾಪಮಾನ ಸೆನ್ಸರ್',
            humidity: 'ಲೈವ್ %',
            rain: 'Open-Meteo ಮಳೆ ಮುನ್ಸೂಚನೆ',
            tank: 'ಲೈವ್ %',
            tankNote: 'ಟ್ಯಾಂಕ್ ಮಟ್ಟದ ಸೆನ್ಸರ್ ದೃಢೀಕರಣ',
            connectivity: 'Wi-Fi ಸಂಪರ್ಕ',
            connDetail: 'ಸಿಗ್ನಲ್ ಮತ್ತು ಹಾರ್ಟ್‌ಬೀಟ್ ಪರಿಶೀಲನೆ',
            pump: 'ಸುರಕ್ಷಿತ ನಿಯಂತ್ರಣ',
            pumpDetail: 'ಸರ್ವರ್ ಸುರಕ್ಷತಾ ಪರಿಶೀಲನೆ ಸಹಿತ',
          }
        : {
            badge: 'ESP32 HARDWARE MODE (REQUIRES PAIRED DEVICE)',
            plotTitle: 'ESP32 Wi-Fi Field Sensor Node',
            moisture: 'Live %',
            moistureNote: 'Capacitive probe via POST /api/iot/sensors',
            temp: 'Live °C',
            airTemp: 'DHT22 / SHT31 probe',
            humidity: 'Live %',
            rain: 'Open-Meteo forecast synced',
            tank: 'Live %',
            tankNote: 'Ultrasonic / float sensor verified',
            connectivity: 'Heartbeat Tracked',
            connDetail: 'Wi-Fi RSSI & stale-timeout guard',
            pump: 'Safety Validated',
            pumpDetail: 'Server-checked irrigation state',
          };

  const cards = [
    { icon: Droplets, label: isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ' : 'Soil Moisture', val: metrics.moisture, sub: metrics.moistureNote },
    { icon: Thermometer, label: isKn ? 'ತಾಪಮಾನ' : 'Temperature', val: metrics.temp, sub: metrics.airTemp },
    { icon: Wind, label: isKn ? 'ಗಾಳಿಯ ಆರ್ದ್ರತೆ' : 'Humidity', val: metrics.humidity, sub: metrics.rain },
    { icon: Gauge, label: isKn ? 'ನೀರಿನ ಮಟ್ಟ' : 'Water Level', val: metrics.tank, sub: metrics.tankNote },
    { icon: Wifi, label: isKn ? 'ಸೆನ್ಸರ್ ಸ್ಥಿತಿ' : 'Sensor Status', val: metrics.connectivity, sub: metrics.connDetail },
    { icon: Power, label: isKn ? 'ನೀರಾವರಿ' : 'Irrigation', val: metrics.pump, sub: metrics.pumpDetail },
  ];

  return (
    <section className="max-w-7xl mx-auto px-6 py-24 lg:py-28">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#2A6F3E] mb-3">
            {isKn ? 'ನೇರ ಹೊಲದ ಮೇಲ್ವಿಚಾರಣೆ' : 'Real-Time Field Monitoring'}
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold text-[#112118] tracking-tight leading-[1.16] mb-3"
            style={{ textWrap: 'balance' }}
          >
            {isKn
              ? 'ಪ್ರತಿ ಸೆನ್ಸರ್, ಟ್ಯಾಂಕ್ ಮತ್ತು ನೀರಾವರಿಯ ಸ್ಪಷ್ಟ ಮಾಹಿತಿ.'
              : 'Complete clarity across every sensor, tank, and valve.'}
          </h2>
          <p className="text-base text-[#4A5B50] leading-relaxed">
            {isKn
              ? 'ಅಭ್ಯಾಸಕ್ಕಾಗಿ ಬಳಸುವ ಸಿಮ್ಯುಲೇಷನ್ ಡೇಟಾ ಮತ್ತು ನಿಜವಾದ ESP32 ಹಾರ್ಡ್‌ವೇರ್ ಡೇಟಾವನ್ನು ಪ್ರತಿ ಪುಟದಲ್ಲೂ ಸ್ಪಷ್ಟವಾಗಿ ಬೇರ್ಪಡಿಸಿ ತೋರಿಸಲಾಗುತ್ತದೆ.'
              : 'Every dashboard screen explicitly separates demonstration simulation values from authenticated ESP32 hardware telemetry so farmers always know the exact data source.'}
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#E9EFE8] rounded-lg self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setSourceMode('DEMO')}
            className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              sourceMode === 'DEMO'
                ? 'bg-white text-[#143D22] shadow-xs'
                : 'text-[#4A5B50] hover:text-[#112118]'
            }`}
          >
            {isKn ? 'ಅಭ್ಯಾಸ ಡೇಟಾ (Demo)' : 'Demonstration Data'}
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('HARDWARE_SPEC')}
            className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              sourceMode === 'HARDWARE_SPEC'
                ? 'bg-white text-[#143D22] shadow-xs'
                : 'text-[#4A5B50] hover:text-[#112118]'
            }`}
          >
            {isKn ? 'ESP32 ಹಾರ್ಡ್‌ವೇರ್ ನೋಟ' : 'ESP32 Hardware View'}
          </button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5 }}
        className="bg-white border border-[#D8E2D6] rounded-xl overflow-hidden shadow-[0_18px_50px_-24px_rgba(17,45,28,0.16)]"
      >
        <div className="px-6 py-4 bg-[#F6F9F5] border-b border-[#E2E9E0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-semibold text-[#112118]">{metrics.plotTitle}</span>
            <span aria-hidden="true" className="text-[#94A599]">
              ·
            </span>
            <span
              className={`font-mono font-semibold ${
                sourceMode === 'DEMO' ? 'text-amber-800' : 'text-[#1E5631]'
              }`}
            >
              {metrics.badge}
            </span>
          </div>
          <button
            type="button"
            onClick={onLaunchDemo}
            className="text-xs font-semibold text-[#1E5631] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {isKn ? 'ಡೆಮೊ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ' : 'Open Interactive Monitor'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="p-5 rounded-xl bg-[#FAFBF9] border border-[#E6EEE5] flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-[#5E7064] mb-3">
                  <span className="text-xs font-medium">{card.label}</span>
                  <Icon className="w-4 h-4 text-[#1E5631]" />
                </div>
                <div className="font-mono text-2xl font-semibold text-[#112118] tabular-nums">
                  {card.val}
                </div>
                <p className="text-xs text-[#5E7064] mt-1.5">{card.sub}</p>
              </div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
};

// ============================================================================
// SECTION 9: AI Irrigation Advisor Showcase
// ============================================================================
const ADVISOR_SCENARIOS = [
  {
    id: 'irrigate',
    labelEn: 'Dry Soil (Sugarcane / Tomato)',
    labelKn: 'ಒಣ ಮಣ್ಣು (ಕಬ್ಬು / ಟೊಮೆಟೊ)',
    decisionEn: 'Irrigate Field Now (~16 min · 560 L)',
    decisionKn: 'ಈಗ ನೀರು ಹಾಯಿಸಿ (~16 ನಿಮಿಷ · 560 ಲೀ)',
    tone: 'text-[#143D22]',
    moisture: '41.2%',
    target: '48% – 72%',
    cropEn: 'Sugarcane / Tomato · Mysuru Red Soil',
    cropKn: 'ಕಬ್ಬು / ಟೊಮೆಟೊ · ಮೈಸೂರು ಕೆಂಪು ಮಣ್ಣು',
    rainEn: '12% (Low)',
    rainKn: '12% (ಕಡಿಮೆ)',
    tankEn: '78% (Safe)',
    tankKn: '78% (ಸುರಕ್ಷಿತ)',
    en: 'Root-zone moisture in your Mysuru plot has dipped below the 48% minimum threshold while rainfall probability stays low at 12%. A short 16-minute morning drip cycle restores optimal root moisture using an estimated 560 liters from your tank.',
    kn: 'ನಿಮ್ಮ ಮೈಸೂರು ತಾಕಿನಲ್ಲಿ ಮಣ್ಣಿನ ತೇವಾಂಶವು 48% ಗುರಿಗಿಂತ ಕಡಿಮೆಯಾಗಿದ್ದು, ಮಳೆಯ ಸಾಧ್ಯತೆ ಕೇವಲ 12% ಇದೆ. ಬೆಳಿಗ್ಗೆ 16 ನಿಮಿಷಗಳ ಹನಿ ನೀರಾವರಿ ನಡೆಸುವುದರಿಂದ ಸುಮಾರು 560 ಲೀಟರ್ ನೀರಿನಲ್ಲಿ ಬೆಳೆಗೆ ಸೂಕ್ತ ತೇವಾಂಶ ಸಿಗುತ್ತದೆ.',
  },
  {
    id: 'rain',
    labelEn: 'Incoming Rain (Ragi / Maize)',
    labelKn: 'ಮಳೆ ಮುನ್ಸೂಚನೆ (ರಾಗಿ / ಮೆಕ್ಕೆಜೋಳ)',
    decisionEn: 'Delay Irrigation — Rain Forecast',
    decisionKn: 'ನೀರಾವರಿ ಮುಂದೂಡಿ — ಮಳೆ ಬರುವ ಸಾಧ್ಯತೆ ಇದೆ',
    tone: 'text-sky-900',
    moisture: '44.5%',
    target: '48% – 72%',
    cropEn: 'Ragi / Maize · Mysuru Red Soil',
    cropKn: 'ರಾಗಿ / ಮೆಕ್ಕೆಜೋಳ · ಮೈಸೂರು ಕೆಂಪು ಮಣ್ಣು',
    rainEn: '76% (Expected)',
    rainKn: '76% (ಮಳೆ ಸಾಧ್ಯತೆ)',
    tankEn: '64% (Safe)',
    tankKn: '64% (ಸುರಕ್ಷಿತ)',
    en: 'Although moisture is slightly below target, Open-Meteo forecasts a 76% probability of rainfall within 12 hours. Pausing irrigation now saves water and electricity—recheck soil readings after the rain.',
    kn: 'ಮಣ್ಣಿನ ತೇವಾಂಶವು ಸ್ವಲ್ಪ ಕಡಿಮೆಯಿದ್ದರೂ, ಮುಂದಿನ 12 ಗಂಟೆಗಳಲ್ಲಿ 76% ಮಳೆಯಾಗುವ ಮುನ್ಸೂಚನೆ ಇದೆ. ಈಗ ನೀರಾವರಿ ಮುಂದೂಡುವುದರಿಂದ ನೀರು ಮತ್ತು ವಿದ್ಯುತ್ ಉಳಿತಾಯವಾಗುತ್ತದೆ.',
  },
  {
    id: 'tank',
    labelEn: 'Low Tank Protection (Coconut)',
    labelKn: 'ಟ್ಯಾಂಕ್ ನೀರು ಕಡಿಮೆ (ತೆಂಗು / ತರಕಾರಿ)',
    decisionEn: 'Hold — Dry-Run Tank Protection',
    decisionKn: 'ತಡೆಹಿಡಿಯಲಾಗಿದೆ — ಪಂಪ್ ಸುರಕ್ಷತೆಗಾಗಿ ಟ್ಯಾಂಕ್ ತುಂಬಿಸಿ',
    tone: 'text-red-800',
    moisture: '36.0%',
    target: '45% – 70%',
    cropEn: 'Coconut / Vegetables · Loamy Soil',
    cropKn: 'ತೆಂಗು / ತರಕಾರಿ · ಗೋಡು ಮಣ್ಣು',
    rainEn: '8% (Low)',
    rainKn: '8% (ಕಡಿಮೆ)',
    tankEn: '11% (Critical)',
    tankKn: '11% (ಅತಿ ಕಡಿಮೆ)',
    en: 'The plot needs water, but tank level has fallen to 11% (below the 15% safety threshold). Automatic pump start is locked to protect the motor from running dry until the storage tank is refilled.',
    kn: 'ಬೆಳೆಗೆ ನೀರಿನ ಅಗತ್ಯವಿದ್ದರೂ, ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟ 11% ಕ್ಕೆ ಇಳಿದಿದೆ (15% ಸುರಕ್ಷತಾ ಮಿತಿಗಿಂತ ಕಡಿಮೆ). ಮೋಟಾರ್ ಡ್ರೈ-ರನ್ ಆಗದಂತೆ ತಡೆಯಲು ಸ್ವಯಂಚಾಲಿತ ಪಂಪ್ ನಿಲ್ಲಿಸಲಾಗಿದೆ.',
  },
];

export const AiAdvisorShowcaseSection: React.FC = () => {
  const { language } = useLanguage();
  const isKn = language === 'kn';
  const [scenarioId, setScenarioId] = useState('irrigate');
  const [previewLang, setPreviewLang] = useState<'en' | 'kn'>(language);

  useEffect(() => {
    setPreviewLang(language);
  }, [language]);

  const scenario = ADVISOR_SCENARIOS.find((s) => s.id === scenarioId) || ADVISOR_SCENARIOS[0];

  const factors = isKn
    ? [
        'ಮಣ್ಣಿನ ತೇವಾಂಶ ಪ್ರಮಾಣ (%)',
        'ಬೆಳೆಯ ಪ್ರಕಾರ ಮತ್ತು ಹಂತ',
        'ಮಣ್ಣಿನ ವಿಧ (ಕೆಂಪು, ಕಪ್ಪು, ಗೋಡು)',
        'ಸ್ಥಳೀಯ ಹವಾಮಾನ ಮಾಹಿತಿ',
        'ಮಳೆ ಬರುವ ಸಾಧ್ಯತೆ',
        'ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟ',
      ]
    : [
        'Soil moisture percentage',
        'Crop type & growth stage',
        'Soil retention profile',
        'Local weather conditions',
        'Rainfall probability',
        'Tank water availability',
      ];

  return (
    <section className="bg-[#F4F7F3] border-y border-[#E2E9E0]">
      <div className="max-w-7xl mx-auto px-6 py-24 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#2A6F3E] mb-3">
              {isKn ? 'AI ಸಲಹೆಗಾರ ಮತ್ತು ಕೃಷಿ ಮಿತ್ರ' : 'AI Irrigation Advisor'}
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#112118] tracking-tight leading-[1.16] mb-5"
              style={{ textWrap: 'balance' }}
            >
              {isKn
                ? 'ನಿಮ್ಮ ಹೊಲವನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವ ಬುದ್ಧಿವಂತ ಸಲಹೆ.'
                : 'Intelligence that understands your field.'}
            </h2>
            <p className="text-base text-[#4A5B50] leading-relaxed mb-8">
              {isKn
                ? 'AgriSmart AI ಮೊದಲು ಆರು ಪ್ರಮುಖ ಅಂಶಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ನಿರ್ಧಾರ ತೆಗೆದುಕೊಳ್ಳುತ್ತದೆ, ನಂತರ ಕೃಷಿ ಮಿತ್ರ AI ಅದನ್ನು ರೈತರಿಗೆ ಸುಲಭವಾಗಿ ಅರ್ಥವಾಗುವ ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ವಿವರಿಸುತ್ತದೆ.'
                : 'AgriSmart AI verifies six field variables through deterministic agronomy rules before recommending water, and Krishi Mitra explains every decision clearly in Kannada or English.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-6 border-t border-[#D8E2D6] text-sm">
              {factors.map((factor) => (
                <div key={factor} className="flex items-center gap-2 text-[#1E3326]">
                  <CheckCircle2 className="w-4 h-4 text-[#2A6F3E] shrink-0" />
                  <span>{factor}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white border border-[#D8E2D6] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EBF0EA]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {ADVISOR_SCENARIOS.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setScenarioId(sc.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        scenarioId === sc.id
                          ? 'bg-[#1E5631] text-white'
                          : 'bg-[#F2F6F1] text-[#3B4C41] hover:bg-[#E4EDE2]'
                      }`}
                    >
                      {isKn ? sc.labelKn : sc.labelEn}
                    </button>
                  ))}
                </div>

                <div className="inline-flex p-0.5 bg-[#EFF3EE] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPreviewLang('kn')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      previewLang === 'kn' ? 'bg-white text-[#143D22] shadow-xs' : 'text-[#5E7064]'
                    }`}
                  >
                    ಕನ್ನಡ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('en')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      previewLang === 'en' ? 'bg-white text-[#143D22] shadow-xs' : 'text-[#5E7064]'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs text-[#5E7064] mb-1">
                  {previewLang === 'kn'
                    ? 'ಮಾದರಿ ಸಲಹೆ · ನಿಯಮ ಆಧಾರಿತ ನಿರ್ಧಾರ + AI ವಿವರಣೆ'
                    : 'Sample Decision Preview · Deterministic Rules + AI Explanation'}
                </p>
                <h3 className={`font-display text-xl font-semibold ${scenario.tone}`}>
                  {previewLang === 'kn' ? scenario.decisionKn : scenario.decisionEn}
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-lg bg-[#F7FAF6] border border-[#E6EEE5] text-xs font-mono tabular-nums">
                <div>
                  <span className="font-sans text-[#5E7064] block">
                    {previewLang === 'kn' ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ' : 'Soil Moisture'}
                  </span>
                  <strong className="text-[#112118]">{scenario.moisture}</strong>
                </div>
                <div>
                  <span className="font-sans text-[#5E7064] block">
                    {previewLang === 'kn' ? 'ಗುರಿ ಮಿತಿ' : 'Target'}
                  </span>
                  <strong className="text-[#112118]">{scenario.target}</strong>
                </div>
                <div>
                  <span className="font-sans text-[#5E7064] block">
                    {previewLang === 'kn' ? 'ಮಳೆ ಸಾಧ್ಯತೆ' : 'Rain Chance'}
                  </span>
                  <strong className="text-[#112118]">
                    {previewLang === 'kn' ? scenario.rainKn : scenario.rainEn}
                  </strong>
                </div>
                <div>
                  <span className="font-sans text-[#5E7064] block">
                    {previewLang === 'kn' ? 'ನೀರಿನ ಮಟ್ಟ' : 'Water Level'}
                  </span>
                  <strong className="text-[#112118]">
                    {previewLang === 'kn' ? scenario.tankKn : scenario.tankEn}
                  </strong>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-[#EEF6F0] border border-[#CFE3D2]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E5631] mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {previewLang === 'kn'
                      ? `ಕೃಷಿ ಮಿತ್ರ ವಿವರಣೆ (ಕನ್ನಡ) · ${scenario.cropKn}`
                      : `Krishi Mitra Explanation (English) · ${scenario.cropEn}`}
                  </span>
                </div>
                <p className="text-sm text-[#142019] leading-relaxed">
                  {previewLang === 'kn' ? scenario.kn : scenario.en}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// SECTION 12: Application Dashboard Preview (Tabbed Real Charts)
// ============================================================================
const PREVIEW_MOISTURE_SERIES = [
  { t: '06:00', moisture: 58, temp: 22 },
  { t: '09:00', moisture: 54, temp: 25 },
  { t: '12:00', moisture: 49, temp: 29 },
  { t: '15:00', moisture: 44, temp: 31 },
  { t: '18:00', moisture: 59, temp: 26 },
  { t: '21:00', moisture: 56, temp: 24 },
];

const PREVIEW_WATER_SERIES_EN = [
  { day: 'Mon', baseline: 1400, used: 920 },
  { day: 'Tue', baseline: 1400, used: 740 },
  { day: 'Wed', baseline: 1400, used: 0 },
  { day: 'Thu', baseline: 1400, used: 810 },
  { day: 'Fri', baseline: 1400, used: 680 },
  { day: 'Sat', baseline: 1400, used: 560 },
  { day: 'Sun', baseline: 1400, used: 790 },
];

const PREVIEW_WATER_SERIES_KN = [
  { day: 'ಸೋಮ', baseline: 1400, used: 920 },
  { day: 'ಮಂಗಳ', baseline: 1400, used: 740 },
  { day: 'ಬುಧ', baseline: 1400, used: 0 },
  { day: 'ಗುರು', baseline: 1400, used: 810 },
  { day: 'ಶುಕ್ರ', baseline: 1400, used: 680 },
  { day: 'ಶನಿ', baseline: 1400, used: 560 },
  { day: 'ಭಾನು', baseline: 1400, used: 790 },
];

export const ApplicationPreviewSection: React.FC<{
  onGetStarted: () => void;
  onEnterDemo: () => void;
}> = ({ onGetStarted, onEnterDemo }) => {
  const { language } = useLanguage();
  const isKn = language === 'kn';
  const [tab, setTab] = useState<'dashboard' | 'sensors' | 'analytics' | 'advisor'>('dashboard');

  const tabs = [
    { id: 'dashboard', label: isKn ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' : 'Farm Dashboard' },
    { id: 'sensors', label: isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ' : 'Sensor Monitoring' },
    { id: 'analytics', label: isKn ? 'ನೀರಿನ ಬಳಕೆ' : 'Irrigation Analytics' },
    { id: 'advisor', label: isKn ? 'AI ಸಲಹೆಗಾರ' : 'AI Recommendations' },
  ] as const;

  const activeTabLabel = tabs.find((x) => x.id === tab)?.label || tab;

  return (
    <section className="max-w-7xl mx-auto px-6 py-24 lg:py-28">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#2A6F3E] mb-3">
            {isKn ? 'ಅಪ್ಲಿಕೇಶನ್ ಮುನ್ನೋಟ' : 'Application Preview'}
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold text-[#112118] tracking-tight leading-[1.16] mb-3"
            style={{ textWrap: 'balance' }}
          >
            {isKn
              ? 'AgriSmart AI ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಒಳನೋಟ.'
              : 'Inside the AgriSmart AI farmer workspace.'}
          </h2>
          <p className="text-base text-[#4A5B50] leading-relaxed">
            {isKn
              ? 'ಲಾಗಿನ್ ಆದ ನಂತರ ಅಥವಾ ಡೆಮೊ ಮೋಡ್ ತೆರೆದಾಗ ಲಭ್ಯವಿರುವ ಮೈಸೂರು ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್, ಚಾರ್ಟ್‌ಗಳು ಮತ್ತು ಕೃಷಿ ಮಿತ್ರ ಸಹಾಯಕವನ್ನು ಇಲ್ಲಿ ನೋಡಿ.'
              : 'Preview the live modules available once you sign in or open the Demo Sandbox — backed by Firebase Authentication, Cloud Firestore, Open-Meteo, and Krishi Mitra AI.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#E9EFE8] rounded-lg self-start">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#143D22] shadow-xs'
                  : 'text-[#4A5B50] hover:text-[#112118]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#D8E2D6] rounded-xl overflow-hidden shadow-[0_24px_60px_-28px_rgba(17,45,28,0.18)]">
        <div className="px-5 py-3.5 bg-[#122C1C] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-display font-semibold text-white">
              {isKn ? 'AgriSmart AI ರೈತ ವೇದಿಕೆ' : 'AgriSmart AI Workspace'}
            </span>
            <span className="text-[#8ED095]">/</span>
            <span className="text-[#CBE7D0]">{activeTabLabel}</span>
          </div>
          <span className="text-[11px] font-mono text-[#B7E1BE]">
            {isKn ? 'ಮುನ್ನೋಟ · ಅಭ್ಯಾಸ ಡೇಟಾ' : 'PREVIEW · DEMONSTRATION DATA'}
          </span>
        </div>

        <div className="p-6 sm:p-8 bg-[#FAFBF9]">
          {tab === 'dashboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-4">
                <div className="p-5 bg-white border border-[#E2E9E0] rounded-xl">
                  <p className="text-xs text-[#5E7064]">{isKn ? 'ಆಯ್ದ ತಾಕು' : 'Active Plot'}</p>
                  <p className="font-display text-lg font-semibold text-[#112118] mt-0.5">
                    {isKn ? 'ಕಾವೇರಿ ಹನಿ ತಾಕು · ಭತ್ತ / ಟೊಮೆಟೊ' : 'Kaveri Drip Plot · Paddy / Tomato'}
                  </p>
                  <p className="text-xs text-[#2A6F3E] mt-1">
                    {isKn ? 'ಕೆಂಪು ಮಣ್ಣು · ಬೆಳವಣಿಗೆ ಹಂತ' : 'Red Soil · Vegetative Stage'}
                  </p>
                </div>
                <div className="p-5 bg-white border border-[#E2E9E0] rounded-xl grid grid-cols-2 gap-4 font-mono tabular-nums">
                  <div>
                    <span className="font-sans text-xs text-[#5E7064] block">
                      {isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ' : 'Soil Moisture'}
                    </span>
                    <span className="text-xl font-semibold text-[#112118]">56.2%</span>
                  </div>
                  <div>
                    <span className="font-sans text-xs text-[#5E7064] block">
                      {isKn ? 'ನೀರಿನ ಮಟ್ಟ' : 'Water Level'}
                    </span>
                    <span className="text-xl font-semibold text-[#112118]">78%</span>
                  </div>
                  <div>
                    <span className="font-sans text-xs text-[#5E7064] block">
                      {isKn ? 'ತಾಪಮಾನ' : 'Temperature'}
                    </span>
                    <span className="text-xl font-semibold text-[#112118]">29.4°C</span>
                  </div>
                  <div>
                    <span className="font-sans text-xs text-[#5E7064] block">
                      {isKn ? 'ನೀರಾವರಿ' : 'Irrigation'}
                    </span>
                    <span className="text-base font-semibold text-[#1E5631] font-sans">
                      {isKn ? 'ನಿಂತಿದೆ' : 'Idle'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-8 p-5 bg-white border border-[#E2E9E0] rounded-xl">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-display text-sm font-semibold text-[#112118]">
                    {isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶದ ಬದಲಾವಣೆ (ಮಾದರಿ ತಾಕು)' : 'Soil Moisture Trend (Demo Plot)'}
                  </p>
                  <span className="text-xs text-[#5E7064] font-mono">
                    {isKn ? 'ಗುರಿ 48–72%' : 'Target 48–72%'}
                  </span>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={PREVIEW_MOISTURE_SERIES}
                      margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
                      <XAxis dataKey="t" tick={{ fontSize: 11, fill: '#5E7064' }} />
                      <YAxis domain={[20, 90]} tick={{ fontSize: 11, fill: '#5E7064' }} unit="%" />
                      <Tooltip />
                      <ReferenceLine y={48} stroke="#D97706" strokeDasharray="4 4" />
                      <Area
                        type="monotone"
                        dataKey="moisture"
                        name={isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ (%)' : 'Soil Moisture (%)'}
                        stroke="#1E5631"
                        strokeWidth={2.5}
                        fill="#4CA64F"
                        fillOpacity={0.18}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {tab === 'sensors' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 bg-white border border-[#E2E9E0] rounded-xl space-y-2">
                <Cpu className="w-5 h-5 text-[#1E5631]" />
                <h4 className="font-display text-base font-semibold text-[#112118]">
                  {isKn ? 'ಮೂರು ಕಾರ್ಯಾಚರಣೆ ಮೋಡ್‌ಗಳು' : 'Three Operating Modes'}
                </h4>
                <p className="text-xs text-[#4A5B50] leading-relaxed">
                  {isKn
                    ? 'ಸಿಮ್ಯುಲೇಷನ್ ಮೋಡ್, ESP32 ಹಾರ್ಡ್‌ವೇರ್ ಮೋಡ್ ಮತ್ತು ಹೈಬ್ರಿಡ್ ಮೋಡ್ ನಡುವೆ ಸುಲಭವಾಗಿ ಬದಲಾಯಿಸಬಹುದು.'
                    : 'Switch cleanly between Simulation Mode, Hardware Mode (ESP32 only), and Hybrid Mode with explicit source labels on every reading.'}
                </p>
              </div>
              <div className="p-5 bg-white border border-[#E2E9E0] rounded-xl space-y-2">
                <ShieldCheck className="w-5 h-5 text-[#1E5631]" />
                <h4 className="font-display text-base font-semibold text-[#112118]">
                  {isKn ? 'ಸೆನ್ಸರ್ ದೋಷ ಪತ್ತೆ' : 'Fault vs Zero Distinction'}
                </h4>
                <p className="text-xs text-[#4A5B50] leading-relaxed">
                  {isKn
                    ? 'ಸೆನ್ಸರ್ ಕಡಿತಗೊಂಡಾಗ ಅಥವಾ ತಪ್ಪು ಅಂಕಿ ಬಂದಾಗ ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ನಿಲ್ಲಿಸುತ್ತದೆ.'
                    : 'Backend validation separates real dry-soil 0% readings from disconnected probes, rejecting out-of-range or stale timestamps.'}
                </p>
              </div>
              <div className="p-5 bg-white border border-[#E2E9E0] rounded-xl space-y-2">
                <CloudRain className="w-5 h-5 text-[#1E5631]" />
                <h4 className="font-display text-base font-semibold text-[#112118]">
                  {isKn ? 'ಸರಳ ಹೊಲದ ಸಿಮ್ಯುಲೇಟರ್' : 'Interactive Field Simulator'}
                </h4>
                <p className="text-xs text-[#4A5B50] leading-relaxed">
                  {isKn
                    ? 'ಹಾರ್ಡ್‌ವೇರ್ ಇಲ್ಲದೆಯೇ ಒಣ ಮಣ್ಣು, ಟ್ಯಾಂಕ್ ನೀರು ಕಡಿಮೆ ಮತ್ತು ಪಂಪ್ ನಿಯಂತ್ರಣವನ್ನು ಫೋನ್‌ನಲ್ಲಿ ಅಭ್ಯಾಸ ಮಾಡಿ.'
                    : 'Test dry-soil alerts, low-tank cutoffs, simulation speed, and sensor disconnect workflows directly in the browser without hardware.'}
                </p>
              </div>
            </div>
          )}

          {tab === 'analytics' && (
            <div className="p-5 bg-white border border-[#E2E9E0] rounded-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <p className="font-display text-sm font-semibold text-[#112118]">
                    {isKn
                      ? 'ವಾರದ ನೀರಿನ ಬಳಕೆ ಮತ್ತು ಸಾಮಾನ್ಯ ಬಳಕೆಯ ಹೋಲಿಕೆ (ಲೀಟರ್)'
                      : 'Weekly Simulated Usage vs Configurable Farm Baseline (Liters)'}
                  </p>
                  <p className="text-xs text-[#5E7064]">
                    {isKn
                      ? 'ಬುಧವಾರ ಮಳೆ ಮುನ್ಸೂಚನೆ ಇದ್ದ ಕಾರಣ ನೀರಾವರಿ ಮುಂದೂಡಲಾಗಿದೆ (ಮಾದರಿ)'
                      : 'Wednesday irrigation skipped automatically due to forecast rain (Sample Demo)'}
                  </p>
                </div>
              </div>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={isKn ? PREVIEW_WATER_SERIES_KN : PREVIEW_WATER_SERIES_EN}
                    margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE7" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#5E7064' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#5E7064' }} />
                    <Tooltip />
                    <Bar
                      dataKey="baseline"
                      name={isKn ? 'ಸಾಮಾನ್ಯ ಮಿತಿ (ಲೀ)' : 'Configured Baseline (L)'}
                      fill="#D7E2D5"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="used"
                      name={isKn ? 'ಬಳಸಿದ ನೀರು (ಲೀ)' : 'Simulated Used (L)'}
                      fill="#1E5631"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {tab === 'advisor' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 bg-white border border-[#E2E9E0] rounded-xl space-y-2">
                <p className="text-xs font-semibold text-[#1E5631]">
                  {isKn ? 'ನಿಯಮ ಆಧಾರಿತ ನೀರಾವರಿ ಎಂಜಿನ್' : 'Deterministic Rule Engine'}
                </p>
                <p className="font-display text-base font-semibold text-[#112118]">
                  {isKn
                    ? 'ಪಾರದರ್ಶಕ ಮತ್ತು ನಂಬಿಕಸ್ತ ನೀರಾವರಿ ನಿರ್ಧಾರಗಳು'
                    : 'Transparent, Auditable Irrigation Decisions'}
                </p>
                <p className="text-xs text-[#4A5B50] leading-relaxed">
                  {isKn
                    ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ, ಬೆಳೆಯ ಹಂತ, ಟ್ಯಾಂಕ್ ಸುರಕ್ಷತೆ ಮತ್ತು ಮಳೆ ಮುನ್ಸೂಚನೆ ಪರಿಶೀಲಿಸಿ ಎಷ್ಟು ನಿಮಿಷ ನೀರು ಹಾಯಿಸಬೇಕು ಎಂದು ತಿಳಿಸುತ್ತದೆ.'
                    : 'Computes exact moisture deficit, crop growth stage multiplier, tank safety interlock, and rain hold window before recommending duration or volume.'}
                </p>
              </div>
              <div className="p-5 bg-[#EEF6F0] border border-[#CFE3D2] rounded-xl space-y-2">
                <p className="text-xs font-semibold text-[#1E5631]">
                  {isKn ? 'ಕೃಷಿ ಮಿತ್ರ | Krishi Mitra AI' : 'Krishi Mitra | ಕೃಷಿ ಮಿತ್ರ AI'}
                </p>
                <p className="font-display text-base font-semibold text-[#112118]">
                  {isKn ? 'ಸರಳ ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ರೈತ ಮಾರ್ಗದರ್ಶನ' : 'Kannada & English Farmer Guidance'}
                </p>
                <p className="text-xs text-[#2B4234] leading-relaxed">
                  {isKn
                    ? '“ನನ್ನ ಹೊಲದಲ್ಲಿ ನೀರಿನ ಅವಶ್ಯಕತೆ ಇದೆಯೇ?” ಎಂದು ಕನ್ನಡದಲ್ಲೇ ಕೇಳಿ, ನಿಮ್ಮ ಹೊಲದ ನಿಜವಾದ ಸೆನ್ಸರ್ ಆಧಾರಿತ ಉತ್ತರ ಪಡೆಯಿರಿ.'
                    : 'Ask questions in Kannada or English and receive grounded answers using only your actual field sensor readings and crop setup.'}
                </p>
              </div>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-[#E2E9E0] flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#5E7064]">
              {isKn
                ? 'ನಿಮ್ಮ ಹೊಲದೊಂದಿಗೆ ಅಥವಾ ಡೆಮೊ ಮೋಡ್‌ನಲ್ಲಿ AgriSmart AI ಅನ್ನು ಈಗಲೇ ಪ್ರಯತ್ನಿಸಿ.'
                : 'Ready to try the real interactive platform with your own plots or Demo Sandbox?'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onEnterDemo}
                className="px-4 py-2 rounded-lg border border-[#CED9CC] bg-white text-xs font-semibold text-[#143D22] hover:bg-[#F2F6F1] cursor-pointer"
              >
                {isKn ? 'ಡೆಮೊ ಮೋಡ್ ತೆರೆಯಿರಿ' : 'Launch Demo Sandbox'}
              </button>
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E5631] text-white text-xs font-semibold hover:bg-[#143D22] cursor-pointer"
              >
                {isKn ? 'ರೈತ ಖಾತೆ ಪ್ರಾರಂಭಿಸಿ' : 'Create Farmer Account'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
