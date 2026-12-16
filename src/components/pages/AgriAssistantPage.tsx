import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, MessageSquare, Send, Sprout } from 'lucide-react';
import { cropLabel, formatTime, soilLabel, stageLabel } from '../../data/translations';
import { sendAgriAssistantMessage } from '../../services/api';
import {
  Farm,
  Field,
  IrrigationDecisionResult,
  LanguageCode,
  SensorReading,
} from '../../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

interface AgriAssistantPageProps {
  isDemoSandbox: boolean;
  defaultLanguage: LanguageCode;
  farm: Farm | null;
  field: Field | null;
  currentReading: SensorReading | null;
  decision: IrrigationDecisionResult | null;
}

const SUGGESTED_QUESTIONS: Record<LanguageCode, string[]> = {
  kn: [
    'ನನ್ನ ಹೊಲದಲ್ಲಿ ನೀರಿನ ಅವಶ್ಯಕತೆ ಇದೆಯೇ?',
    'ಭತ್ತ ಮತ್ತು ರಾಗಿ ಬೆಳೆಗೆ ಮಣ್ಣಿನ ತೇವಾಂಶ ಎಷ್ಟು ಇರಬೇಕು?',
    'ಮೈಸೂರು ಬೇಸಿಗೆಯಲ್ಲಿ ಕಬ್ಬು ಮತ್ತು ತೆಂಗಿಗೆ ನೀರು ಹೇಗೆ ಉಳಿಸಬಹುದು?',
    'ಇಂದಿನ AI ಸಲಹೆಯನ್ನು ಸರಳ ಕನ್ನಡದಲ್ಲಿ ವಿವರಿಸಿ.',
  ],
  en: [
    'Does my field need irrigation right now based on my current sensor readings?',
    'What is the ideal soil moisture range for Paddy, Ragi, and Coconut in Mysuru?',
    'How can I save water during hot Mysuru afternoons for Sugarcane and Vegetables?',
    'Explain how my current soil type affects watering frequency.',
  ],
};

function welcomeTextFor(lang: LanguageCode): string {
  return lang === 'kn'
    ? 'ನಮಸ್ಕಾರ! ನಾನು ಕೃಷಿ ಮಿತ್ರ (Krishi Mitra). ಮೈಸೂರು ಭಾಗದ ಬೆಳೆಗಳಾದ ಭತ್ತ, ರಾಗಿ, ಕಬ್ಬು, ತೆಂಗು, ಮೆಕ್ಕೆಜೋಳ ಮತ್ತು ತರಕಾರಿಗಳ ನೀರಾವರಿ, ಮಣ್ಣಿನ ತೇವಾಂಶ ಹಾಗೂ ನೀರು ಉಳಿಸುವ ವಿಧಾನಗಳ ಬಗ್ಗೆ ನನ್ನನ್ನು ಕೇಳಿ.'
    : 'Namaskara! I am Krishi Mitra (ಕೃಷಿ ಮಿತ್ರ). Ask me about your current soil moisture readings, irrigation advice for Mysuru crops (Paddy, Ragi, Sugarcane, Coconut, Maize, Vegetables), or simple water-saving tips.';
}

export const AgriAssistantPage: React.FC<AgriAssistantPageProps> = ({
  isDemoSandbox,
  defaultLanguage,
  farm,
  field,
  currentReading,
  decision,
}) => {
  const [chatLang, setChatLang] = useState<LanguageCode>(defaultLanguage);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: welcomeTextFor(defaultLanguage),
      timestamp: formatTime(defaultLanguage, Date.now()),
    },
  ]);

  const isKn = chatLang === 'kn';
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Sync chat language and welcome message when global app language changes
  useEffect(() => {
    setChatLang(defaultLanguage);
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' ? { ...m, text: welcomeTextFor(defaultLanguage) } : m))
    );
  }, [defaultLanguage]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;
    setError('');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: formatTime(chatLang, Date.now()),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const farmContext = field
        ? {
            farmName: farm?.name,
            farmLocation: farm?.location,
            fieldName: field.name,
            cropType: field.cropType,
            cropLabel: cropLabel(chatLang, field.cropType),
            soilType: field.soilType,
            soilLabel: soilLabel(chatLang, field.soilType),
            growthStage: field.growthStage,
            growthStageLabel: stageLabel(chatLang, field.growthStage),
            targetMoistureRange: `${field.targetMoistureMin}% - ${field.targetMoistureMax}%`,
            latestSensorReading: currentReading
              ? {
                  source: currentReading.source,
                  soilMoisturePct: currentReading.soilMoisture,
                  soilTempC: currentReading.soilTemperature,
                  airTempC: currentReading.airTemperature,
                  airHumidityPct: currentReading.airHumidity,
                  tankLevelPct: currentReading.waterTankLevel,
                  sensorFault: currentReading.sensorFault,
                }
              : null,
            latestAdvisorDecision: decision
              ? {
                  decision: decision.decision,
                  summary: decision.ruleSummary,
                  nextAction: decision.nextAction,
                  recommendedMinutes: decision.recommendedDurationMinutes,
                  estimatedWaterLiters: decision.estimatedWaterLiters,
                }
              : null,
          }
        : null;

      const res = await sendAgriAssistantMessage({
        isDemoSandbox,
        message: trimmed,
        history: messages
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, text: m.text })),
        language: chatLang,
        farmContext,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: res.reply,
          timestamp: formatTime(chatLang, Date.now()),
        },
      ]);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (err: any) {
      setError(
        err?.message ||
          (isKn
            ? 'ಈಗ ಕೃಷಿ ಮಿತ್ರ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
            : 'Unable to reach Krishi Mitra right now. Please try again shortly.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            ಕೃಷಿ ಮಿತ್ರ | Krishi Mitra
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? 'ನಿಮ್ಮ ಹೊಲದ ನಿಜವಾದ ಸೆನ್ಸರ್ ಮಾಹಿತಿ ಮತ್ತು ಬೆಳೆ ಆಧಾರಿತ AI ಕೃಷಿ ಸಹಾಯಕ.'
              : 'Bilingual AI agricultural assistant grounded in your actual field sensors and Mysuru crop profile.'}
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#EBF0EA] rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setChatLang('kn')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              chatLang === 'kn' ? 'bg-white text-[#143D22] shadow-xs' : 'text-[#4A5B50]'
            }`}
          >
            ಕನ್ನಡ
          </button>
          <button
            type="button"
            onClick={() => setChatLang('en')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              chatLang === 'en' ? 'bg-white text-[#143D22] shadow-xs' : 'text-[#4A5B50]'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Live Context & Advisory Disclaimer */}
      <div className="p-4 rounded-xl bg-[#F2F6F1] border border-[#DCE5DA] text-xs text-[#3B4C41] space-y-1.5">
        {field && (
          <p className="font-semibold text-[#143D22]">
            {isKn
              ? `ಪ್ರಸ್ತುತ ಹೊಲದ ಸಂದರ್ಭ: ${field.name} (${cropLabel('kn', field.cropType)} · ${soilLabel('kn', field.soilType)}) — ಮಣ್ಣಿನ ತೇವಾಂಶ: ${currentReading ? `${currentReading.soilMoisture.toFixed(1)}%` : 'ಲಭ್ಯವಿಲ್ಲ'}`
              : `Active Field Context: ${field.name} (${cropLabel('en', field.cropType)} · ${soilLabel('en', field.soilType)}) — Soil Moisture: ${currentReading ? `${currentReading.soilMoisture.toFixed(1)}%` : 'Unavailable'}`}
          </p>
        )}
        <p>
          {isKn
            ? 'ಕೃಷಿ ಮಿತ್ರ ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಸೆನ್ಸರ್ ಮಾಹಿತಿಯ ಆಧಾರದ ಮೇಲೆ ಮಾತ್ರ ಉತ್ತರಿಸುತ್ತದೆ (ಯಾವುದೇ ಅಂಕಿ ಊಹಿಸುವುದಿಲ್ಲ). ಬೆಳೆ ರೋಗ ಅಥವಾ ರಸಗೊಬ್ಬರ ನಿರ್ಧಾರಗಳಿಗೆ ಸ್ಥಳೀಯ ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರ / ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರವನ್ನು ಸಂಪರ್ಕಿಸಿ.'
            : 'Krishi Mitra answers strictly from your available sensor readings and never invents measurements or weather. For crop diseases or fertilizer chemistry, consult your local Mysuru Krishi Vigyan Kendra.'}
        </p>
      </div>

      {/* Chat Container */}
      <div className="bg-white border border-[#DCE5DA] rounded-xl flex flex-col h-[560px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#1E5631] text-white'
                    : 'bg-[#F6F8F5] border border-[#E4ECE3] text-[#142019]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] opacity-75 mb-1">
                  {msg.role === 'model' ? (
                    <>
                      <Sprout className="w-3.5 h-3.5" />
                      <span>{isKn ? 'ಕೃಷಿ ಮಿತ್ರ' : 'Krishi Mitra'}</span>
                    </>
                  ) : (
                    <span>{isKn ? 'ನೀವು' : 'You'}</span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{msg.timestamp}</span>
                </div>
                <div className="whitespace-pre-line">{msg.text}</div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-[#F6F8F5] border border-[#E4ECE3] rounded-xl px-4 py-3 text-xs text-[#4A5B50] inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#1E5631]" />
                {isKn ? 'ಕೃಷಿ ಮಿತ್ರ ಉತ್ತರ ಸಿದ್ಧಪಡಿಸುತ್ತಿದೆ...' : 'Krishi Mitra is preparing your answer...'}
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggested Questions */}
        <div className="px-5 py-3 border-t border-[#EEF2ED] bg-[#FAFBF9] flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS[chatLang].map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(q)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#DCE5DA] text-xs text-[#2A3D31] hover:border-[#1E5631] hover:text-[#143D22] transition-colors cursor-pointer disabled:opacity-50 text-left"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-4 border-t border-[#DCE5DA] flex items-center gap-2.5"
        >
          <MessageSquare className="w-4 h-4 text-[#6E7F74] shrink-0 hidden sm:block" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isKn
                ? 'ಉದಾ: ನನ್ನ ಹೊಲದಲ್ಲಿ ನೀರಿನ ಅವಶ್ಯಕತೆ ಇದೆಯೇ?'
                : 'Ask about soil moisture, irrigation timing, or water savings...'
            }
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5631]/25"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            {isKn ? 'ಕಳುಹಿಸಿ' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
};
