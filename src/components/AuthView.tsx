import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Loader2,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../data/translations';
import { auth, googleProvider } from '../lib/firebase';
import { LanguageCode } from '../types';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';

export interface PendingRegistrationMeta {
  fullName: string;
  phone: string;
  farmLocation: string;
  preferredLanguage: LanguageCode;
}

interface AuthViewProps {
  initialMode?: 'login' | 'register';
  onBack: () => void;
  onEnterDemo: () => void;
  onRegistrationMeta: (meta: PendingRegistrationMeta) => void;
}

type AuthMode = 'login' | 'register' | 'reset';

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode = 'login',
  onBack,
  onEnterDemo,
  onRegistrationMeta,
}) => {
  const { language, setLanguage } = useLanguage();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [farmLocation, setFarmLocation] = useState(
    language === 'kn' ? 'ಮೈಸೂರು, ಕರ್ನಾಟಕ' : 'Mysuru, Karnataka'
  );
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(language);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [showEmailProviderHint, setShowEmailProviderHint] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);

  useEffect(() => {
    setPreferredLanguage(language);
  }, [language]);

  // Complete Google redirect sign-in if returning from mobile browser redirect
  useEffect(() => {
    getRedirectResult(auth).catch((err: any) => {
      if (!err?.code) return;
      if (err.code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setError(
          language === 'kn'
            ? `ಈ ಡೊಮೇನ್ (${host}) Firebase Authorized Domains ಪಟ್ಟಿಯಲ್ಲಿಲ್ಲ. ದಯವಿಟ್ಟು Firebase Console ನಲ್ಲಿ ಸೇರಿಸಿ.`
            : `This domain (${host}) is not listed in Firebase Authorized Domains. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (err.code === 'auth/network-request-failed') {
        setError(
          language === 'kn'
            ? 'ಮೊಬೈಲ್ ಡೇಟಾ ಅಥವಾ ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ದುರ್ಬಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
            : 'Network error while signing in. Please check your mobile data or Wi-Fi and try again.'
        );
      }
    });
  }, [language]);

  const handleGoogleLogin = async () => {
    setError('');
    setInfoMsg('');
    setShowEmailProviderHint(false);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      const code = err?.code || '';
      // Automatically fall back to redirect flow when Android/mobile browsers block popups
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: any) {
          setError(redirectErr?.message || t(language, 'auth_err_google'));
        }
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(t(language, 'auth_err_popup'));
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setError(
          language === 'kn'
            ? `ಈ ಡೊಮೇನ್ (${host}) Firebase Authorized Domains ಪಟ್ಟಿಯಲ್ಲಿಲ್ಲ. Firebase Console → Authentication → Settings → Authorized domains ನಲ್ಲಿ "${host}" ಸೇರಿಸಿ.`
            : `This domain (${host}) is not authorized in Firebase yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/network-request-failed') {
        setError(
          language === 'kn'
            ? 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ದುರ್ಬಲವಾಗಿದೆ. ನಿಮ್ಮ ಮೊಬೈಲ್ ಡೇಟಾ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
            : 'Network connection failed. Check your mobile data or Wi-Fi and try again.'
        );
      } else {
        setError(err?.message || t(language, 'auth_err_google'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setShowEmailProviderHint(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError(t(language, 'auth_err_email'));
      return;
    }

    setLoading(true);
    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setInfoMsg(t(language, 'auth_reset_sent'));
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        setError(t(language, 'auth_err_pass'));
        setLoading(false);
        return;
      }

      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      } else {
        if (fullName.trim().length < 2) {
          setError(t(language, 'auth_err_name'));
          setLoading(false);
          return;
        }
        setLanguage(preferredLanguage);
        onRegistrationMeta({
          fullName: fullName.trim(),
          phone: phone.trim(),
          farmLocation: farmLocation.trim() || 'Mysuru, Karnataka',
          preferredLanguage,
        });
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        await sendEmailVerification(cred.user).catch(() => {});
      }
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setShowEmailProviderHint(true);
        setError(t(language, 'auth_err_op_not_allowed'));
      } else if (code === 'auth/email-already-in-use') {
        setError(t(language, 'auth_err_in_use'));
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError(t(language, 'auth_err_invalid'));
      } else if (code === 'auth/network-request-failed') {
        setError(
          language === 'kn'
            ? 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ದುರ್ಬಲವಾಗಿದೆ. ನಿಮ್ಮ ಮೊಬೈಲ್ ಡೇಟಾ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
            : 'Network connection failed. Check your mobile data or Wi-Fi and try again.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setError(
          language === 'kn'
            ? `ಈ ಡೊಮೇನ್ (${host}) Firebase Authorized Domains ಪಟ್ಟಿಯಲ್ಲಿಲ್ಲ.`
            : `Domain "${host}" must be added to Firebase Authorized Domains.`
        );
      } else {
        setError(err?.message || t(language, 'auth_err_generic'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8F5] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto">
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4A5B50] hover:text-[#143D22] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {t(language, 'back_home')}
          </button>
          <LanguageSwitcher language={language} onChange={setLanguage} compact />
        </div>

        <div className="bg-white border border-[#DCE5DA] rounded-xl p-7 sm:p-8">
          <div className="mb-3">
            <BrandLogo variant="dark" size="md" />
          </div>
          <p className="text-sm text-[#5E7064] mb-6 leading-relaxed">
            {mode === 'login'
              ? t(language, 'auth_login_sub')
              : mode === 'register'
                ? t(language, 'auth_register_sub')
                : t(language, 'auth_reset_sub')}
          </p>

          {/* Primary Firebase Google Auth */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {t(language, 'auth_google_btn')}
          </button>
          <p className="text-[11px] text-[#5E7064] text-center mt-2">
            {t(language, 'auth_google_hint')}
          </p>

          {error && (
            <div className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-2 flex-1">
                <p>{error}</p>
                {showEmailProviderHint && (
                  <>
                    <p className="text-red-700">
                      {language === 'kn'
                        ? 'Firebase Console → Authentication → Sign-in method ನಲ್ಲಿ Email/Password ಸಕ್ರಿಯಗೊಳಿಸಬಹುದು.'
                        : 'To enable Email/Password: open Firebase Console → Authentication → Sign-in method → enable Email/Password.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={loading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1E5631] text-white font-medium text-xs hover:bg-[#143D22] cursor-pointer"
                    >
                      {t(language, 'auth_use_google_now')}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {infoMsg && (
            <div className="mt-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{infoMsg}</p>
            </div>
          )}

          {/* Optional Email & Password Toggle */}
          <div className="mt-5">
            <button
              type="button"
              onClick={() => {
                setShowEmailForm((prev) => !prev);
                setError('');
                setInfoMsg('');
                setShowEmailProviderHint(false);
              }}
              className="w-full py-2 px-3 rounded-lg border border-[#E2EAE0] text-xs font-medium text-[#4A5B50] hover:bg-[#F7FAF6] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>
                {showEmailForm
                  ? t(language, 'auth_hide_email_form')
                  : t(language, 'auth_show_email_form')}
              </span>
              {showEmailForm ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {showEmailForm && (
            <div className="mt-5 pt-5 border-t border-[#E5ECE4]">
              {/* Mode Tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F5F1] rounded-lg mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfoMsg('');
                  }}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-[#142019] shadow-xs'
                      : 'text-[#5E7064] hover:text-[#142019]'
                  }`}
                >
                  {t(language, 'auth_tab_login')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setInfoMsg('');
                  }}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-[#142019] shadow-xs'
                      : 'text-[#5E7064] hover:text-[#142019]'
                  }`}
                >
                  {t(language, 'auth_tab_register')}
                </button>
              </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                  {t(language, 'auth_full_name')}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t(language, 'auth_full_name_ph')}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5631]/25 focus:border-[#1E5631]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {t(language, 'auth_email')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t(language, 'auth_email_ph')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5631]/25 focus:border-[#1E5631]"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#2C3E32]">
                    {t(language, 'auth_password')}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError('');
                        setInfoMsg('');
                      }}
                      className="text-xs text-[#1E5631] hover:underline cursor-pointer"
                    >
                      {t(language, 'auth_forgot')}
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t(language, 'auth_password_ph')}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5631]/25 focus:border-[#1E5631]"
                />
              </div>
            )}

            {mode === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                      {t(language, 'auth_phone')}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5631]/25 focus:border-[#1E5631]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                      {t(language, 'auth_language')}
                    </label>
                    <select
                      value={preferredLanguage}
                      onChange={(e) => {
                        const next = e.target.value as LanguageCode;
                        setPreferredLanguage(next);
                        setLanguage(next);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E5631]/25 focus:border-[#1E5631]"
                    >
                      <option value="kn">ಕನ್ನಡ (Kannada)</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                    {t(language, 'auth_location')}
                  </label>
                  <input
                    type="text"
                    required
                    value={farmLocation}
                    onChange={(e) => setFarmLocation(e.target.value)}
                    placeholder={t(language, 'auth_location_ph')}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5631]/25 focus:border-[#1E5631]"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg border border-[#1E5631] text-[#1E5631] font-medium text-sm hover:bg-[#E8F5E9] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login'
                ? t(language, 'auth_submit_login')
                : mode === 'register'
                  ? t(language, 'auth_submit_register')
                  : t(language, 'auth_submit_reset')}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-center text-xs text-[#5E7064] hover:text-[#143D22] cursor-pointer"
              >
                {t(language, 'auth_return_login')}
              </button>
            )}
          </form>
            </div>
          )}

          {/* Clearly Labelled Demo Sandbox */}
          <div className="mt-6 pt-5 border-t border-[#E5ECE4]">
            <button
              type="button"
              onClick={onEnterDemo}
              className="w-full py-2.5 px-4 rounded-lg bg-[#F2F6F1] border border-[#DCE5DA] text-[#2A3D31] text-xs font-medium hover:bg-[#E8F0E6] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <FlaskConical className="w-4 h-4 text-[#1E5631] shrink-0" />
              <span>{t(language, 'auth_demo_btn')}</span>
            </button>
            <p className="text-[11px] text-[#6E7F74] text-center mt-2">
              {t(language, 'auth_demo_note')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
