import { useEffect, useRef, useState } from 'react';
import { Bot, Check, Copy, Send, Trash2, User, Wrench } from 'lucide-react';
import { getCarFullName, type Car } from '../models/Car';
import type { CarSubcollectionsData, DiagnosisMessage } from '../models/CarDetails';
import { useLanguage } from '../i18n/LanguageContext';
import { useUnits } from '../theme/UnitsContext';
import { addDiagnosisMessage, clearDiagnosisMessages } from '../services/carsService';
import { askGemini, type GeminiChatMessage } from '../services/geminiService';
import ConfirmDialog from './ConfirmDialog';

interface VirtualMechanicChatProps {
  uid: string | null;
  car: Car;
  details: CarSubcollectionsData;
  initialMessages: DiagnosisMessage[];
  onMessagesChanged?: () => void;
}

function renderInlineBold(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <>
      {lines.map((line, lineIdx) => {
        const headingMatch = line.match(/^\s{0,3}#{1,6}\s+(.*)$/);
        const content = headingMatch ? (
          <strong style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {renderInlineBold(headingMatch[1])}
          </strong>
        ) : (
          renderInlineBold(line)
        );
        return (
          <span key={lineIdx}>
            {content}
            {lineIdx < lines.length - 1 && '\n'}
          </span>
        );
      })}
    </>
  );
}

export default function VirtualMechanicChat({
  uid,
  car,
  details,
  initialMessages,
  onMessagesChanged,
}: VirtualMechanicChatProps) {
  const { t } = useLanguage();
  const { formatDistance } = useUnits();
  const [messages, setMessages] = useState<GeminiChatMessage[]>(() =>
    initialMessages.map((m) => ({ role: m.isUser ? 'user' : 'assistant', text: m.text }))
  );
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const lastSyncedCarIdRef = useRef<string>(car.id);

  useEffect(() => {
    if (lastSyncedCarIdRef.current !== car.id) {
      lastSyncedCarIdRef.current = car.id;
      setMessages(
        initialMessages.map((m) => ({ role: m.isUser ? 'user' : 'assistant', text: m.text }))
      );
      return;
    }
    if (!sending && initialMessages.length >= messages.length) {
      setMessages(
        initialMessages.map((m) => ({ role: m.isUser ? 'user' : 'assistant', text: m.text }))
      );
    }
  }, [car.id, initialMessages, sending, messages.length]);

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setError(null);
    const prevHistory = messages;
    const userTs = Date.now();
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setSending(true);

    try {
      if (uid) {
        await addDiagnosisMessage(uid, car.id, {
          text: trimmed,
          isUser: true,
          timestamp: userTs,
        });
      }

      const reply = await askGemini(trimmed, car, details, prevHistory);
      const botTs = Date.now();
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);

      if (uid) {
        await addDiagnosisMessage(uid, car.id, {
          text: reply,
          isUser: false,
          timestamp: botTs,
        });
        onMessagesChanged?.();
      }
    } catch (err: any) {
      setError(err?.message || 'Could not reach Virtual Mechanic.');
    } finally {
      setSending(false);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const handleClear = () => {
    if (messages.length === 0) return;
    setConfirmClearOpen(true);
  };

  const confirmClear = async () => {
    setConfirmClearOpen(false);
    setMessages([]);
    if (uid) {
      await clearDiagnosisMessages(uid, car.id);
      onMessagesChanged?.();
    }
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const latestKm = details.mileageLogs[0]?.km;
  const contextLine = [
    getCarFullName(car),
    car.year > 0 ? String(car.year) : '',
    car.fuelType || '',
    latestKm ? formatDistance(latestKm) : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Context Strip */}
      <div
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: '14px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              backgroundColor: 'var(--accent)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Wrench size={16} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {contextLine}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {details.maintenanceLogs.length} service · {details.fuelLogs.length} fuel
            </div>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 11px',
              borderRadius: '9999px',
              border: '1px solid var(--danger-border)',
              backgroundColor: 'var(--danger-bg)',
              color: 'var(--danger-text)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Trash2 size={12} /> {t('clear')}
          </button>
        )}
      </div>

      {/* Conversation Feed */}
      <div
        ref={feedRef}
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: '16px',
          padding: '16px',
          minHeight: '260px',
          maxHeight: '420px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {messages.length === 0 ? (
          <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '420px', padding: '24px 10px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-card-soft)',
                border: '1px solid var(--border-color)',
                color: 'var(--accent-bright)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '10px',
              }}
            >
              <Bot size={24} />
            </div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
              {t('virtualMechanic')}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {t('askMechanicPrompt')} <strong>{getCarFullName(car)}</strong>.
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={idx}
                className="anim-fade-slide"
                style={{
                  display: 'flex',
                  flexDirection: isUser ? 'row-reverse' : 'row',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    backgroundColor: isUser ? 'var(--accent)' : 'var(--bg-badge)',
                    color: isUser ? '#ffffff' : 'var(--accent-bright)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  {isUser ? <User size={15} /> : <Bot size={15} />}
                </div>

                <div
                  style={{
                    maxWidth: '78%',
                    padding: '11px 14px',
                    borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                    backgroundColor: isUser ? 'var(--accent)' : 'var(--bg-surface)',
                    border: isUser ? 'none' : '1px solid var(--border-color)',
                    color: isUser ? '#ffffff' : 'var(--text-primary)',
                    fontSize: '13.5px',
                    lineHeight: 1.55,
                    whiteSpace: 'pre-wrap',
                    position: 'relative',
                  }}
                >
                  <FormattedText text={msg.text} />

                  {!isUser && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.text, idx)}
                        title="Copy"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          fontSize: '11px',
                          cursor: 'pointer',
                          padding: '2px 4px',
                        }}
                      >
                        {copiedIdx === idx ? <Check size={12} color="#34d399" /> : <Copy size={12} />}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {sending && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-badge)',
                color: 'var(--accent-bright)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bot size={15} />
            </div>
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '4px 16px 16px 16px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                color: 'var(--text-muted)',
              }}
            >
              <div className="spinner" style={{ width: '14px', height: '14px', borderWidth: '2px' }} />
              <span>...</span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-text)',
            border: '1px solid var(--danger-border)',
            borderRadius: '10px',
            padding: '10px 12px',
            fontSize: '12.5px',
          }}
        >
          {error}
        </div>
      )}

      {/* Modern Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-strong)',
          borderRadius: '9999px',
          padding: '6px 6px 6px 16px',
        }}
      >
        <input
          ref={inputRef}
          type="text"
          placeholder={`${t('askAboutPlaceholder')} ${getCarFullName(car)}...`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          style={{
            flex: 1,
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--text-primary)',
            fontSize: '13.5px',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          style={{
            padding: '9px 16px',
            borderRadius: '9999px',
            border: 'none',
            backgroundColor: sending || !input.trim() ? 'var(--border-color)' : 'var(--accent)',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '13px',
            cursor: sending || !input.trim() ? 'not-allowed' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Send size={14} />
          {t('send')}
        </button>
      </form>

      <ConfirmDialog
        open={confirmClearOpen}
        message="Clear Virtual Mechanic conversation for this car?"
        confirmLabel={t('clear')}
        onConfirm={confirmClear}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
