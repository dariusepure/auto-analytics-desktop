import { useEffect, useState } from 'react';
import { Bot, Send, Sparkles, RefreshCw } from 'lucide-react';
import { getCarDisplayName, type Car } from '../models/Car';
import { askGemini, loadGeminiConfig, type GeminiRemoteConfig } from '../services/geminiService';

interface AiDiagnosticsProps {
  cars: Car[];
}

interface ChatItem {
  role: 'user' | 'assistant';
  text: string;
}

export default function AiDiagnostics({ cars }: AiDiagnosticsProps) {
  const [selectedCarId, setSelectedCarId] = useState<string>('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<GeminiRemoteConfig | null>(null);

  const refreshConfig = async () => {
    const cfg = await loadGeminiConfig();
    setConfig(cfg);
  };

  useEffect(() => {
    refreshConfig();
  }, []);

  useEffect(() => {
    if (!selectedCarId && cars.length > 0) {
      setSelectedCarId(cars[0].id);
    }
  }, [cars, selectedCarId]);

  const selectedCar = cars.find((c) => c.id === selectedCarId) ?? null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || sending) return;

    setError(null);
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setQuestion('');
    setSending(true);

    try {
      const reply = await askGemini(trimmed, selectedCar);
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    } catch (err: any) {
      setError(err?.message || 'Failed to get response from Gemini.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ maxWidth: '780px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Remote Config & Model Status Bar */}
      <div
        style={{
          backgroundColor: 'var(--bg-card-soft)',
          border: '1px solid var(--border-color)',
          borderRadius: '14px',
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Sparkles size={18} color="var(--accent-bright)" />
          <div style={{ fontSize: '13px' }}>
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              Gemini AI ({config?.modelName || 'gemini-2.0-flash'})
            </span>
            <span style={{ color: 'var(--text-muted)', marginLeft: '8px' }}>
              {config?.source === 'remote_config'
                ? '· Key loaded from Firebase Remote Config'
                : config?.source === 'local_override'
                ? '· Using local override key'
                : '· No API key configured yet'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={refreshConfig}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <RefreshCw size={13} /> Sync Remote Config
        </button>
      </div>

      {/* Car Context Selector */}
      {cars.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>
            Car context:
          </label>
          <select
            value={selectedCarId}
            onChange={(e) => setSelectedCarId(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-input)',
              color: 'var(--text-primary)',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {getCarDisplayName(car)} {car.year > 0 ? `(${car.year})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-text)',
            border: '1px solid var(--danger-border)',
            borderRadius: '10px',
            padding: '12px 14px',
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      )}

      {/* Chat Messages */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: '16px',
          padding: '16px',
          minHeight: '240px',
          maxHeight: '420px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px 16px' }}>
            <Bot size={36} color="var(--accent-text)" style={{ marginBottom: '10px' }} />
            <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
              Ask AI Mechanic
            </div>
            <div style={{ fontSize: '13px' }}>
              Ask about maintenance intervals, fault codes, oil specs, or diagnostics for your selected car.
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '82%',
                padding: '10px 14px',
                borderRadius: '14px',
                backgroundColor: msg.role === 'user' ? 'var(--accent)' : 'var(--bg-card-soft)',
                color: msg.role === 'user' ? '#ffffff' : 'var(--text-primary)',
                fontSize: '13px',
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
              }}
            >
              {msg.text}
            </div>
          ))
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} style={{ display: 'flex', gap: '10px' }}>
        <input
          type="text"
          placeholder="Ask Gemini about your car..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={sending}
          style={{
            flex: 1,
            padding: '12px 16px',
            borderRadius: '9999px',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-input)',
            color: 'var(--text-primary)',
            fontSize: '14px',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={sending || !question.trim()}
          style={{
            padding: '12px 20px',
            borderRadius: '9999px',
            border: 'none',
            backgroundColor: 'var(--accent)',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: '14px',
            cursor: sending || !question.trim() ? 'not-allowed' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Send size={15} />
          {sending ? 'Thinking...' : 'Ask'}
        </button>
      </form>
    </div>
  );
}
