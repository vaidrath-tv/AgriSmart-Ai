import {
  CropType,
  GrowthStage,
  IrrigationDecisionCode,
  LanguageCode,
  OperatingMode,
  SoilType,
  UnitSystem,
} from '../types';

export const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {
    brand: 'AgriSmart AI',
    tagline: 'Smart Water. Healthy Crops. Better Farming.',
    nav_home: 'Home',
    nav_technology: 'Technology',
    nav_solutions: 'Solutions',
    nav_how_it_works: 'How It Works',
    nav_about: 'About',
    nav_login: 'Login',
    nav_get_started: 'Get Started',

    // Dashboard sidebar & core labels
    nav_dashboard: 'Dashboard',
    nav_farm: 'My Farm',
    nav_soil: 'Soil Moisture',
    nav_advisor: 'AI Advisor',
    nav_weather: 'Weather',
    nav_irrigation: 'Irrigation',
    nav_devices: 'ESP32 Devices',
    nav_analytics: 'Water Usage',
    nav_notifications: 'Notifications',
    nav_assistant: 'Krishi Mitra | ಕೃಷಿ ಮಿತ್ರ',
    nav_profile: 'Profile',
    nav_settings: 'Settings',
    sign_out: 'Sign Out',
    exit_demo: 'Exit Demo Sandbox',
    demo_sandbox_label: 'DEMO SANDBOX (LOCAL ONLY)',
    demo_sandbox_short: 'Demo Sandbox (Local)',
    firebase_synced: 'Firebase Synced',
    alerts_count: 'Alerts ({count})',

    // Common & KPI labels
    welcome: 'Welcome back',
    simulated_badge: 'SIMULATED DATA',
    hardware_badge: 'LIVE HARDWARE',
    soil_moisture: 'Soil Moisture',
    temperature: 'Temperature',
    soil_temp: 'Soil Temperature',
    air_humidity: 'Humidity',
    tank_level: 'Water Level',
    pump_status: 'Irrigation',
    water_today: 'Water Usage (Today)',
    sensor_status: 'Sensor Status',
    pump_running: 'Running (Sim)',
    pump_idle: 'Idle',
    sensor_online: 'Connected',
    sensor_offline: 'Offline',
    last_update: 'Last Update',
    no_data: 'No data',
    quick_actions: 'Quick Actions',
    run_advisor: 'Run AI Advisor',
    start_pump: 'Start Pump',
    stop_pump: 'Stop Pump',
    add_field: 'Add Field',
    add_farm: 'Add Farm',
    save_changes: 'Save Changes',
    saving: 'Saving...',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    active: 'Active',
    select: 'Select',
    loading_init: 'Initializing AgriSmart AI...',
    loading_workspace: 'Loading your farm workspace...',
    area_acres: 'Acres',
    area_hectares: 'Hectares',
    minutes_short: 'min',
    minutes_full: 'minutes',
    liters_short: 'L',
    liters_per_min: 'L/min',
    liters_per_day: 'L/day',
    gallons_short: 'gal',

    // Auth View
    back_home: 'Back to Home',
    auth_login_sub: 'Sign in to access your private farm records and IoT dashboard.',
    auth_register_sub: 'Create your farmer account to save plots, ESP32 devices, and irrigation history.',
    auth_reset_sub: 'Enter your registered email to receive a password reset link.',
    auth_google_btn: 'Continue with Google Account',
    auth_google_hint: 'Fastest way to sign in — works with Gmail and institutional Google accounts.',
    auth_or_email: 'or use email & password',
    auth_show_email_form: 'Use Email & Password instead',
    auth_hide_email_form: 'Hide Email & Password form',
    auth_use_google_now: 'Sign in with Google instead',
    auth_tab_login: 'Farmer Login',
    auth_tab_register: 'Register Farmer',
    auth_full_name: 'Full Name *',
    auth_full_name_ph: 'e.g., Ramesh Gowda',
    auth_email: 'Email Address *',
    auth_email_ph: 'farmer@example.com',
    auth_password: 'Password *',
    auth_password_ph: 'Minimum 6 characters',
    auth_forgot: 'Forgot password?',
    auth_phone: 'Phone (Optional)',
    auth_language: 'Preferred Language',
    auth_location: 'Farm Location *',
    auth_location_ph: 'Village / Taluk, Mysuru District',
    auth_submit_login: 'Sign In with Email',
    auth_submit_register: 'Create Farmer Account',
    auth_submit_reset: 'Send Password Reset Link',
    auth_return_login: 'Return to login',
    auth_demo_btn: 'Open Demo Sandbox (Local Simulation — No Account Needed)',
    auth_demo_note: 'Demo Sandbox runs locally with Mysuru farm simulation data and does not create a Firebase session.',
    auth_err_email: 'Please enter a valid email address.',
    auth_err_pass: 'Password must be at least 6 characters long.',
    auth_err_name: 'Please enter your full name.',
    auth_reset_sent: 'Password reset link sent. Please check your inbox and spam folder.',
    auth_err_popup: 'Google sign-in popup was closed before completing.',
    auth_err_google: 'Unable to sign in with Google.',
    auth_err_op_not_allowed: 'Email/Password sign-in is not enabled yet in Firebase. Use Google Sign-In above, or enable Email/Password in Firebase Console.',
    auth_err_in_use: 'An account with this email already exists. Please sign in instead.',
    auth_err_invalid: 'Invalid email or password. Please check your details and try again.',
    auth_err_generic: 'Authentication failed. Please try again.',

    // Welcome starter banner
    starter_title: 'Welcome to AgriSmart AI, {name}',
    starter_verified_sub: 'Create your custom farm in My Farm, or generate a ready-to-test Mysuru starter farm in one click.',
    starter_unverified_sub: 'Verify your email address first so Cloud Firestore can save your farms and readings.',
    starter_btn: 'Load Mysuru Starter Farm (2 Plots)',

    // Dashboard Overview
    dash_empty_title: 'Set up your first farm and field',
    dash_empty_sub: 'Add your farm location, tank capacity, and crop plot (Paddy, Ragi, Sugarcane, Coconut, Vegetables) to start monitoring soil moisture.',
    dash_empty_btn: 'Go to My Farm',
    dash_mode_label: 'Mode',
    dash_sensor_offline_title: 'Sensor Offline — Automatic Irrigation Paused',
    dash_sensor_offline_hw: 'No fresh heartbeat from the paired ESP32 device. Outdated values are not used for automatic decisions.',
    dash_sensor_offline_sim: 'Simulated sensor is currently toggled offline. Reconnect in Soil Moisture to resume readings.',
    dash_inspect_sensor: 'Inspect Sensor',
    dash_target_band: 'Target {min}–{max}%',
    dash_air_label: 'Air',
    dash_rain_chance: 'Rain chance {pct}%',
    dash_capacity: 'Cap. {vol}',
    dash_baseline_day: 'Baseline {vol}/day',
    dash_ai_rec_label: 'AI Advisor Recommendation',
    dash_suggested_action: 'Suggested action',
    dash_explain_gemini: 'Explain with AI',
    dash_quick_sub: 'Software pump simulation & field controls',
    dash_adjust_sensor: 'Adjust Sensor',
    dash_esp32_setup: 'ESP32 Setup',
    dash_moisture_history: 'Soil Moisture History — {field}',
    dash_weekly_water: 'Weekly Water Usage vs Baseline',
    dash_weekly_water_sub: 'Simulated pump logs vs configured daily baseline ({vol})',
    dash_chart_moisture: 'Soil Moisture (%)',
    dash_chart_baseline: 'Baseline (L)',
    dash_chart_used: 'Water Used (L)',
    dash_recent_irrigation: 'Recent Irrigation Activities',
    dash_view_control: 'View Control',
    dash_no_logs: 'No irrigation cycles recorded yet. Start a pump cycle to track water usage.',
    dash_recent_notifs: 'Recent Notifications',
    dash_view_all: 'View All',
    dash_no_notifs: 'All clear. Soil, weather, and tank alerts will appear here.',
    dash_field_fallback: 'Field',
    device_id_auto_label: 'Unique Device ID',
    device_id_auto_hint: 'Generated securely on the server after registration (e.g. esp32-a1b2c3d4e5f6)',
  },
  kn: {
    brand: 'AgriSmart AI',
    tagline: 'ಸ್ಮಾರ್ಟ್ ನೀರು. ಆರೋಗ್ಯಕರ ಬೆಳೆಗಳು. ಉತ್ತಮ ಕೃಷಿ.',
    nav_home: 'ಮುಖಪುಟ',
    nav_technology: 'ತಂತ್ರಜ್ಞಾನ',
    nav_solutions: 'ಪರಿಹಾರಗಳು',
    nav_how_it_works: 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
    nav_about: 'ನಮ್ಮ ಬಗ್ಗೆ',
    nav_login: 'ಲಾಗಿನ್',
    nav_get_started: 'ಪ್ರಾರಂಭಿಸಿ',

    // Required exact Kannada dashboard labels
    nav_dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    nav_farm: 'ನನ್ನ ಹೊಲ',
    nav_soil: 'ಮಣ್ಣಿನ ತೇವಾಂಶ',
    nav_advisor: 'AI ಸಲಹೆಗಾರ',
    nav_weather: 'ಹವಾಮಾನ',
    nav_irrigation: 'ನೀರಾವರಿ',
    nav_devices: 'ESP32 ಸಾಧನಗಳು',
    nav_analytics: 'ನೀರಿನ ಬಳಕೆ',
    nav_notifications: 'ಅಧಿಸೂಚನೆಗಳು',
    nav_assistant: 'ಕೃಷಿ ಮಿತ್ರ | Krishi Mitra',
    nav_profile: 'ರೈತ ಪ್ರೊಫೈಲ್',
    nav_settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    sign_out: 'ಲಾಗ್ ಔಟ್',
    exit_demo: 'ಡೆಮೊ ಮೋಡ್ ನಿಲ್ಲಿಸಿ',
    demo_sandbox_label: 'ಡೆಮೊ ಮೋಡ್ (ಸ್ಥಳೀಯ ಅಭ್ಯಾಸ)',
    demo_sandbox_short: 'ಡೆಮೊ ಮೋಡ್ (ಸ್ಥಳೀಯ)',
    firebase_synced: 'ಕ್ಲೌಡ್ ಉಳಿಸಲಾಗಿದೆ',
    alerts_count: 'ಅಧಿಸೂಚನೆಗಳು ({count})',

    // Common & KPI labels
    welcome: 'ನಮಸ್ಕಾರ',
    simulated_badge: 'ಸಿಮ್ಯುಲೇಷನ್ ಡೇಟಾ (ಅಭ್ಯಾಸ)',
    hardware_badge: 'ನೇರ ESP32 ಹಾರ್ಡ್‌ವೇರ್',
    soil_moisture: 'ಮಣ್ಣಿನ ತೇವಾಂಶ',
    temperature: 'ತಾಪಮಾನ',
    soil_temp: 'ಮಣ್ಣಿನ ತಾಪಮಾನ',
    air_humidity: 'ಗಾಳಿಯ ಆರ್ದ್ರತೆ',
    tank_level: 'ನೀರಿನ ಮಟ್ಟ',
    pump_status: 'ನೀರಾವರಿ',
    water_today: 'ಇಂದಿನ ನೀರಿನ ಬಳಕೆ',
    sensor_status: 'ಸೆನ್ಸರ್ ಸ್ಥಿತಿ',
    pump_running: 'ಚಾಲನೆಯಲ್ಲಿದೆ (ಸಿಮ್)',
    pump_idle: 'ನಿಂತಿದೆ',
    sensor_online: 'ಸಂಪರ್ಕದಲ್ಲಿದೆ',
    sensor_offline: 'ಸಂಪರ್ಕ ಕಡಿತಗೊಂಡಿದೆ',
    last_update: 'ಕೊನೆಯ ನವೀಕರಣ',
    no_data: 'ಮಾಹಿತಿ ಇಲ್ಲ',
    quick_actions: 'ತ್ವರಿತ ಕ್ರಿಯೆಗಳು',
    run_advisor: 'AI ಸಲಹೆ ಪಡೆಯಿರಿ',
    start_pump: 'ಪಂಪ್ ಪ್ರಾರಂಭಿಸಿ',
    stop_pump: 'ಪಂಪ್ ನಿಲ್ಲಿಸಿ',
    add_field: 'ಹೊಸ ತಾಕು ಸೇರಿಸಿ',
    add_farm: 'ಹೊಸ ಹೊಲ ಸೇರಿಸಿ',
    save_changes: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
    saving: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ...',
    cancel: 'ರದ್ದುಮಾಡಿ',
    confirm: 'ದೃಢೀಕರಿಸಿ',
    delete: 'ಅಳಿಸಿ',
    active: 'ಆಯ್ಕೆಯಾಗಿದೆ',
    select: 'ಆಯ್ಕೆಮಾಡಿ',
    loading_init: 'AgriSmart AI ಪ್ರಾರಂಭವಾಗುತ್ತಿದೆ...',
    loading_workspace: 'ನಿಮ್ಮ ಹೊಲದ ಮಾಹಿತಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    area_acres: 'ಎಕರೆ',
    area_hectares: 'ಹೆಕ್ಟೇರ್',
    minutes_short: 'ನಿಮಿಷ',
    minutes_full: 'ನಿಮಿಷಗಳು',
    liters_short: 'ಲೀ',
    liters_per_min: 'ಲೀ/ನಿ',
    liters_per_day: 'ಲೀ/ದಿನ',
    gallons_short: 'ಗ್ಯಾಲನ್',

    // Auth View
    back_home: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    auth_login_sub: 'ನಿಮ್ಮ ಹೊಲದ ಮಾಹಿತಿ ಮತ್ತು ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ನೋಡಲು ಲಾಗಿನ್ ಆಗಿ.',
    auth_register_sub: 'ನಿಮ್ಮ ಹೊಲ, ಬೆಳೆ ತಾಕುಗಳು ಮತ್ತು ನೀರಾವರಿ ದಾಖಲೆಗಳನ್ನು ಉಳಿಸಲು ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ.',
    auth_reset_sub: 'ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಪಡೆಯಲು ನಿಮ್ಮ ಇಮೇಲ್ ನಮೂದಿಸಿ.',
    auth_google_btn: 'Google ಖಾತೆಯೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ',
    auth_google_hint: 'ವೇಗವಾದ ಲಾಗಿನ್ — Gmail ಮತ್ತು ಕಾಲೇಜು/ಸಂಸ್ಥೆಯ Google ಖಾತೆಗಳೊಂದಿಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ.',
    auth_or_email: 'ಅಥವಾ ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಬಳಸಿ',
    auth_show_email_form: 'ಬದಲಾಗಿ ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಬಳಸಿ',
    auth_hide_email_form: 'ಇಮೇಲ್ ಫಾರ್ಮ್ ಮರೆಮಾಡಿ',
    auth_use_google_now: 'Google ಮೂಲಕ ಈಗಲೇ ಲಾಗಿನ್ ಆಗಿ',
    auth_tab_login: 'ರೈತ ಲಾಗಿನ್',
    auth_tab_register: 'ಹೊಸ ರೈತ ನೋಂದಣಿ',
    auth_full_name: 'ಪೂರ್ಣ ಹೆಸರು *',
    auth_full_name_ph: 'ಉದಾ: ರಮೇಶ್ ಗೌಡ',
    auth_email: 'ಇಮೇಲ್ ವಿಳಾಸ *',
    auth_email_ph: 'farmer@example.com',
    auth_password: 'ಪಾಸ್‌ವರ್ಡ್ *',
    auth_password_ph: 'ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳು',
    auth_forgot: 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?',
    auth_phone: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)',
    auth_language: 'ಆದ್ಯತೆಯ ಭಾಷೆ',
    auth_location: 'ಹೊಲದ ಸ್ಥಳ / ಗ್ರಾಮ *',
    auth_location_ph: 'ಉದಾ: ನಂಜನಗೂಡು, ಮೈಸೂರು ಜಿಲ್ಲೆ',
    auth_submit_login: 'ಇಮೇಲ್ ಮೂಲಕ ಲಾಗಿನ್ ಆಗಿ',
    auth_submit_register: 'ರೈತ ಖಾತೆ ರಚಿಸಿ',
    auth_submit_reset: 'ಪಾಸ್‌ವರ್ಡ್ ಲಿಂಕ್ ಕಳುಹಿಸಿ',
    auth_return_login: 'ಲಾಗಿನ್‌ಗೆ ಹಿಂತಿರುಗಿ',
    auth_demo_btn: 'ಡೆಮೊ ಮೋಡ್ ತೆರೆಯಿರಿ (ಖಾತೆ ಇಲ್ಲದೆ ಮೈಸೂರು ಹೊಲದ ಅಭ್ಯಾಸ)',
    auth_demo_note: 'ಡೆಮೊ ಮೋಡ್ ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ಮಾತ್ರ ಚಾಲನೆಯಾಗುತ್ತದೆ; ಯಾವುದೇ ಖಾತೆ ಅಗತ್ಯವಿಲ್ಲ.',
    auth_err_email: 'ದಯವಿಟ್ಟು ಸರಿಯಾದ ಇಮೇಲ್ ವಿಳಾಸ ನಮೂದಿಸಿ.',
    auth_err_pass: 'ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳನ್ನು ಹೊಂದಿರಬೇಕು.',
    auth_err_name: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.',
    auth_reset_sent: 'ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಕಳುಹಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ಇಮೇಲ್ ಪರಿಶೀಲಿಸಿ.',
    auth_err_popup: 'Google ಲಾಗಿನ್ ಪೂರ್ಣಗೊಳ್ಳುವ ಮುನ್ನ ಮುಚ್ಚಲಾಗಿದೆ.',
    auth_err_google: 'Google ಮೂಲಕ ಲಾಗಿನ್ ಆಗಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    auth_err_op_not_allowed: 'ಇಮೇಲ್ ಲಾಗಿನ್ ಇನ್ನೂ ಸಕ್ರಿಯವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೇಲಿನ Google ಲಾಗಿನ್ ಬಳಸಿ.',
    auth_err_in_use: 'ಈ ಇಮೇಲ್‌ನಲ್ಲಿ ಈಗಾಗಲೇ ಖಾತೆ ಇದೆ. ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಆಗಿ.',
    auth_err_invalid: 'ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    auth_err_generic: 'ಲಾಗಿನ್ ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',

    // Welcome starter banner
    starter_title: 'AgriSmart AI ಗೆ ಸ್ವಾಗತ, {name}',
    starter_verified_sub: 'ನನ್ನ ಹೊಲ ವಿಭಾಗದಲ್ಲಿ ನಿಮ್ಮ ಹೊಲ ಸೇರಿಸಿ, ಅಥವಾ ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಮೈಸೂರು ಮಾದರಿ ಹೊಲವನ್ನು ಪ್ರಾರಂಭಿಸಿ.',
    starter_unverified_sub: 'ನಿಮ್ಮ ಹೊಲದ ಮಾಹಿತಿಯನ್ನು ಕ್ಲೌಡ್‌ನಲ್ಲಿ ಉಳಿಸಲು ಮೊದಲು ನಿಮ್ಮ ಇಮೇಲ್ ದೃಢೀಕರಿಸಿ.',
    starter_btn: 'ಮೈಸೂರು ಮಾದರಿ ಹೊಲ ಲೋಡ್ ಮಾಡಿ (2 ತಾಕುಗಳು)',

    // Dashboard Overview
    dash_empty_title: 'ನಿಮ್ಮ ಮೊದಲ ಹೊಲ ಮತ್ತು ಬೆಳೆ ತಾಕು ಸೇರಿಸಿ',
    dash_empty_sub: 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು AI ನೀರಾವರಿ ಸಲಹೆ ಪಡೆಯಲು ನಿಮ್ಮ ಹೊಲದ ಸ್ಥಳ, ಟ್ಯಾಂಕ್ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ಬೆಳೆ (ಭತ್ತ, ರಾಗಿ, ಕಬ್ಬು, ತೆಂಗು, ತರಕಾರಿ) ಸೇರಿಸಿ.',
    dash_empty_btn: 'ನನ್ನ ಹೊಲಕ್ಕೆ ಹೋಗಿ',
    dash_mode_label: 'ಮೋಡ್',
    dash_sensor_offline_title: 'ಸೆನ್ಸರ್ ಸಂಪರ್ಕ ಕಡಿತಗೊಂಡಿದೆ — ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ',
    dash_sensor_offline_hw: 'ಜೋಡಿಸಲಾದ ESP32 ಸಾಧನದಿಂದ ಹೊಸ ಮಾಹಿತಿ ಬಂದಿಲ್ಲ. ಸುರಕ್ಷತೆಗಾಗಿ ಹಳೆಯ ಡೇಟಾ ಬಳಸುವುದಿಲ್ಲ.',
    dash_sensor_offline_sim: 'ಸಿಮ್ಯುಲೇಷನ್ ಸೆನ್ಸರ್ ಆಫ್‌ಲೈನ್ ಆಗಿದೆ. ಮಣ್ಣಿನ ತೇವಾಂಶ ಪುಟದಲ್ಲಿ ಮತ್ತೆ ಸಂಪರ್ಕಿಸಿ.',
    dash_inspect_sensor: 'ಸೆನ್ಸರ್ ಪರಿಶೀಲಿಸಿ',
    dash_target_band: 'ಗುರಿ {min}–{max}%',
    dash_air_label: 'ಗಾಳಿ',
    dash_rain_chance: 'ಮಳೆ ಸಾಧ್ಯತೆ {pct}%',
    dash_capacity: 'ಸಾಮರ್ಥ್ಯ {vol}',
    dash_baseline_day: 'ಸಾಮಾನ್ಯ ಬಳಕೆ {vol}/ದಿನ',
    dash_ai_rec_label: 'AI ಸಲಹೆಗಾರ ಶಿಫಾರಸು',
    dash_suggested_action: 'ಮುಂದಿನ ಕ್ರಮ',
    dash_explain_gemini: 'AI ವಿವರಣೆ ನೋಡಿ',
    dash_quick_sub: 'ಪಂಪ್ ಸಿಮ್ಯುಲೇಷನ್ ಮತ್ತು ಹೊಲದ ನಿಯಂತ್ರಣಗಳು',
    dash_adjust_sensor: 'ಸೆನ್ಸರ್ ಬದಲಾಯಿಸಿ',
    dash_esp32_setup: 'ESP32 ಸೆಟಪ್',
    dash_moisture_history: 'ಮಣ್ಣಿನ ತೇವಾಂಶದ ಇತಿಹಾಸ — {field}',
    dash_weekly_water: 'ವಾರದ ನೀರಿನ ಬಳಕೆ ಮತ್ತು ಸಾಮಾನ್ಯ ಮಿತಿ',
    dash_weekly_water_sub: 'ದಾಖಲಾದ ನೀರಿನ ಬಳಕೆ ಮತ್ತು ದಿನದ ಸಾಮಾನ್ಯ ಮಿತಿ ({vol})',
    dash_chart_moisture: 'ಮಣ್ಣಿನ ತೇವಾಂಶ (%)',
    dash_chart_baseline: 'ಸಾಮಾನ್ಯ ಮಿತಿ (ಲೀ)',
    dash_chart_used: 'ಬಳಸಿದ ನೀರು (ಲೀ)',
    dash_recent_irrigation: 'ಇತ್ತೀಚಿನ ನೀರಾವರಿ ಚಟುವಟಿಕೆಗಳು',
    dash_view_control: 'ನೀರಾವರಿ ನಿಯಂತ್ರಣ',
    dash_no_logs: 'ಇನ್ನೂ ಯಾವುದೇ ನೀರಾವರಿ ದಾಖಲಾಗಿಲ್ಲ. ನೀರಿನ ಬಳಕೆ ನೋಡಲು ಪಂಪ್ ಪ್ರಾರಂಭಿಸಿ.',
    dash_recent_notifs: 'ಇತ್ತೀಚಿನ ಅಧಿಸೂಚನೆಗಳು',
    dash_view_all: 'ಎಲ್ಲಾ ನೋಡಿ',
    dash_no_notifs: 'ಎಲ್ಲವೂ ಸರಿಯಾಗಿದೆ. ಮಣ್ಣು, ಮಳೆ ಮತ್ತು ನೀರಿನ ಮಟ್ಟದ ಸೂಚನೆಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.',
    dash_field_fallback: 'ತಾಕು',
    device_id_auto_label: 'ವಿಶಿಷ್ಟ ಸಾಧನ ID',
    device_id_auto_hint: 'ನೋಂದಣಿಯ ನಂತರ ಸರ್ವರ್‌ನಿಂದ ಸುರಕ್ಷಿತವಾಗಿ ಸ್ವಯಂ ರಚನೆಯಾಗುತ್ತದೆ (esp32-...)',
  },
};

export function t(
  lang: LanguageCode,
  key: string,
  params?: Record<string, string | number>
): string {
  let str = TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    });
  }
  return str;
}

export function getLocale(lang: LanguageCode): string {
  return lang === 'kn' ? 'kn-IN' : 'en-IN';
}

export function formatNum(lang: LanguageCode, value: number, digits = 0): string {
  return new Intl.NumberFormat(getLocale(lang), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatTime(lang: LanguageCode, dateOrMs: number | string | Date, withSec = false): string {
  const d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(getLocale(lang), {
    hour: '2-digit',
    minute: '2-digit',
    ...(withSec ? { second: '2-digit' } : {}),
  });
}

export function formatDate(
  lang: LanguageCode,
  dateOrMs: number | string | Date,
  options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }
): string {
  const d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(getLocale(lang), options);
}

export function formatDateTime(lang: LanguageCode, dateOrMs: number | string | Date): string {
  const d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(getLocale(lang), {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatVolume(lang: LanguageCode, liters: number, units: UnitSystem = 'metric'): string {
  if (units === 'imperial') {
    return `${formatNum(lang, Math.round(liters * 0.264172))} ${t(lang, 'gallons_short')}`;
  }
  return `${formatNum(lang, Math.round(liters))} ${t(lang, 'liters_short')}`;
}

export function formatTemperature(
  lang: LanguageCode,
  celsius: number | null | undefined,
  units: UnitSystem = 'metric'
): string {
  if (typeof celsius !== 'number' || Number.isNaN(celsius)) return '—';
  if (units === 'imperial') return `${((celsius * 9) / 5 + 32).toFixed(1)} °F`;
  return `${celsius.toFixed(1)} °C`;
}

const CROP_LABELS: Record<CropType, { en: string; kn: string }> = {
  Rice: { en: 'Paddy (Rice)', kn: 'ಭತ್ತ' },
  Ragi: { en: 'Ragi (Finger Millet)', kn: 'ರಾಗಿ' },
  Sugarcane: { en: 'Sugarcane', kn: 'ಕಬ್ಬು' },
  Coconut: { en: 'Coconut', kn: 'ತೆಂಗು' },
  Maize: { en: 'Maize', kn: 'ಮೆಕ್ಕೆಜೋಳ' },
  Tomato: { en: 'Tomato', kn: 'ಟೊಮೆಟೊ' },
  Groundnut: { en: 'Groundnut', kn: 'ಶೇಂಗಾ' },
  Vegetables: { en: 'Vegetables', kn: 'ತರಕಾರಿಗಳು' },
  Wheat: { en: 'Wheat', kn: 'ಗೋಧಿ' },
  Other: { en: 'Other Crop', kn: 'ಇತರೆ ಬೆಳೆ' },
};

export function cropLabel(lang: LanguageCode, crop: CropType): string {
  return CROP_LABELS[crop]?.[lang] || crop;
}

const SOIL_LABELS: Record<SoilType, { en: string; kn: string }> = {
  'Red soil': { en: 'Red Soil', kn: 'ಕೆಂಪು ಮಣ್ಣು' },
  'Black soil': { en: 'Black Soil', kn: 'ಕಪ್ಪು ಮಣ್ಣು' },
  Loamy: { en: 'Loamy Soil', kn: 'ಗೋಡು ಮಣ್ಣು' },
  Clay: { en: 'Clay Soil', kn: 'ಜೇಡಿ ಮಣ್ಣು' },
  Sandy: { en: 'Sandy Soil', kn: 'ಮರಳು ಮಣ್ಣು' },
  Silty: { en: 'Silty Soil', kn: 'ಮೆಕ್ಕಲು ಮಣ್ಣು' },
};

export function soilLabel(lang: LanguageCode, soil: SoilType): string {
  return SOIL_LABELS[soil]?.[lang] || soil;
}

const STAGE_LABELS: Record<GrowthStage, { en: string; kn: string }> = {
  Germination: { en: 'Germination', kn: 'ಮೊಳಕೆ ಹಂತ' },
  Vegetative: { en: 'Vegetative Growth', kn: 'ಬೆಳವಣಿಗೆ ಹಂತ' },
  Flowering: { en: 'Flowering', kn: 'ಹೂವು ಬಿಡುವ ಹಂತ' },
  'Grain Filling': { en: 'Grain / Fruit Filling', kn: 'ಕಾಳು / ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ' },
  Maturity: { en: 'Maturity / Harvest', kn: 'ಕಟಾವು ಹಂತ' },
};

export function stageLabel(lang: LanguageCode, stage: GrowthStage): string {
  return STAGE_LABELS[stage]?.[lang] || stage;
}

export function operatingModeLabel(lang: LanguageCode, mode: OperatingMode): string {
  if (lang === 'kn') {
    if (mode === 'SIMULATION') return 'ಸಿಮ್ಯುಲೇಷನ್';
    if (mode === 'HARDWARE') return 'ಹಾರ್ಡ್‌ವೇರ್ (ESP32)';
    return 'ಹೈಬ್ರಿಡ್';
  }
  if (mode === 'SIMULATION') return 'Simulation';
  if (mode === 'HARDWARE') return 'Hardware (ESP32)';
  return 'Hybrid';
}

export function pumpModeLabel(lang: LanguageCode, mode: 'MANUAL' | 'AUTOMATIC'): string {
  if (lang === 'kn') return mode === 'AUTOMATIC' ? 'ಸ್ವಯಂಚಾಲಿತ' : 'ಕೈಯಾರೆ (Manual)';
  return mode === 'AUTOMATIC' ? 'Automatic' : 'Manual';
}

export function logStatusLabel(lang: LanguageCode, status: 'RUNNING' | 'COMPLETED' | 'STOPPED'): string {
  if (lang === 'kn') {
    if (status === 'COMPLETED') return 'ಪೂರ್ಣಗೊಂಡಿದೆ';
    if (status === 'RUNNING') return 'ಚಾಲನೆಯಲ್ಲಿದೆ';
    return 'ನಿಲ್ಲಿಸಲಾಗಿದೆ';
  }
  if (status === 'COMPLETED') return 'Completed';
  if (status === 'RUNNING') return 'Running';
  return 'Stopped';
}

export function moistureStatusLabel(
  lang: LanguageCode,
  status: 'DRY' | 'BELOW_TARGET' | 'OPTIMAL' | 'ABOVE_TARGET'
): string {
  if (lang === 'kn') {
    switch (status) {
      case 'DRY':
        return 'ಒಣಗಿದೆ (ನೀರು ಅಗತ್ಯ)';
      case 'BELOW_TARGET':
        return 'ಗುರಿಗಿಂತ ಕಡಿಮೆ';
      case 'OPTIMAL':
        return 'ಸೂಕ್ತ ಮಟ್ಟ';
      case 'ABOVE_TARGET':
        return 'ಹೆಚ್ಚು ತೇವಾಂಶ';
    }
  }
  switch (status) {
    case 'DRY':
      return 'Dry (Action Needed)';
    case 'BELOW_TARGET':
      return 'Below Target';
    case 'OPTIMAL':
      return 'Optimal Range';
    case 'ABOVE_TARGET':
      return 'Above Target (Wet)';
  }
}

export function decisionTitle(
  lang: LanguageCode,
  decision: IrrigationDecisionCode,
  durationMin = 0,
  volumeText = ''
): string {
  if (lang === 'kn') {
    switch (decision) {
      case 'IRRIGATE_NOW':
        return durationMin > 0
          ? `ನೀರಾವರಿ ಅಗತ್ಯವಿದೆ (~${durationMin} ನಿಮಿಷ / ${volumeText})`
          : 'ಈಗ ಹೊಲಕ್ಕೆ ನೀರು ಹಾಯಿಸಲು ಸಲಹೆ';
      case 'DELAY_RAIN':
        return 'ನೀರಾವರಿ ಮುಂದೂಡಿ — ಮಳೆಯ ಮುನ್ಸೂಚನೆ ಇದೆ';
      case 'CHECK_TANK_LOW':
        return 'ಟ್ಯಾಂಕ್ ನೀರಿನ ಮಟ್ಟ ಕಡಿಮೆ — ಮೊದಲು ಟ್ಯಾಂಕ್ ತುಂಬಿಸಿ';
      case 'SENSOR_UNAVAILABLE':
        return 'ಸೆನ್ಸರ್ ಸಂಪರ್ಕ ಇಲ್ಲ — ಸ್ವಯಂಚಾಲಿತ ನೀರಾವರಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ';
      default:
        return 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಸೂಕ್ತವಾಗಿದೆ — ಈಗ ನೀರು ಬೇಡ';
    }
  }
  switch (decision) {
    case 'IRRIGATE_NOW':
      return durationMin > 0
        ? `Irrigation Recommended (~${durationMin} min / ${volumeText})`
        : 'Recommendation: Irrigate Field Now';
    case 'DELAY_RAIN':
      return 'Hold Irrigation — Rainfall Expected';
    case 'CHECK_TANK_LOW':
      return 'Tank Critically Low — Refill Before Irrigating';
    case 'SENSOR_UNAVAILABLE':
      return 'Sensor Unavailable — Automatic Control Paused';
    default:
      return 'Soil Moisture Optimal — No Irrigation Needed';
  }
}

export function weatherCodeLabel(lang: LanguageCode, code: number | null): string {
  if (code === null || !Number.isFinite(code)) {
    return lang === 'kn' ? 'ಮಾಹಿತಿ ಇಲ್ಲ' : 'No data';
  }
  if (lang === 'kn') {
    if (code === 0) return 'ಶುಭ್ರ ಆಕಾಶ';
    if (code <= 3) return 'ಭಾಗಶಃ ಮೋಡ ಕವಿದಿದೆ';
    if (code <= 48) return 'ಮಂಜು / ಇಬ್ಬನಿ';
    if (code <= 57) return 'ತುಂತುರು ಮಳೆ';
    if (code <= 67) return 'ಸಾಧಾರಣ ಮಳೆ';
    if (code <= 82) return 'ಭಾರಿ ಮಳೆ';
    if (code >= 95) return 'ಗುಡುಗು ಸಹಿತ ಮಳೆ';
    return 'ಮೋಡ ಕವಿದ ವಾತಾವರಣ';
  }
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Fog / Mist';
  if (code <= 57) return 'Light Drizzle';
  if (code <= 67) return 'Rain Showers';
  if (code <= 82) return 'Heavy Rain';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy';
}

export function severityLabel(lang: LanguageCode, severity: 'info' | 'warning' | 'critical'): string {
  if (lang === 'kn') {
    if (severity === 'critical') return 'ತುರ್ತು';
    if (severity === 'warning') return 'ಎಚ್ಚರಿಕೆ';
    return 'ಮಾಹಿತಿ';
  }
  if (severity === 'critical') return 'Critical';
  if (severity === 'warning') return 'Warning';
  return 'Info';
}
