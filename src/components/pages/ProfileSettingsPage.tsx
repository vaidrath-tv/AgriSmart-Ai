import React, { useEffect, useState } from 'react';
import { CheckCircle2, LogOut, MapPin, Save, ShieldCheck } from 'lucide-react';
import { operatingModeLabel, t } from '../../data/translations';
import {
  Farm,
  FarmBoundarySavePayload,
  LanguageCode,
  OperatingMode,
  UnitSystem,
  UserProfile,
} from '../../types';
import { FarmBoundaryMap } from '../FarmBoundaryMap';

interface ProfileSettingsPageProps {
  language: LanguageCode;
  section: 'profile' | 'settings';
  profile: UserProfile;
  selectedFarm?: Farm | null;
  isDemoSandbox: boolean;
  emailVerified: boolean;
  onResendVerification?: () => Promise<void>;
  onSaveProfile: (updated: UserProfile) => Promise<void>;
  onSaveFarmBoundary?: (farmId: string, boundary: FarmBoundarySavePayload) => Promise<void>;
  onGoToMyFarm?: () => void;
  onSignOut: () => Promise<void>;
}

export const ProfileSettingsPage: React.FC<ProfileSettingsPageProps> = ({
  language,
  section,
  profile,
  selectedFarm,
  isDemoSandbox,
  emailVerified,
  onResendVerification,
  onSaveProfile,
  onSaveFarmBoundary,
  onGoToMyFarm,
  onSignOut,
}) => {
  const isKn = language === 'kn';
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone || '');
  const [farmLocation, setFarmLocation] = useState(profile.farmLocation || '');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(language);
  const [units, setUnits] = useState<UnitSystem>(profile.units);
  const [operatingMode, setOperatingMode] = useState<OperatingMode>(profile.operatingMode);
  const [notificationsEnabled, setNotificationsEnabled] = useState(profile.notificationsEnabled);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setPreferredLanguage(language);
  }, [language]);

  useEffect(() => {
    setOperatingMode(profile.operatingMode);
  }, [profile.operatingMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedNotice('');
    if (!fullName.trim()) {
      setError(isKn ? 'ಪೂರ್ಣ ಹೆಸರು ಖಾಲಿ ಇರಬಾರದು.' : 'Full name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile({
        ...profile,
        fullName: fullName.trim(),
        phone: phone.trim(),
        farmLocation: farmLocation.trim(),
        preferredLanguage,
        units,
        operatingMode,
        notificationsEnabled,
      });
      setSavedNotice(
        preferredLanguage === 'kn'
          ? 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ.'
          : 'Your profile and preferences have been saved.'
      );
    } catch (err: any) {
      setError(
        err?.message ||
          (isKn ? 'ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.' : 'Unable to save preferences.')
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="pb-5 border-b border-[#DCE5DA]">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
          {section === 'profile'
            ? t(language, 'nav_profile')
            : t(language, 'nav_settings')}
        </h1>
        <p className="text-sm text-[#5E7064] mt-1">
          {section === 'profile'
            ? isKn
              ? 'ನಿಮ್ಮ ರೈತ ಖಾತೆಯ ವಿವರಗಳು ಮತ್ತು ಹೊಲದ ಸ್ಥಳವನ್ನು ನಿರ್ವಹಿಸಿ.'
              : 'Manage your farmer account details and default farm location.'
            : isKn
              ? 'ಭಾಷೆ (ಕನ್ನಡ / English), ಅಳತೆ ಘಟಕಗಳು, ಸೆನ್ಸರ್ ಮೋಡ್ ಮತ್ತು ಅಧಿಸೂಚನೆಗಳನ್ನು ಹೊಂದಿಸಿ.'
              : 'Configure language (Kannada / English), units, operating mode, and notification preferences.'}
        </p>
      </div>

      {!isDemoSandbox && !emailVerified && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
          <div>
            <p className="font-semibold">
              {isKn ? 'ಇಮೇಲ್ ದೃಢೀಕರಣ ಬಾಕಿ ಇದೆ' : 'Email Verification Pending'}
            </p>
            <p className="mt-0.5">
              {isKn
                ? 'ನಿಮ್ಮ ಹೊಲದ ದಾಖಲೆಗಳನ್ನು ಕ್ಲೌಡ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಲು ದಯವಿಟ್ಟು ಇಮೇಲ್ ದೃಢೀಕರಿಸಿ.'
                : 'Please verify your email address so Cloud Firestore allows saving your private farm records.'}
            </p>
          </div>
          {onResendVerification && (
            <button
              onClick={() => void onResendVerification()}
              className="px-3.5 py-2 rounded-lg bg-white border border-amber-300 font-medium hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isKn ? 'ದೃಢೀಕರಣ ಇಮೇಲ್ ಮತ್ತೆ ಕಳುಹಿಸಿ' : 'Resend Verification Email'}
            </button>
          )}
        </div>
      )}

      {savedNotice && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {savedNotice}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2C3E32] mb-1">
              {isKn ? 'ಪೂರ್ಣ ಹೆಸರು' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2C3E32] mb-1">
              {isKn ? 'ಇಮೇಲ್ ವಿಳಾಸ' : 'Email Address'}
            </label>
            <input
              type="email"
              disabled
              value={profile.email}
              className="w-full px-3.5 py-2 rounded-lg border border-[#E5ECE4] bg-[#F6F8F5] text-sm text-[#5E7064]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2C3E32] mb-1">
              {isKn ? 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ' : 'Phone Number'}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 12345"
              className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2C3E32] mb-1">
              {isKn ? 'ಹೊಲದ ಸ್ಥಳ / ಗ್ರಾಮ' : 'Default Farm Location'}
            </label>
            <input
              type="text"
              value={farmLocation}
              onChange={(e) => setFarmLocation(e.target.value)}
              placeholder={isKn ? 'ನಂಜನಗೂಡು, ಮೈಸೂರು ಜಿಲ್ಲೆ' : 'Mysuru, Karnataka'}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#EEF2ED] grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2C3E32] mb-1">
              {isKn ? 'ಆ್ಯಪ್ ಭಾಷೆ' : 'Interface Language'}
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm bg-white"
            >
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C3E32] mb-1">
              {isKn ? 'ಅಳತೆ ಘಟಕಗಳು' : 'Measurement Units'}
            </label>
            <select
              value={units}
              onChange={(e) => setUnits(e.target.value as UnitSystem)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm bg-white"
            >
              <option value="metric">
                {isKn ? 'ಮೆಟ್ರಿಕ್ (°C, ಲೀಟರ್)' : 'Metric (°C, Liters)'}
              </option>
              <option value="imperial">
                {isKn ? 'ಇಂಪೀರಿಯಲ್ (°F, ಗ್ಯಾಲನ್)' : 'Imperial (°F, Gallons)'}
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C3E32] mb-1">
              {isKn ? 'ಸೆನ್ಸರ್ ಕಾರ್ಯ ಮೋಡ್' : 'Sensor Operating Mode'}
            </label>
            <select
              value={operatingMode}
              onChange={(e) => setOperatingMode(e.target.value as OperatingMode)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CED9CC] text-sm bg-white"
            >
              <option value="SIMULATION">{operatingModeLabel(language, 'SIMULATION')}</option>
              <option value="HYBRID">{operatingModeLabel(language, 'HYBRID')}</option>
              <option value="HARDWARE">{operatingModeLabel(language, 'HARDWARE')}</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-3 pt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) => setNotificationsEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#1E5631]"
          />
          <span className="text-sm text-[#142019]">
            {isKn
              ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ, ಮಳೆ, ನೀರಿನ ಮಟ್ಟ ಮತ್ತು ಪಂಪ್ ಅಧಿಸೂಚನೆಗಳನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ'
              : 'Enable automatic moisture, rainfall, tank level, and pump alerts'}
          </span>
        </label>

        <div className="pt-4 border-t border-[#EEF2ED] flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? t(language, 'saving') : t(language, 'save_changes')}
          </button>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 text-red-800 text-sm font-medium hover:bg-red-100 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {isDemoSandbox ? t(language, 'exit_demo') : t(language, 'sign_out')}
          </button>
        </div>
      </form>

      {section === 'profile' && (
        <section
          aria-label={isKn ? 'ಭೂಮಿ ಗುರುತಿಸಿ — ನನ್ನ ಹೊಲದ ನಕ್ಷೆ' : 'Mark my land — My Farm Map'}
          className="bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="pb-3 border-b border-[#EEF2ED]">
            <h2 className="font-display text-lg font-semibold text-[#142019] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#dc2626]" />
              <span>
                {isKn ? 'ಭೂಮಿ ಗುರುತಿಸಿ — ನನ್ನ ಹೊಲದ ನಕ್ಷೆ' : 'Mark my land — My Farm Map'}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-[#5E7064] mt-0.5">
              {selectedFarm
                ? isKn
                  ? `${selectedFarm.name} ಹೊಲದ ಗಡಿಯನ್ನು ಉಪಗ್ರಹ ನಕ್ಷೆಯಲ್ಲಿ ಗುರುತಿಸಿ ಅಥವಾ ಪರಿಶೀಲಿಸಿ.`
                  : `View or draw the satellite boundary for ${selectedFarm.name}.`
                : isKn
                  ? 'ನಕ್ಷೆಯಲ್ಲಿ ಭೂಮಿ ಗುರುತಿಸುವ ಮೊದಲು "ನನ್ನ ಹೊಲ" ವಿಭಾಗದಲ್ಲಿ ನಿಮ್ಮ ಹೊಲವನ್ನು ನೋಂದಾಯಿಸಿ.'
                  : 'Register a farm in My Farm first so you can draw and save its boundary.'}
            </p>
          </div>

          {selectedFarm && onSaveFarmBoundary ? (
            <FarmBoundaryMap
              key={selectedFarm.id}
              language={language}
              mode="standalone"
              farmName={selectedFarm.name}
              initialBoundaryGeoJson={selectedFarm.boundaryGeoJson}
              initialCenter={
                typeof selectedFarm.latitude === 'number' &&
                typeof selectedFarm.longitude === 'number'
                  ? { lat: selectedFarm.latitude, lng: selectedFarm.longitude }
                  : null
              }
              onSaveBoundary={async (payload) => {
                await onSaveFarmBoundary(selectedFarm.id, payload);
              }}
            />
          ) : (
            onGoToMyFarm && (
              <button
                type="button"
                onClick={onGoToMyFarm}
                className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] cursor-pointer"
              >
                {isKn ? 'ನನ್ನ ಹೊಲಕ್ಕೆ ಹೋಗಿ' : 'Go to My Farm'}
              </button>
            )
          )}
        </section>
      )}

      <div className="bg-white border border-[#DCE5DA] rounded-xl p-5 flex items-start gap-3 text-xs text-[#4A5B50]">
        <ShieldCheck className="w-5 h-5 text-[#1E5631] shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-[#142019]">
            {isKn ? 'ಖಾತೆ ಮತ್ತು ಡೇಟಾ ಸುರಕ್ಷತೆ' : 'Account Data Privacy'}
          </p>
          <p className="mt-0.5">
            {isDemoSandbox
              ? isKn
                ? 'ನೀವು ಪ್ರಸ್ತುತ ಸ್ಥಳೀಯ ಡೆಮೊ ಮೋಡ್‌ನಲ್ಲಿದ್ದೀರಿ. ನಿಮ್ಮ ಹೊಲದ ದಾಖಲೆಗಳನ್ನು ಕ್ಲೌಡ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಲು ಲಾಗಿನ್ ಆಗಿ.'
                : 'You are currently in Local Demo Sandbox Mode. Sign in with Firebase Authentication to store private farm records in Cloud Firestore.'
              : isKn
                ? `Firebase ದೃಢೀಕರಣದೊಂದಿಗೆ ಲಾಗಿನ್ ಆಗಿದೆ (${profile.uid.slice(0, 10)}…). ನಿಮ್ಮ ಎಲ್ಲಾ ಹೊಲ, ತಾಕು, ESP32 ಸಾಧನ ಮತ್ತು ನೀರಾವರಿ ದಾಖಲೆಗಳು ನಿಮಗೆ ಮಾತ್ರ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತವೆ.`
                : `Signed in via Firebase Authentication (${profile.uid.slice(0, 10)}…). Cloud Firestore security rules isolate all farms, fields, ESP32 devices, and logs strictly to your UID.`}
          </p>
        </div>
      </div>
    </div>
  );
};
