import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  Cloud,
  Cpu,
  Droplets,
  Gauge,
  Globe,
  Layers,
  LayoutDashboard,
  Menu,
  Radio,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sprout,
  Wifi,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../data/translations';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import {
  AiAdvisorShowcaseSection,
  ApplicationPreviewSection,
  FieldMonitoringPreviewSection,
  SmartIrrigationSection,
} from './landing/LandingInteractivePreviews';
import { AnimatedCountUp } from './FarmingAnimations';

interface LandingPageProps {
  onLogin: () => void;
  onGetStarted: () => void;
  onEnterDemo: () => void;
}

const HERO_IMG = '/src/assets/images/hero_precision_irrigation_1797250948594.jpg';
const PROBLEM_DRY_IMG = '/src/assets/images/problem_dry_farmland_1797250950054.jpg';
const TERRACED_FARM_IMG = '/src/assets/images/hero_smart_farm_1797249181247.jpg';
const IOT_SENSOR_IMG = '/src/assets/images/iot_esp32_field_1797249180657.jpg';
const FARMER_TABLET_IMG = '/src/assets/images/farmer_tablet_field_1797249184113.jpg';
const WATER_CTA_IMG = '/src/assets/images/water_conservation_farm_1797249181952.jpg';

export const LandingPage: React.FC<LandingPageProps> = ({
  onLogin,
  onGetStarted,
  onEnterDemo,
}) => {
  const { language, setLanguage } = useLanguage();
  const isKn = language === 'kn';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const tickerItems = isKn
    ? ['ಲೈವ್ ಸೆನ್ಸರ್‌ಗಳು', 'AI ಸಲಹೆ', 'ನೀರಿನ ಉಳಿತಾಯ', 'ಹವಾಮಾನ ಎಚ್ಚರಿಕೆಗಳು']
    : ['Live sensors', 'AI advice', 'Water saving', 'Weather alerts'];

  const platformStats = isKn
    ? [
        { value: 10, suffix: '', label: 'ಬೆಂಬಲಿತ ಬೆಳೆಗಳು' },
        { value: 6, suffix: '', label: 'ಮಣ್ಣಿನ ವಿಧಗಳು' },
        { value: 15, suffix: '%', label: 'ಟ್ಯಾಂಕ್ ಸುರಕ್ಷತಾ ಮಿತಿ' },
        { value: 3, suffix: '', label: 'ಕಾರ್ಯಾಚರಣೆ ಮೋಡ್‌ಗಳು' },
      ]
    : [
        { value: 10, suffix: '', label: 'Crop profiles' },
        { value: 6, suffix: '', label: 'Soil types' },
        { value: 15, suffix: '%', label: 'Tank safety cutoff' },
        { value: 3, suffix: '', label: 'Operating modes' },
      ];

  const navLinks = [
    { label: t(language, 'nav_home'), href: '#home' },
    { label: t(language, 'nav_technology'), href: '#technology' },
    { label: t(language, 'nav_solutions'), href: '#solutions' },
    { label: t(language, 'nav_how_it_works'), href: '#how-it-works' },
    { label: t(language, 'nav_about'), href: '#about' },
  ];

  const impactPillars = isKn
    ? [
        {
          icon: Droplets,
          title: 'ನೇರ ಮಣ್ಣಿನ ತೇವಾಂಶ ಮೇಲ್ವಿಚಾರಣೆ',
          detail: 'ಪ್ರತಿ ಬೆಳೆ ತಾಕಿನ ಮಣ್ಣಿನ ತೇವಾಂಶ, ತಾಪಮಾನ, ಗಾಳಿಯ ಆರ್ದ್ರತೆ ಮತ್ತು ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟವನ್ನು ಕ್ಷಣಕ್ಷಣಕ್ಕೂ ನೋಡಿ.',
        },
        {
          icon: Sparkles,
          title: 'ಬುದ್ಧಿವಂತ AI ನೀರಾವರಿ ಸಲಹೆ',
          detail: 'ಭತ್ತ, ರಾಗಿ, ಕಬ್ಬು, ತೆಂಗು ಮತ್ತು ತರಕಾರಿ ಬೆಳೆಗಳಿಗೆ ಮಳೆ ಮುನ್ಸೂಚನೆ ಆಧರಿಸಿದ ಸ್ಪಷ್ಟ ಕನ್ನಡ ಸಲಹೆ.',
        },
        {
          icon: Cpu,
          title: 'ಸಂಪರ್ಕಿತ ESP32 ಹೊಲದ ಸಾಧನಗಳು',
          detail: 'ESP32 Wi-Fi ಸೆನ್ಸರ್‌ಗಳನ್ನು ಸುಲಭವಾಗಿ ಜೋಡಿಸಿ, ಅಥವಾ ಹಾರ್ಡ್‌ವೇರ್ ಇಲ್ಲದೆಯೇ ಸಿಮ್ಯುಲೇಷನ್ ಮೋಡ್ ಬಳಸಿ.',
        },
        {
          icon: BarChart3,
          title: 'ದತ್ತಾಂಶ ಆಧಾರಿತ ನೀರಿನ ನಿರ್ವಹಣೆ',
          detail: 'ದಿನದ ಮತ್ತು ವಾರದ ನೀರಿನ ಬಳಕೆಯನ್ನು ಲೀಟರ್‌ಗಳಲ್ಲಿ ದಾಖಲಿಸಿ ಅನಗತ್ಯ ನೀರಿನ ವ್ಯರ್ಥ ತಡೆಯಿರಿ.',
        },
      ]
    : [
        {
          icon: Droplets,
          title: 'Real-Time Soil Monitoring',
          detail: 'Continuous visibility into root-zone moisture, soil temperature, air humidity, and storage tank levels across each plot.',
        },
        {
          icon: Sparkles,
          title: 'Intelligent Irrigation Recommendations',
          detail: 'Crop-specific moisture targets for Paddy, Ragi, Sugarcane, Coconut, and Vegetables combined with live weather forecasts.',
        },
        {
          icon: Cpu,
          title: 'Connected Farm Devices',
          detail: 'Built for ESP32 Wi-Fi microcontrollers with authenticated HTTPS ingestion alongside a full browser simulator.',
        },
        {
          icon: BarChart3,
          title: 'Data-Driven Water Management',
          detail: 'Track every irrigation cycle, monitor daily consumption in liters, and compare against configurable farm baselines.',
        },
      ];

  const problemPoints = isKn
    ? [
        {
          num: '01',
          title: 'ಅನಗತ್ಯ ನೀರಿನ ಬಳಕೆ',
          desc: 'ಮಣ್ಣಿನಲ್ಲಿ ಈಗಾಗಲೇ ತೇವಾಂಶ ಇದ್ದರೂ ಸಮಯದ ಆಧಾರದಲ್ಲಿ ನೀರು ಹಾಯಿಸುವುದರಿಂದ ಬೋರ್‌ವೆಲ್ ಮತ್ತು ಟ್ಯಾಂಕ್ ನೀರು ವ್ಯರ್ಥವಾಗುತ್ತದೆ.',
        },
        {
          num: '02',
          title: 'ಸಾಂಪ್ರದಾಯಿಕ ನೀರಾವರಿಯ ಸವಾಲುಗಳು',
          desc: 'ಮೇಲ್ಮೈ ಮಣ್ಣು ಮಾತ್ರ ನೋಡಿ ನಿರ್ಧಾರ ತೆಗೆದುಕೊಂಡರೆ ಬೇರು ಭಾಗದ ಒಣಗುವಿಕೆ ಅಥವಾ ಹೆಚ್ಚು ನೀರಿನ ಸಮಸ್ಯೆ ತಿಳಿಯುವುದಿಲ್ಲ.',
        },
        {
          num: '03',
          title: 'ಅನಿಶ್ಚಿತ ಹವಾಮಾನ ಮತ್ತು ಮಳೆ',
          desc: 'ಹಠಾತ್ ಬಿಸಿಲು ಅಥವಾ ಮಳೆಯ ಬದಲಾವಣೆಗೆ ತಕ್ಕಂತೆ ನೀರಾವರಿ ಸಮಯವನ್ನು ಹೊಂದಿಸುವುದು ಕಷ್ಟವಾಗುತ್ತದೆ.',
        },
        {
          num: '04',
          title: 'ನೇರ ಮಣ್ಣಿನ ಮಾಹಿತಿಯ ಕೊರತೆ',
          desc: 'ಮೈಸೂರು ಭಾಗದ ಸಣ್ಣ ರೈತರಿಗೆ ಕೈಗೆಟುಕುವ ದರದಲ್ಲಿ ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ಟ್ಯಾಂಕ್ ಮಟ್ಟ ತಿಳಿಯುವ ವ್ಯವಸ್ಥೆ ಸುಲಭವಾಗಿ ಸಿಗುವುದಿಲ್ಲ.',
        },
        {
          num: '05',
          title: 'ಹಲವು ತಾಕುಗಳ ನೀರಾವರಿ ನಿರ್ವಹಣೆ',
          desc: 'ವಿವಿಧ ಬೆಳೆಗಳು, ಪಂಪ್ ಸಮಯ ಮತ್ತು ಮೋಟಾರ್ ಸುರಕ್ಷತೆಯನ್ನು ಪ್ರತಿದಿನ ಕೈಯಾರೆ ನಿಭಾಯಿಸುವುದು ಶ್ರಮದಾಯಕ.',
        },
      ]
    : [
        {
          num: '01',
          title: 'Unnecessary Water Consumption',
          desc: 'Fixed-schedule watering often irrigates plots that still hold adequate subsurface moisture, draining borewells and farm tanks.',
        },
        {
          num: '02',
          title: 'Traditional Irrigation Challenges',
          desc: 'Manual visual checks only inspect surface topsoil and miss dry stress or over-saturation deeper in the active root zone.',
        },
        {
          num: '03',
          title: 'Unpredictable Weather',
          desc: 'Sudden heat spikes or unannounced rainfall make static irrigation timetables inefficient and difficult to adjust in time.',
        },
        {
          num: '04',
          title: 'Lack of Real-Time Soil Information',
          desc: 'Smallholders rarely have affordable, clear visibility into moisture trends, tank reserves, or soil retention differences per crop.',
        },
        {
          num: '05',
          title: 'Difficulty Managing Irrigation',
          desc: 'Coordinating multiple plots, pump runtimes, and water tank safety cutoffs manually demands constant trips to the field.',
        },
      ];

  const solutionPillars = isKn
    ? [
        {
          step: '01',
          name: 'ಅಳೆಯಿರಿ (Sense)',
          subtitle: 'ಹೊಲದ ನೇರ ಸೆನ್ಸರ್ ಮಾಹಿತಿ',
          description:
            'ಹೊಲದಲ್ಲಿ ಅಳವಡಿಸಿದ IoT ಸೆನ್ಸರ್‌ಗಳು ಮಣ್ಣಿನ ತೇವಾಂಶ, ತಾಪಮಾನ, ಗಾಳಿಯ ಆರ್ದ್ರತೆ ಮತ್ತು ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟವನ್ನು ನಿರಂತರವಾಗಿ ಅಳೆಯುತ್ತವೆ.',
          icon: Radio,
        },
        {
          step: '02',
          name: 'ವಿಶ್ಲೇಷಿಸಿ (Think)',
          subtitle: 'ಬೆಳೆ ನಿಯಮ + ಕೃಷಿ ಮಿತ್ರ AI ವಿವರಣೆ',
          description:
            'ಸೆನ್ಸರ್ ಡೇಟಾ, ಬೆಳೆಯ ಅಗತ್ಯ (ಭತ್ತ, ರಾಗಿ, ಕಬ್ಬು, ತೆಂಗು), ಮಣ್ಣಿನ ವಿಧ ಮತ್ತು ಮಳೆ ಮುನ್ಸೂಚನೆಯನ್ನು ವಿಶ್ಲೇಷಿಸಿ ಸರಳ ಕನ್ನಡದಲ್ಲಿ ಸಲಹೆ ನೀಡುತ್ತದೆ.',
          icon: Brain,
        },
        {
          step: '03',
          name: 'ಕ್ರಮ ಕೈಗೊಳ್ಳಿ (Act)',
          subtitle: 'ಸುರಕ್ಷಿತ ಮತ್ತು ನಿಯಂತ್ರಿತ ನೀರಾವರಿ',
          description:
            'ಕೈಯಾರೆ ಅಥವಾ ಸ್ವಯಂಚಾಲಿತ ಪಂಪ್ ನಿಯಂತ್ರಣ, ಟೈಮರ್ ಮತ್ತು 15% ಕಡಿಮೆ ನೀರಿನ ಸುರಕ್ಷತಾ ಲಾಕ್‌ನೊಂದಿಗೆ ಪ್ರತಿ ಹನಿಯನ್ನೂ ಉಳಿಸಿ.',
          icon: Gauge,
        },
      ]
    : [
        {
          step: '01',
          name: 'Sense',
          subtitle: 'Field-Level Environmental Telemetry',
          description:
            'Physical IoT sensors monitor soil moisture, temperature, humidity, and water availability directly at the plot, backed by range validation and fault detection.',
          icon: Radio,
        },
        {
          step: '02',
          name: 'Think',
          subtitle: 'Deterministic Agronomy + Krishi Mitra AI',
          description:
            'The irrigation decision engine analyses sensor readings, crop requirements, soil type, rain probability, and tank reserves—while Krishi Mitra explains each decision in Kannada or English.',
          icon: Brain,
        },
        {
          step: '03',
          name: 'Act',
          subtitle: 'Controlled, Safe Water Delivery',
          description:
            'Operate manual or automatic pump cycles with countdown timers, flow-rate water volume logging, and automatic dry-run protection whenever tank levels drop too low.',
          icon: Gauge,
        },
      ];

  const platformBlocks = isKn
    ? [
        {
          icon: Radio,
          title: 'IoT ಸೆನ್ಸರ್ ಜಾಲ',
          summary:
            'ಮಣ್ಣಿನ ತೇವಾಂಶ, DHT22/SHT31 ತಾಪಮಾನ-ಆರ್ದ್ರತೆ ಮತ್ತು ಟ್ಯಾಂಕ್ ಮಟ್ಟದ ಸೆನ್ಸರ್‌ಗಳಿಗೆ ನಿಖರ ಬೆಂಬಲ.',
          points: ['ಸೆನ್ಸರ್ ದೋಷದ ಸ್ವಯಂ ಪತ್ತೆ', 'ಹಳೆಯ ಡೇಟಾ ತಡೆ ಸುರಕ್ಷತೆ', 'ಬ್ರೌಸರ್ ಸಿಮ್ಯುಲೇಟರ್ ಲಭ್ಯ'],
        },
        {
          icon: Sparkles,
          title: 'AI ಬುದ್ಧಿವಂತಿಕೆ (ಕೃಷಿ ಮಿತ್ರ)',
          summary:
            'ಬೆಳೆ-ಮಣ್ಣಿನ ನಿಯಮಗಳ ಆಧಾರದ ಮೇಲೆ ನೀರಾವರಿ ನಿರ್ಧಾರ ಮತ್ತು ಕೃಷಿ ಮಿತ್ರ AI ಮೂಲಕ ಸರಳ ಕನ್ನಡ ಉತ್ತರಗಳು.',
          points: ['ಮಳೆ ಬಂದಾಗ ನೀರಾವರಿ ಮುಂದೂಡಿಕೆ', 'ಕೃಷಿ ಮಿತ್ರ AI ಚಾಟ್ ಸಹಾಯಕ', 'ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಬೆಂಬಲ'],
        },
        {
          icon: Wifi,
          title: 'ಸ್ಮಾರ್ಟ್ Wi-Fi ಸಂಪರ್ಕ',
          summary:
            'ESP32 Wi-Fi ಮೈಕ್ರೋಕಂಟ್ರೋಲರ್‌ಗೆ ಸುರಕ್ಷಿತ HTTPS ಟೋಕನ್ ದೃಢೀಕರಣ ಮತ್ತು ನಿರಂತರ ಸಂಪರ್ಕ ಪರಿಶೀಲನೆ.',
          points: ['POST /api/iot/sensors API', 'ESP32 ಸಾಧನ ಜೋಡಣೆ', 'ಸಿಮ್ಯುಲೇಷನ್, ಹಾರ್ಡ್‌ವೇರ್, ಹೈಬ್ರಿಡ್'],
        },
        {
          icon: Cloud,
          title: 'ಕ್ಲೌಡ್ ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
          summary:
            'ರೈತರ ಪ್ರತ್ಯೇಕ ಖಾತೆ, ಹೊಲಗಳ ದಾಖಲೆ, ನೀರಿನ ಬಳಕೆ ಚಾರ್ಟ್‌ಗಳು ಮತ್ತು Open-Meteo ಹವಾಮಾನ ಮಾಹಿತಿ.',
          points: ['ಹಲವು ಹೊಲ ಮತ್ತು ತಾಕುಗಳ ನಿರ್ವಹಣೆ', 'ದಿನದ ಮತ್ತು ವಾರದ ನೀರಿನ ವರದಿ', 'ಮೈಸೂರು ಪ್ರದೇಶದ ಹವಾಮಾನ'],
        },
      ]
    : [
        {
          icon: Radio,
          title: 'IoT Sensor Network',
          summary:
            'Supports capacitive soil moisture probes, DHT22 / SHT31 temperature-humidity sensors, and ultrasonic or float tank gauges with strict range validation.',
          points: ['Fault vs. dry-zero distinction', 'Stale reading timeout guard', 'Built-in plot simulator'],
        },
        {
          icon: Sparkles,
          title: 'AI Intelligence (Krishi Mitra)',
          summary:
            'Separates deterministic irrigation rule logic from Krishi Mitra natural-language guidance so advice remains grounded in verified readings.',
          points: ['Rain-delay & tank safety logic', 'Interactive Krishi Mitra chat', 'Kannada & English responses'],
        },
        {
          icon: Wifi,
          title: 'Smart Connectivity',
          summary:
            'ESP32 Wi-Fi microcontroller gateway with per-device token hashing, heartbeat tracking, and server-side validation for every telemetry payload.',
          points: ['POST /api/iot/sensors gateway', 'Device pairing & token rotation', 'Simulation, Hardware & Hybrid modes'],
        },
        {
          icon: Cloud,
          title: 'Cloud Dashboard',
          summary:
            'Private per-farmer Firebase Authentication and Cloud Firestore records keep plots, irrigation logs, alerts, and analytics synced across devices.',
          points: ['Multi-farm & multi-plot support', 'Daily & weekly water charts', 'Live Open-Meteo weather feed'],
        },
      ];

  const farmerHighlights = isKn
    ? [
        {
          icon: Smartphone,
          title: 'ಸರಳ ಮತ್ತು ಸುಲಭ ವಿನ್ಯಾಸ',
          desc: 'ದೊಡ್ಡ ಅಕ್ಷರಗಳು, ಸ್ಪಷ್ಟ ಐಕಾನ್‌ಗಳು ಮತ್ತು ಸಾಮಾನ್ಯ ಸ್ಮಾರ್ಟ್‌ಫೋನ್‌ನಲ್ಲಿ ವೇಗವಾಗಿ ತೆರೆಯುವ ವಿನ್ಯಾಸ.',
        },
        {
          icon: Globe,
          title: 'ಪೂರ್ಣ ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್',
          desc: 'ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಇಡೀ ಆ್ಯಪ್, ಚಾರ್ಟ್‌ಗಳು, ಅಧಿಸೂಚನೆಗಳು ಮತ್ತು ಕೃಷಿ ಮಿತ್ರವನ್ನು ಕನ್ನಡದಲ್ಲಿ ಬಳಸಿ.',
        },
        {
          icon: CheckCircle2,
          title: 'ಸುಲಭವಾಗಿ ಅರ್ಥವಾಗುವ ಸಲಹೆ',
          desc: 'ತಾಂತ್ರಿಕ ಪದಗಳಿಲ್ಲದೆ ಇಂದು ನೀರು ಹಾಯಿಸಬೇಕೇ, ಎಷ್ಟು ನಿಮಿಷ ಹಾಯಿಸಬೇಕು ಎಂದು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳುತ್ತದೆ.',
        },
        {
          icon: Layers,
          title: 'ಮೈಸೂರು ಬೆಳೆಗಳಿಗೆ ಪ್ರತ್ಯೇಕ ತಾಕು',
          desc: 'ಒಂದೇ ಹೊಲದಲ್ಲಿ ಭತ್ತ, ರಾಗಿ, ಕಬ್ಬು, ತೆಂಗು, ಮೆಕ್ಕೆಜೋಳ ಮತ್ತು ತರಕಾರಿ ತಾಕುಗಳನ್ನು ಪ್ರತ್ಯೇಕವಾಗಿ ನಿರ್ವಹಿಸಿ.',
        },
        {
          icon: BarChart3,
          title: 'ಸ್ಪಷ್ಟ ನೀರಿನ ಬಳಕೆ ವರದಿ',
          desc: 'ಪ್ರತಿ ದಿನ ಮತ್ತು ವಾರದಲ್ಲಿ ಬಳಸಿದ ನೀರನ್ನು ಲೀಟರ್‌ಗಳಲ್ಲಿ ನೋಡಿ ಉಳಿತಾಯವನ್ನು ಅಳೆಯಿರಿ.',
        },
        {
          icon: ShieldCheck,
          title: 'ಕೈಗೆಟುಕುವ ಸ್ಮಾರ್ಟ್ ಕೃಷಿ',
          desc: 'ಯಾವುದೇ ಖರ್ಚಿಲ್ಲದೆ ಸಿಮ್ಯುಲೇಷನ್ ಮೋಡ್‌ನಲ್ಲಿ ಕಲಿತು, ಬೇಕಾದಾಗ ESP32 ಸೆನ್ಸರ್ ಜೋಡಿಸಬಹುದು.',
        },
      ]
    : [
        {
          icon: Smartphone,
          title: 'Simple, Calm Interface',
          desc: 'Large readable numbers, clear icons, and mobile-first screens built for rural connectivity.',
        },
        {
          icon: Globe,
          title: 'Complete Kannada & English',
          desc: 'Switch effortlessly between ಕನ್ನಡ and English across every page, chart, alert, and Krishi Mitra.',
        },
        {
          icon: CheckCircle2,
          title: 'Easy-to-Act Recommendations',
          desc: 'Plain-language guidance tells farmers whether to irrigate, delay for rain, or refill the tank.',
        },
        {
          icon: Layers,
          title: 'Multiple Mysuru Crop Plots',
          desc: 'Track Paddy, Ragi, Sugarcane, Coconut, Maize, Tomato, and Vegetables separately under one farm.',
        },
        {
          icon: BarChart3,
          title: 'Clear Water Usage Reports',
          desc: 'Review daily liters used, irrigation run logs, and configurable baseline comparisons at a glance.',
        },
        {
          icon: ShieldCheck,
          title: 'Accessible Smart Farming',
          desc: 'Start immediately in Simulation Mode with zero hardware cost, then pair physical ESP32 nodes anytime.',
        },
      ];

  const workflowSteps = isKn
    ? [
        { step: '01', title: 'ಹೊಲದ ಸೆನ್ಸರ್‌ಗಳು', detail: 'ಮಣ್ಣಿನ ತೇವಾಂಶ, ತಾಪಮಾನ, ಆರ್ದ್ರತೆ ಮತ್ತು ಟ್ಯಾಂಕ್ ಸೆನ್ಸರ್.', icon: Sprout },
        { step: '02', title: 'ESP32 ನಿಯಂತ್ರಕ', detail: 'ಸೆನ್ಸರ್ ಅಳತೆಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ ಡಿಜಿಟಲ್ ಡೇಟಾ ಸಿದ್ಧಪಡಿಸುತ್ತದೆ.', icon: Cpu },
        { step: '03', title: 'Wi-Fi ಸಂಪರ್ಕ', detail: 'ಸುರಕ್ಷಿತ HTTPS ಮೂಲಕ ಕ್ಲೌಡ್‌ಗೆ ನೇರವಾಗಿ ಮಾಹಿತಿ ಕಳುಹಿಸುತ್ತದೆ.', icon: Wifi },
        { step: '04', title: 'ಕ್ಲೌಡ್ ವೇದಿಕೆ', detail: 'ಅಂಕಿಅಂಶಗಳನ್ನು ಪರಿಶೀಲಿಸಿ Firestore ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸುತ್ತದೆ.', icon: Cloud },
        { step: '05', title: 'AI ನೀರಾವರಿ ವಿಶ್ಲೇಷಣೆ', detail: 'ಬೆಳೆ ಮಿತಿ, ಮಳೆ ಮುನ್ಸೂಚನೆ ಮತ್ತು ಟ್ಯಾಂಕ್ ಸುರಕ್ಷತೆ ಪರಿಶೀಲಿಸುತ್ತದೆ.', icon: Sparkles },
        { step: '06', title: 'ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', detail: 'ಕನ್ನಡದಲ್ಲಿ ಸಲಹೆ, ಅಧಿಸೂಚನೆ ಮತ್ತು ಪಂಪ್ ನಿಯಂತ್ರಣ ನೀಡುತ್ತದೆ.', icon: LayoutDashboard },
      ]
    : [
        { step: '01', title: 'Physical Sensors', detail: 'Root-zone moisture, temperature, humidity, and tank level probes.', icon: Sprout },
        { step: '02', title: 'ESP32 Controller', detail: 'Samples calibrated probes and prepares structured JSON payloads.', icon: Cpu },
        { step: '03', title: 'Wi-Fi Connectivity', detail: 'Transmits authenticated readings and device heartbeats over HTTPS.', icon: Wifi },
        { step: '04', title: 'Cloud Platform', detail: 'Validates telemetry ranges and persists private records in Firestore.', icon: Cloud },
        { step: '05', title: 'AI Irrigation Analysis', detail: 'Evaluates crop thresholds, rain probability, and tank safety rules.', icon: Sparkles },
        { step: '06', title: 'Farmer Dashboard', detail: 'Delivers actionable guidance, alerts, analytics, and pump control.', icon: LayoutDashboard },
      ];

  return (
    <div id="home" className="min-h-screen bg-[#FAFBF9] text-[#112118] flex flex-col">
      {/* =====================================================================
          SECTION 1: STICKY NAVIGATION BAR WITH LANGUAGE SELECTOR
      ===================================================================== */}
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          navScrolled
            ? 'bg-white/88 backdrop-blur-md border-[#D5E1D3] shadow-xs'
            : 'bg-white/95 backdrop-blur-sm border-[#E2E9E0]'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-300 ${
            navScrolled ? 'h-14 sm:h-15' : 'h-16 sm:h-18'
          }`}
        >
          <a href="#home" className="shrink-0 focus:outline-none">
            <BrandLogo variant="dark" size="sm" />
          </a>

          <nav
            aria-label="Primary"
            className="hidden xl:flex items-center gap-7 text-sm font-medium text-[#3A4D41]"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-[#143D22] transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <LanguageSwitcher language={language} onChange={setLanguage} compact />

            <button
              type="button"
              onClick={onLogin}
              className="hidden md:inline-flex px-3.5 py-2 text-sm font-medium text-[#1E3326] hover:text-[#143D22] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'nav_login')}
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="btn-press hidden md:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'nav_get_started')}
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="xl:hidden p-2 rounded-lg text-[#143D22] hover:bg-[#EFF5EE] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Menu Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-white border-t border-[#E2E9E0] px-6 py-5 space-y-4">
            <nav className="flex flex-col space-y-3 text-sm font-medium text-[#2A3D31]">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 hover:text-[#143D22]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="pt-4 border-t border-[#E8EFE7] flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogin();
                }}
                className="flex-1 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-medium text-[#143D22] cursor-pointer"
              >
                {t(language, 'nav_login')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGetStarted();
                }}
                className="flex-1 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium cursor-pointer"
              >
                {t(language, 'nav_get_started')}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* ===================================================================
            SECTION 2: FULL-WIDTH HERO
        =================================================================== */}
        <section className="relative overflow-hidden bg-[#0D2917]">
          <img
            src={HERO_IMG}
            alt={
              isKn
                ? 'ಹಸಿರು ಬೆಳೆಗಳು ಮತ್ತು ಆಧುನಿಕ ಹನಿ ನೀರಾವರಿ ಹೊಂದಿರುವ ಕೃಷಿ ಭೂಮಿ'
                : 'Sunlit green agricultural crop rows irrigated with modern precision micro-sprinklers'
            }
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#081F11]/92 via-[#0D2B18]/80 to-[#0D2B18]/45"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#081F11]/75 via-transparent to-transparent"
          />

          <div className="relative max-w-7xl mx-auto px-6 py-24 sm:py-32 lg:py-36 min-h-[620px] lg:min-h-[690px] flex flex-col justify-between gap-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
              <div className="lg:col-span-7">
                <p
                  className="as-hero-item text-xs font-semibold tracking-[0.12em] uppercase text-[#9BE0A0] mb-5"
                  style={{ animationDelay: '40ms' }}
                >
                  {isKn
                    ? 'ಸ್ಮಾರ್ಟ್ ನೀರು · ಆರೋಗ್ಯಕರ ಬೆಳೆಗಳು · ಉತ್ತಮ ಕೃಷಿ · ಮೈಸೂರು ರೈತರಿಗಾಗಿ'
                    : 'Smart Water · Healthy Crops · Better Farming · Built for Mysuru Farmers'}
                </p>

                <h1
                  className={`as-hero-item font-display font-semibold text-white tracking-tight mb-6 ${
                    isKn
                      ? 'text-3xl sm:text-5xl lg:text-[56px] leading-[1.18]'
                      : 'text-4xl sm:text-5xl lg:text-[64px] leading-[1.06]'
                  }`}
                  style={{ textWrap: 'balance', animationDelay: '140ms' }}
                >
                  {isKn ? (
                    <>
                      ಪ್ರತಿ ಹನಿ ನೀರೂ ಅಮೂಲ್ಯ.
                      <br />
                      ಪ್ರತಿ ನಿರ್ಧಾರವೂ ಮುಖ್ಯ.
                    </>
                  ) : (
                    <>
                      Every Drop Matters.
                      <br />
                      Every Decision Counts.
                    </>
                  )}
                </h1>

                <p
                  className="as-hero-item text-base sm:text-lg text-[#E2EFE5] leading-relaxed max-w-2xl mb-10"
                  style={{ animationDelay: '260ms' }}
                >
                  {isKn
                    ? 'ಮೈಸೂರು ಮತ್ತು ಸುತ್ತಮುತ್ತಲಿನ ಸಣ್ಣ ರೈತರಿಗಾಗಿ AI ಆಧಾರಿತ ನೀರಾವರಿ ಸಲಹೆ, ನೇರ ಮಣ್ಣಿನ ತೇವಾಂಶ ಮೇಲ್ವಿಚಾರಣೆ ಮತ್ತು ಸ್ಮಾರ್ಟ್ ನೀರಿನ ನಿರ್ವಹಣೆ.'
                    : 'Empowering small farmers in Mysuru and surrounding rural regions with AI-driven irrigation intelligence, real-time field monitoring and smarter water management.'}
                </p>

                <div
                  className="as-hero-item flex flex-wrap items-center gap-4"
                  style={{ animationDelay: '380ms' }}
                >
                  <a
                    href="#technology"
                    className="btn-press inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-white text-[#112B1A] text-sm font-semibold hover:bg-[#EDF5EE] transition-colors"
                  >
                    {isKn ? 'ತಂತ್ರಜ್ಞಾನ ತಿಳಿಯಿರಿ' : 'Explore Our Technology'}
                  </a>
                  <button
                    type="button"
                    onClick={onGetStarted}
                    className="btn-press inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#3E8E41] text-white text-sm font-semibold hover:bg-[#327835] transition-colors cursor-pointer"
                  >
                    {t(language, 'nav_get_started')}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onEnterDemo}
                    className="btn-press inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#CFE7D0] hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    {isKn ? 'ಡೆಮೊ ಮೋಡ್ ಪ್ರಯತ್ನಿಸಿ' : 'Try Demo Sandbox'}
                  </button>
                </div>
              </div>

              {/* Floating Live Demo Preview Cards + Capability Cards */}
              <div className="lg:col-span-5 space-y-3.5">
                {/* Gently floating Soil Moisture & Pump Status demo cards */}
                <div className="grid grid-cols-2 gap-3 mb-1">
                  <div className="as-float-slow p-3.5 rounded-xl bg-white/95 text-[#112118] border border-white/60 shadow-lg">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-semibold text-[#4A5B50]">
                        {isKn ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ' : 'Soil Moisture'}
                      </span>
                      <Droplets className="w-3.5 h-3.5 text-[#1E5631]" />
                    </div>
                    <div className="font-mono text-xl font-bold text-[#143D22] tabular-nums">
                      43.6%
                    </div>
                    <p className="text-[10px] font-medium text-amber-800 mt-0.5">
                      {isKn ? 'ಡೆಮೊ ರೀಡಿಂಗ್' : 'Demo reading'}
                    </p>
                  </div>

                  <div className="as-float-slow-delayed p-3.5 rounded-xl bg-white/95 text-[#112118] border border-white/60 shadow-lg">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-semibold text-[#4A5B50]">
                        {isKn ? 'ಪಂಪ್ ಸ್ಥಿತಿ' : 'Pump Status'}
                      </span>
                      <span className="w-2 h-2 rounded-full bg-[#3E8E41] animate-pulse" />
                    </div>
                    <div className="font-display text-lg font-bold text-[#143D22]">
                      {isKn ? 'ಸಿದ್ಧವಾಗಿದೆ' : 'Auto Ready'}
                    </div>
                    <p className="text-[10px] font-medium text-[#5E7064] mt-0.5">
                      {isKn ? 'ಡೆಮೊ ಸ್ಥಿತಿ' : 'Demo status'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3.5">
                  {[
                    {
                      icon: Droplets,
                      title: isKn ? 'ನೇರ ಮಣ್ಣಿನ ತೇವಾಂಶ' : 'Live Soil Monitoring',
                      subtitle: isKn
                        ? 'ESP32 ಹೊಲದ ಸೆನ್ಸರ್ ಮತ್ತು ಬ್ರೌಸರ್ ಸಿಮ್ಯುಲೇಟರ್'
                        : 'ESP32 root-zone probes & browser field simulator',
                    },
                    {
                      icon: Sparkles,
                      title: isKn ? 'ಕೃಷಿ ಮಿತ್ರ AI ಸಲಹೆ' : 'AI Irrigation Insights',
                      subtitle: isKn
                        ? 'ಭತ್ತ, ರಾಗಿ, ಕಬ್ಬು, ತೆಂಗು ಬೆಳೆಗಳಿಗೆ ಕನ್ನಡದಲ್ಲಿ ಸ್ಪಷ್ಟ ಸಲಹೆ'
                        : 'Crop-aware rules paired with Kannada & English guidance',
                    },
                    {
                      icon: ShieldCheck,
                      title: isKn ? 'ಸ್ಮಾರ್ಟ್ ನೀರಿನ ನಿರ್ವಹಣೆ' : 'Smart Water Management',
                      subtitle: isKn
                        ? 'ಮಳೆ ಮುನ್ಸೂಚನೆ ಮತ್ತು ಟ್ಯಾಂಕ್ ಸುರಕ್ಷತಾ ಲಾಕ್ ಸಹಿತ'
                        : 'Rain-aware scheduling with dry-run tank safety cutoffs',
                    },
                  ].map((card, i) => {
                    const Icon = card.icon;
                    return (
                      <div
                        key={card.title}
                        style={{ animationDelay: `${260 + i * 90}ms` }}
                        className="as-hero-item card-lift flex items-start gap-4 p-4 rounded-xl bg-[#0D2917]/82 border border-white/15 backdrop-blur-xs"
                      >
                        <div className="w-9 h-9 rounded-lg bg-[#3E8E41]/25 text-[#9BE0A0] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-display text-sm font-semibold text-white">
                            {card.title}
                          </h2>
                          <p className="text-xs text-[#CBE2D0] leading-relaxed mt-0.5">
                            {card.subtitle}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Subtle Scrolling Ticker */}
        <div
          aria-label={isKn ? 'ಮುಖ್ಯ ಸೌಲಭ್ಯಗಳು' : 'Core capabilities ticker'}
          className="as-ticker-wrap bg-[#143D22] text-[#E6F4E7] border-y border-[#1E5631] overflow-hidden py-3"
        >
          <div className="as-ticker-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex items-center gap-10 pr-10 shrink-0">
                {tickerItems.map((label) => (
                  <span
                    key={`${copy}-${label}`}
                    className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold tracking-wide whitespace-nowrap"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#9BE0A0]" aria-hidden="true" />
                    {label}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ===================================================================
            SECTION 3: IMPACT CAPABILITY STRIP
        =================================================================== */}
        <section className="bg-white border-b border-[#E2E9E0]">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x lg:divide-[#E5ECE4]">
              {impactPillars.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.45, delay: idx * 0.06 }}
                    className={`${idx > 0 ? 'lg:pl-8' : ''} ${idx < 3 ? 'lg:pr-8' : ''}`}
                  >
                    <Icon className="w-5 h-5 text-[#1E5631] mb-4" />
                    <h2 className="font-display text-lg font-semibold text-[#112118] mb-2">
                      {item.title}
                    </h2>
                    <p className="text-sm text-[#4A5B50] leading-relaxed">{item.detail}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Count-up Platform Specs Strip (Real configured limits & counts) */}
          <div className="border-t border-[#E5ECE4] bg-[#F6F8F5]">
            <div className="max-w-7xl mx-auto px-6 py-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
                {platformStats.map((stat) => (
                  <div key={stat.label} className="space-y-1">
                    <div className="font-display text-3xl sm:text-4xl font-bold text-[#143D22]">
                      <AnimatedCountUp end={stat.value} suffix={stat.suffix} />
                    </div>
                    <p className="text-xs font-medium text-[#4A5B50]">{stat.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-center text-[11px] text-[#5E7064] mt-4">
                {isKn
                  ? 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್‌ನಲ್ಲಿ ಬೆಂಬಲಿತ ನಿಜವಾದ ಬೆಳೆ, ಮಣ್ಣು ಮತ್ತು ಸುರಕ್ಷತಾ ವಿವರಗಳು'
                  : 'Built-in platform specifications & safety thresholds'}
              </p>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 4: THE PROBLEM (#about)
        =================================================================== */}
        <section id="about" className="max-w-7xl mx-auto px-6 py-24 lg:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-start">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 space-y-5"
            >
              <div className="rounded-xl overflow-hidden border border-[#DCE5DA]">
                <img
                  src={PROBLEM_DRY_IMG}
                  alt={
                    isKn
                      ? 'ಒಣಗಿದ ಕೃಷಿ ಮಣ್ಣು ಮತ್ತು ಪಕ್ಕದಲ್ಲಿರುವ ಬೆಳೆ ಸಾಲುಗಳು'
                      : 'Dry parched farmland soil beside young crops illustrating uneven moisture stress'
                  }
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-7 rounded-xl overflow-hidden border border-[#DCE5DA]">
                  <img
                    src={TERRACED_FARM_IMG}
                    alt={
                      isKn
                        ? 'ಹಸಿರು ಸಣ್ಣ ರೈತರ ಹೊಲದ ತಾಕುಗಳು'
                        : 'Smallholder agricultural plots across terraced green farmland'
                    }
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[16/10] object-cover"
                  />
                </div>
                <div className="sm:col-span-5 p-5 rounded-xl bg-white border border-[#E2E9E0]">
                  <p className="font-display text-sm font-semibold text-[#143D22] mb-1.5">
                    {isKn ? 'ಮೈಸೂರು ಸಣ್ಣ ರೈತರಿಗಾಗಿ' : 'Built for Smallholders'}
                  </p>
                  <p className="text-xs text-[#4A5B50] leading-relaxed">
                    {isKn
                      ? 'ಬೋರ್‌ವೆಲ್ ಮತ್ತು ಟ್ಯಾಂಕ್ ನೀರಿನ ಪ್ರತಿ ಹನಿಯೂ ಬೆಳೆಯ ಆರೋಗ್ಯಕ್ಕೆ ಮುಖ್ಯವಾಗಿರುವ ಸಣ್ಣ ತಾಕುಗಳಿಗಾಗಿ ರೂಪಿಸಲಾಗಿದೆ.'
                      : 'Designed around small and marginal plots where every liter in a borewell or storage tank directly shapes seasonal crop health.'}
                  </p>
                </div>
              </div>
            </motion.div>

            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#2A6F3E] mb-3">
                {isKn ? 'ರೈತರ ಸವಾಲು' : 'The Problem'}
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#112118] tracking-tight leading-[1.16] mb-5"
                style={{ textWrap: 'balance' }}
              >
                {isKn
                  ? 'ನೀರು ಅಮೂಲ್ಯ. ಪ್ರತಿ ಹೊಲಕ್ಕೂ ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ಅಗತ್ಯ.'
                  : 'Water is precious. Every farm deserves smarter irrigation.'}
              </h2>
              <p className="text-base text-[#4A5B50] leading-relaxed mb-10">
                {isKn
                  ? 'ಇಂದಿಗೂ ಅನೇಕ ಹೊಲಗಳಲ್ಲಿ ಮಣ್ಣಿನ ನಿಜವಾದ ತೇವಾಂಶ ತಿಳಿಯದೆ ಅಂದಾಜಿನ ಮೇಲೆ ನೀರು ಹಾಯಿಸಲಾಗುತ್ತದೆ. ಇದರಿಂದ ನೀರು ವ್ಯರ್ಥವಾಗಿ ಬೆಳೆಯ ಇಳುವರಿಯ ಮೇಲೂ ಪರಿಣಾಮ ಬೀರುತ್ತದೆ.'
                  : 'Across small farms, irrigation decisions still rely on fixed timers or guesswork rather than measured root-zone conditions. The result is avoidable water waste, stressed crops, and unnecessary pump wear.'}
              </p>

              <div className="divide-y divide-[#E2E9E0] border-t border-[#E2E9E0]">
                {problemPoints.map((item, idx) => (
                  <motion.div
                    key={item.num}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                    className="py-5 flex items-baseline gap-5"
                  >
                    <span className="font-mono text-xs font-semibold text-[#2A6F3E] tabular-nums shrink-0">
                      {item.num}
                    </span>
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#112118] mb-1">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#4A5B50] leading-relaxed">{item.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 5: OUR SOLUTION (#solutions)
        =================================================================== */}
        <section id="solutions" className="bg-[#122C1C] text-white">
          <div className="max-w-7xl mx-auto px-6 py-24 lg:py-32">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-end mb-16">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold tracking-wider uppercase text-[#8ED095] mb-3">
                  {isKn ? 'ನಮ್ಮ ಪರಿಹಾರ' : 'Our Solution'}
                </p>
                <h2
                  className="font-display text-3xl sm:text-4xl lg:text-[46px] font-semibold text-white tracking-tight leading-[1.16]"
                  style={{ textWrap: 'balance' }}
                >
                  {isKn ? 'AgriSmart AI ಪರಿಚಯ' : 'Introducing AgriSmart AI'}
                </h2>
              </div>
              <div className="lg:col-span-5">
                <p className="text-base text-[#CFE4D3] leading-relaxed">
                  {isKn
                    ? 'ESP32 ಹೊಲದ ಸೆನ್ಸರ್‌ಗಳು, ಮಳೆ ಮುನ್ಸೂಚನೆ ಮತ್ತು ಕನ್ನಡ AI ಸಲಹೆಗಾರನನ್ನು ಒಂದೇ ಸರಳ ವೇದಿಕೆಯಲ್ಲಿ ಸೇರಿಸಲಾಗಿದೆ.'
                    : 'An integrated agricultural water management platform connecting ESP32 field sensing, weather-aware decision logic, and farmer-friendly irrigation control.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 grid grid-cols-1 gap-5">
                {solutionPillars.map((pillar, idx) => {
                  const Icon = pillar.icon;
                  return (
                    <motion.div
                      key={pillar.step}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.45, delay: idx * 0.08 }}
                      className="card-lift p-7 rounded-xl bg-white/[0.04] border border-white/12 hover:border-[#7AD37F]/40"
                    >
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div className="flex items-baseline gap-3">
                          <span className="font-mono text-sm font-semibold text-[#8ED095] tabular-nums">
                            {pillar.step}.
                          </span>
                          <h3 className="font-display text-2xl font-semibold text-white">
                            {pillar.name}
                          </h3>
                        </div>
                        <Icon className="w-5 h-5 text-[#8ED095] shrink-0" />
                      </div>
                      <p className="text-xs font-medium uppercase tracking-wider text-[#A9D1B1] mb-2">
                        {pillar.subtitle}
                      </p>
                      <p className="text-sm text-[#D6E7D9] leading-relaxed">
                        {pillar.description}
                      </p>
                    </motion.div>
                  );
                })}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55 }}
                className="lg:col-span-5 flex flex-col rounded-xl overflow-hidden border border-white/12 bg-[#0C2115]"
              >
                <img
                  src={IOT_SENSOR_IMG}
                  alt={
                    isKn
                      ? 'ಹೊಲದಲ್ಲಿ ಅಳವಡಿಸಲಾದ IoT ಮಣ್ಣಿನ ತೇವಾಂಶ ಸೆನ್ಸರ್'
                      : 'Weatherproof IoT soil moisture sensor node deployed in cultivated farmland'
                  }
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-72 lg:h-full object-cover"
                />
                <div className="p-6 border-t border-white/10">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8ED095] mb-1.5">
                    {isKn ? 'ESP32 ಹಾರ್ಡ್‌ವೇರ್ + ಸಿಮ್ಯುಲೇಷನ್' : 'Hardware-Ready + Simulation-Capable'}
                  </p>
                  <p className="text-sm text-[#D6E7D9] leading-relaxed">
                    {isKn
                      ? 'ನಿಜವಾದ ESP32 Wi-Fi ಸೆನ್ಸರ್ ಜೋಡಿಸಬಹುದು, ಅಥವಾ ಈಗಲೇ ಸಿಮ್ಯುಲೇಷನ್ ಮೋಡ್‌ನಲ್ಲಿ ಎಲ್ಲಾ ಸೌಲಭ್ಯಗಳನ್ನು ಪರೀಕ್ಷಿಸಬಹುದು.'
                      : 'Pair physical ESP32 Wi-Fi sensor nodes over HTTPS when deployed in the field, or evaluate every workflow immediately using the integrated simulation engine.'}
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 6: TECHNOLOGY PLATFORM (#technology)
        =================================================================== */}
        <section id="technology" className="max-w-7xl mx-auto px-6 py-24 lg:py-32">
          <div className="max-w-2xl mb-14">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#2A6F3E] mb-3">
              {isKn ? 'ತಂತ್ರಜ್ಞಾನ ವೇದಿಕೆ' : 'Technology Platform'}
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#112118] tracking-tight leading-[1.16] mb-4"
              style={{ textWrap: 'balance' }}
            >
              {isKn
                ? 'ಒಂದೇ ಸಂಪರ್ಕಿತ ವೇದಿಕೆ. ಬುದ್ಧಿವಂತ ಕೃಷಿ ನಿರ್ಧಾರಗಳು.'
                : 'One connected platform. Smarter agricultural decisions.'}
            </h2>
            <p className="text-base text-[#4A5B50] leading-relaxed">
              {isKn
                ? 'ಕಡಿಮೆ ವೆಚ್ಚದ IoT ಹಾರ್ಡ್‌ವೇರ್, ಸ್ಪಷ್ಟ ಕನ್ನಡ ಇಂಟರ್‌ಫೇಸ್ ಮತ್ತು ನಂಬಿಕಸ್ತ ಕ್ಲೌಡ್ ಸೇವೆಯೊಂದಿಗೆ ಪ್ರತಿದಿನದ ಕೃಷಿ ಸುಲಭವಾಗುತ್ತದೆ.'
                : 'Every layer of AgriSmart AI is engineered for transparency, low hardware overhead, and dependable day-to-day farm operations.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {platformBlocks.map((block, idx) => {
              const Icon = block.icon;
              return (
                <motion.div
                  key={block.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.06 }}
                  className="card-lift bg-white border border-[#DCE5DA] rounded-xl p-7 flex flex-col justify-between hover:border-[#A8C4A5]"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-[#EFF6EE] text-[#1E5631] flex items-center justify-center mb-5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#112118] mb-2.5">
                      {block.title}
                    </h3>
                    <p className="text-sm text-[#4A5B50] leading-relaxed mb-6">{block.summary}</p>
                  </div>

                  <ul className="space-y-2 pt-4 border-t border-[#EBF0EA] text-xs text-[#2C4033]">
                    {block.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#2A6F3E] shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* SECTION 7: SMART IRRIGATION VISUAL SECTION */}
        <SmartIrrigationSection />

        {/* SECTION 8: REAL-TIME FIELD MONITORING PREVIEW */}
        <FieldMonitoringPreviewSection onLaunchDemo={onEnterDemo} />

        {/* SECTION 9: AI IRRIGATION ADVISOR SHOWCASE */}
        <AiAdvisorShowcaseSection />

        {/* ===================================================================
            SECTION 10: FARMER-CENTRIC DESIGN
        =================================================================== */}
        <section className="max-w-7xl mx-auto px-6 py-24 lg:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase text-[#2A6F3E] mb-3">
                  {isKn ? 'ರೈತ ಸ್ನೇಹಿ ವಿನ್ಯಾಸ' : 'Farmer-Centric Design'}
                </p>
                <h2
                  className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#112118] tracking-tight leading-[1.16] mb-5"
                  style={{ textWrap: 'balance' }}
                >
                  {isKn
                    ? 'ಆಧುನಿಕ ತಂತ್ರಜ್ಞಾನ. ಸುಲಭ ಕೃಷಿ.'
                    : 'Advanced technology. Simple farming.'}
                </h2>
                <p className="text-base text-[#4A5B50] leading-relaxed mb-10">
                  {isKn
                    ? 'ಸಾಮಾನ್ಯ ಸ್ಮಾರ್ಟ್‌ಫೋನ್ ಬಳಸುವ ಯಾವುದೇ ಮೈಸೂರು ರೈತರು ಸ್ವತಂತ್ರವಾಗಿ ಬಳಸುವಂತೆ ದೊಡ್ಡ ಅಕ್ಷರಗಳು, ಕನ್ನಡ ಭಾಷೆ ಮತ್ತು ಸ್ಪಷ್ಟ ಬಟನ್‌ಗಳನ್ನು ನೀಡಲಾಗಿದೆ.'
                    : 'Precision agriculture only works when it feels natural in the field. AgriSmart AI replaces complex telemetry tables with clear crop status, local Kannada support, and guided irrigation actions.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {farmerHighlights.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.4, delay: idx * 0.05 }}
                      className="space-y-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-[#1E5631] shrink-0" />
                        <h3 className="font-display text-sm font-semibold text-[#112118]">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#4A5B50] leading-relaxed">{item.desc}</p>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 rounded-xl overflow-hidden border border-[#DCE5DA]"
            >
              <img
                src={FARMER_TABLET_IMG}
                alt={
                  isKn
                    ? 'ಹೊಲದಲ್ಲಿ ಟ್ಯಾಬ್ಲೆಟ್ ಮೂಲಕ ನೀರಾವರಿ ಸಲಹೆ ಪರಿಶೀಲಿಸುತ್ತಿರುವ ರೈತ'
                    : 'Farmer reviewing live irrigation recommendations on a tablet inside a lush crop field'
                }
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-80 lg:h-full object-cover object-center"
              />
            </motion.div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 11: HOW IT WORKS (6-STEP ARCHITECTURE)
        =================================================================== */}
        <section id="how-it-works" className="bg-white border-y border-[#E2E9E0]">
          <div className="max-w-7xl mx-auto px-6 py-24 lg:py-28">
            <div className="max-w-2xl mb-14">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#2A6F3E] mb-3">
                {isKn ? 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ' : 'How It Works'}
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-semibold text-[#112118] tracking-tight leading-[1.16] mb-4"
                style={{ textWrap: 'balance' }}
              >
                {isKn
                  ? 'ಹೊಲದ ಸೆನ್ಸರ್‌ನಿಂದ ರೈತರ ನಿರ್ಧಾರದವರೆಗೆ 6 ಸರಳ ಹಂತಗಳು.'
                  : 'A complete flow from field sensors to farmer action.'}
              </h2>
              <p className="text-base text-[#4A5B50] leading-relaxed">
                {isKn
                  ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ಹವಾಮಾನದ ಮಾಹಿತಿಯನ್ನು ಕೆಲವೇ ಕ್ಷಣಗಳಲ್ಲಿ ಸ್ಪಷ್ಟ ನೀರಾವರಿ ಸಲಹೆಯಾಗಿ ಬದಲಾಯಿಸುತ್ತದೆ.'
                  : 'Six connected stages turn physical soil conditions and weather forecasts into reliable daily irrigation decisions.'}
              </p>
            </div>

            <div className="relative">
              <div
                aria-hidden="true"
                className="hidden lg:block absolute top-10 left-8 right-8 h-px bg-[#D5E1D3]"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-5 relative">
                {workflowSteps.map((node, idx) => {
                  const Icon = node.icon;
                  return (
                    <motion.div
                      key={node.step}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.4, delay: idx * 0.05 }}
                      className="card-lift bg-[#FAFBF9] border border-[#DCE5DA] rounded-xl p-5 flex flex-col justify-between relative"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-5">
                          <div className="w-10 h-10 rounded-lg bg-white border border-[#D4E1D2] text-[#1E5631] flex items-center justify-center">
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#2A6F3E] tabular-nums">
                            {node.step}
                          </span>
                        </div>
                        <h3 className="font-display text-sm font-semibold text-[#112118] mb-2">
                          {node.title}
                        </h3>
                        <p className="text-xs text-[#4A5B50] leading-relaxed">{node.detail}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 12: APPLICATION DASHBOARD PREVIEW */}
        <ApplicationPreviewSection onGetStarted={onGetStarted} onEnterDemo={onEnterDemo} />

        {/* ===================================================================
            SECTION 13: FINAL CALL TO ACTION
        =================================================================== */}
        <section className="relative overflow-hidden bg-[#0F2C1A]">
          <img
            src={WATER_CTA_IMG}
            alt={
              isKn
                ? 'ಹನಿ ನೀರಾವರಿ ತರಕಾರಿ ತಾಕು ಮತ್ತು ನೀರಿನ ಟ್ಯಾಂಕ್'
                : 'Drip-irrigated vegetable beds and water storage tank at a smart farm'
            }
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-28"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0B2314]/92 via-[#0F2D1B]/86 to-[#0B2314]/92"
          />

          <div className="relative max-w-4xl mx-auto px-6 py-24 lg:py-28 text-center">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#9BE0A0] mb-4">
              AgriSmart AI
            </p>
            <h2
              className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-tight leading-[1.16] mb-5"
              style={{ textWrap: 'balance' }}
            >
              {isKn ? 'ಪ್ರತಿ ಹನಿ ನೀರನ್ನೂ ಉಳಿಸೋಣ.' : "Let's Make Every Drop Count."}
            </h2>
            <p className="text-base sm:text-lg text-[#D8E9DC] leading-relaxed max-w-2xl mx-auto mb-10">
              {isKn
                ? 'ಪ್ರತಿ ರೈತರ ಹೊಲಕ್ಕೂ ಬುದ್ಧಿವಂತ ನೀರಿನ ನಿರ್ವಹಣೆಯನ್ನು ತಲುಪಿಸುವ ನಮ್ಮ ಪ್ರಯತ್ನ.'
                : 'Bringing intelligent water management closer to every farmer.'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={onGetStarted}
                className="btn-press inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-white text-[#112B1A] text-sm font-semibold hover:bg-[#EDF5EE] transition-colors cursor-pointer"
              >
                {isKn ? 'AgriSmart AI ಪ್ರಾರಂಭಿಸಿ' : 'Explore AgriSmart AI'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onEnterDemo}
                className="btn-press inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer"
              >
                {isKn ? 'ಡೆಮೊ ಮೋಡ್ ತೆರೆಯಿರಿ' : 'Open Demo Sandbox'}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          SECTION 14: FOOTER
      ===================================================================== */}
      <footer className="bg-white border-t border-[#DCE5DA]">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#E6EEE5]">
            <div className="md:col-span-4 space-y-4">
              <BrandLogo variant="dark" size="md" />
              <p className="text-sm font-medium text-[#1E5631]">{t(language, 'tagline')}</p>
              <p className="text-xs text-[#4A5B50] leading-relaxed max-w-xs">
                {isKn
                  ? 'ಮೈಸೂರು ಮತ್ತು ಕರ್ನಾಟಕದ ಸಣ್ಣ ರೈತರಿಗಾಗಿ ರೂಪಿಸಲಾದ AI ಮತ್ತು IoT ಆಧಾರಿತ ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ವೇದಿಕೆ.'
                  : 'An AI and IoT-based smart water management platform designed for small-scale farmers in Mysuru and rural Karnataka.'}
              </p>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#112118]">
                {t(language, 'nav_about')}
              </h3>
              <ul className="space-y-2 text-xs text-[#4A5B50]">
                <li>
                  <a href="#about" className="hover:text-[#143D22]">
                    {isKn ? 'ನೀರಿನ ಸವಾಲು' : 'The Water Challenge'}
                  </a>
                </li>
                <li>
                  <a href="#solutions" className="hover:text-[#143D22]">
                    {t(language, 'nav_solutions')}
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-[#143D22]">
                    {t(language, 'nav_how_it_works')}
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#112118]">
                {isKn ? 'ತಂತ್ರಜ್ಞಾನ ಮತ್ತು ಸೌಲಭ್ಯಗಳು' : 'Technology & Features'}
              </h3>
              <ul className="space-y-2 text-xs text-[#4A5B50]">
                <li>
                  <a href="#technology" className="hover:text-[#143D22]">
                    {isKn ? 'ESP32 IoT ಸೆನ್ಸರ್ ಗೇಟ್‌ವೇ' : 'ESP32 IoT Sensor Gateway'}
                  </a>
                </li>
                <li>
                  <a href="#technology" className="hover:text-[#143D22]">
                    {isKn ? 'ಕೃಷಿ ಮಿತ್ರ | Krishi Mitra AI' : 'Krishi Mitra AI Advisor'}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onEnterDemo}
                    className="hover:text-[#143D22] cursor-pointer"
                  >
                    {isKn ? 'ಡೆಮೊ ಮೋಡ್ (ಸ್ಥಳೀಯ ಅಭ್ಯಾಸ)' : 'Interactive Demo Sandbox'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onLogin}
                    className="hover:text-[#143D22] cursor-pointer"
                  >
                    {isKn ? 'ರೈತ ಲಾಗಿನ್' : 'Farmer Workspace Login'}
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#112118]">
                {isKn ? 'ಯೋಜನೆ ಮಾಹಿತಿ ಮತ್ತು ಸಂಪರ್ಕ' : 'Project Information & Contact'}
              </h3>
              <p className="text-xs text-[#4A5B50] leading-relaxed">
                {isKn
                  ? 'ನೇರ ESP32 ಹಾರ್ಡ್‌ವೇರ್ ಸೆನ್ಸರ್‌ಗಳಿಗೆ ಹಾಗೂ ಬ್ರೌಸರ್ ಸಿಮ್ಯುಲೇಷನ್ ಮೋಡ್‌ಗೆ ಪೂರ್ಣ ಬೆಂಬಲವಿದೆ.'
                  : 'Supports authenticated ESP32 hardware telemetry alongside a full local sensor simulator for demonstration and farm testing.'}
              </p>
              <p className="text-xs text-[#4A5B50]">
                {isKn ? 'ಸಂಪರ್ಕ:' : 'Contact:'}{' '}
                <span className="font-medium text-[#143D22]">support@agrismart-ai.org</span>
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5E7064]">
            <p>
              © {new Date().getFullYear()} AgriSmart AI.{' '}
              {isKn ? 'ಎಲ್ಲಾ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.' : 'All rights reserved.'}
            </p>
            <p>
              {isKn
                ? 'ಮೈಸೂರು ರೈತರಿಗಾಗಿ AI ಮತ್ತು IoT ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ವೇದಿಕೆ'
                : 'AI & IoT Smart Water Management Platform for Small Farmers'}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
