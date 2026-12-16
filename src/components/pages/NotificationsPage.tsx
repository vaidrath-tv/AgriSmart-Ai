import React, { useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { formatDateTime, severityLabel, t } from '../../data/translations';
import { AppNotification, LanguageCode } from '../../types';

interface NotificationsPageProps {
  language: LanguageCode;
  notifications: AppNotification[];
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onClearAll: () => Promise<void>;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  language,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
}) => {
  const isKn = language === 'kn';
  const [filter, setFilter] = useState<'all' | 'unread' | 'critical'>('all');

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'critical') return n.severity === 'critical' || n.severity === 'warning';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            {t(language, 'nav_notifications')}
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? 'ಒಣ ಮಣ್ಣು, ಮಳೆ ಮುನ್ಸೂಚನೆ, ಕಡಿಮೆ ನೀರಿನ ಮಟ್ಟ, ಪಂಪ್ ಚಾಲನೆ ಮತ್ತು ಸೆನ್ಸರ್ ಸಂಪರ್ಕದ ಸ್ವಯಂಚಾಲಿತ ಸೂಚನೆಗಳು.'
              : 'Automated alerts for dry soil, rainfall forecasts, low tank levels, pump events, and sensor disconnections.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void onMarkAllRead()}
            disabled={notifications.every((n) => n.read)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CED9CC] bg-white text-xs font-medium text-[#2A3D31] hover:bg-[#F2F6F1] disabled:opacity-40 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            {isKn ? 'ಎಲ್ಲವನ್ನೂ ಓದಿದಂತೆ ಗುರುತಿಸಿ' : 'Mark All Read'}
          </button>
          <button
            onClick={() => void onClearAll()}
            disabled={notifications.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {isKn ? 'ಎಲ್ಲಾ ಅಳಿಸಿ' : 'Clear Notifications'}
          </button>
        </div>
      </div>

      <div className="inline-flex p-1 bg-[#EBF0EA] rounded-lg">
        {(
          [
            {
              id: 'all',
              label: isKn ? `ಎಲ್ಲಾ (${notifications.length})` : `All (${notifications.length})`,
            },
            {
              id: 'unread',
              label: isKn
                ? `ಓದದವು (${notifications.filter((n) => !n.read).length})`
                : `Unread (${notifications.filter((n) => !n.read).length})`,
            },
            {
              id: 'critical',
              label: isKn
                ? `ಎಚ್ಚರಿಕೆ ಮತ್ತು ತುರ್ತು (${notifications.filter((n) => n.severity !== 'info').length})`
                : `Warnings & Critical (${notifications.filter((n) => n.severity !== 'info').length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              filter === tab.id ? 'bg-white text-[#143D22] shadow-xs' : 'text-[#4A5B50]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE5DA] rounded-xl p-12 text-center">
          <Bell className="w-8 h-8 text-[#5E7064] mx-auto mb-3" />
          <p className="text-sm font-medium text-[#142019]">
            {isKn ? 'ಈ ವಿಭಾಗದಲ್ಲಿ ಯಾವುದೇ ಅಧಿಸೂಚನೆಗಳಿಲ್ಲ' : 'No notifications in this view'}
          </p>
          <p className="text-xs text-[#5E7064] mt-1">
            {isKn
              ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಕಡಿಮೆ ಮಾಡಿದಾಗ ಅಥವಾ ಪಂಪ್ ಪ್ರಾರಂಭಿಸಿದಾಗ ನೇರ ಅಧಿಸೂಚನೆಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.'
              : 'Try lowering simulated soil moisture or starting the simulated pump to see real-time alerts.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE5DA] rounded-xl divide-y divide-[#EEF2ED]">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.read ? 'opacity-75' : 'bg-[#F9FBF9]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-semibold uppercase ${
                      n.severity === 'critical'
                        ? 'text-red-700'
                        : n.severity === 'warning'
                          ? 'text-amber-700'
                          : 'text-[#1E5631]'
                    }`}
                  >
                    {severityLabel(language, n.severity)}
                  </span>
                  <span aria-hidden="true" className="text-[#94A599]">
                    ·
                  </span>
                  <span className="text-[#5E7064] font-mono tabular-nums">
                    {formatDateTime(language, n.createdAtMs)}
                  </span>
                  {!n.read && (
                    <>
                      <span aria-hidden="true" className="text-[#94A599]">
                        ·
                      </span>
                      <span className="font-semibold text-[#1E5631]">
                        {isKn ? 'ಹೊಸದು' : 'Unread'}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-[#142019]">{n.title}</h3>
                <p className="text-xs text-[#4A5B50] leading-relaxed">{n.message}</p>
              </div>
              {!n.read && (
                <button
                  onClick={() => void onMarkRead(n.id)}
                  className="px-3 py-1.5 rounded-lg border border-[#CED9CC] bg-white text-xs font-medium text-[#2A3D31] hover:bg-[#F2F6F1] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isKn ? 'ಓದಿದ್ದೇನೆ' : 'Mark Read'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
