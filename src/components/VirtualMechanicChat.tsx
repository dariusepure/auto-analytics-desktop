import { useEffect, useState } from 'react';
import { Bot, Send, Trash2 } from 'lucide-react';
import { getCarDisplayName, type Car } from '../models/Car';
import type { CarSubcollectionsData, DiagnosisMessage } from '../models/CarDetails';
import { useLanguage } from '../i18n/LanguageContext';
import { addDiagnosisMessage, clearDiagnosisMessages } from '../services/carsService';
import { askGemini, type GeminiChatMessage } from '../services/geminiService';

interface VirtualMechanicChatProps {
  uid: string | null;
  car: Car;
  details: CarSubcollectionsData;
  initialMessages: DiagnosisMessage[];
  onMessagesChanged?: () => void;
}

function toChatMessages(list: DiagnosisMessage[]): GeminiChatMessage[] {
  return list.map((m) => ({
    role: m.isUser ? 'user' : 'assistant',
    text: m.text,
  }));
}

export default function VirtualMechanicChat({
  uid,
  car,
  details,
  initialMessages,
  onMessagesChanged,
}: VirtualMechanicChatProps) {
  const { t } = useLanguage();
  const quickPrompts = [t('quickPrompt1'), t('quickPrompt2'), t('quickPrompt3')];
  const [messages, setMessages] = useState<GeminiChatMessage[]>(() =>
    toChatMessages(initialMessages)
  );
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMessages(toChatMessages(initialMessages));
  }, [car.id, initialMessages]);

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
    }
  };

  const handleClear = async () => {
    if (messages.length === 0) return;
    if (!window.confirm('Clear Virtual Mechanic conversation for this car?')) return;
    setMessages([]);
    if (uid) {
      await clearDiagnosisMessages(uid, car.id);
      onMessagesChanged?.();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {/* Quick Prompt Chips + Clear */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(prompt)}
              style={{
                padding: '5px 10px',
                borderRadius: '9999px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--accent-text)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: sending ? 'not-allowed' : 'pointer',
              }}
            >
              {prompt}
            </button>
          ))}
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            title="Clear conversation"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              borderRadius: '9999px',
              border: '1px solid var(--danger-border)',
              backgroundColor: 'var(--danger-bg)',
              color: 'var(--danger-text)',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Trash2 size={12} /> {t('clear')}
          </button>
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
            fontSize: '12px',
          }}
        >
          {error}
        </div>
      )}

      {/* Messages Box */}
      <div
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '14px',
          minHeight: '200px',
          maxHeight: '380px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '36px 10px', fontSize: '13px' }}>
            <Bot size={28} color="var(--accent-text)" style={{ marginBottom: '6px' }} />
            <div>
              {t('askMechanicPrompt')} <strong>{getCarDisplayName(car)}</strong>.
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '82%',
                padding: '9px 13px',
                borderRadius: '12px',
                backgroundColor: msg.role === 'user' ? 'var(--accent)' : 'var(--bg-card-soft)',
                color: msg.role === 'user' ? '#ffffff' : 'var(--text-primary)',
                fontSize: '13px',
                lineHeight: 1.45,
                whiteSpace: 'pre-wrap',
              }}
            >
              {msg.text}
            </div>
          ))
        )}
      </div>

      {/* Chat Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        style={{ display: 'flex', gap: '8px' }}
      >
        <input
          type="text"
          placeholder={`${t('askAboutPlaceholder')} ${getCarDisplayName(car)}...`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          style={{
            flex: 1,
            padding: '11px 15px',
            borderRadius: '9999px',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-input)',
            color: 'var(--text-primary)',
            fontSize: '13.5px',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          style={{
            padding: '11px 18px',
            borderRadius: '9999px',
            border: 'none',
            backgroundColor: 'var(--accent)',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: '13.5px',
            cursor: sending || !input.trim() ? 'not-allowed' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Send size={14} />
          {sending ? '...' : t('send')}
        </button>
      </form>
    </div>
  );
}
