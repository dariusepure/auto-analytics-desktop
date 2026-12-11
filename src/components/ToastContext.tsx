import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let nextToastId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = nextToastId++;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toasts.length > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: 1200,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            pointerEvents: 'none',
          }}
        >
          {toasts.map((toast) => {
            const isError = toast.type === 'error';
            const isInfo = toast.type === 'info';
            return (
              <div
                key={toast.id}
                className="anim-fade-slide"
                style={{
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '11px 16px',
                  borderRadius: '12px',
                  backgroundColor: isError ? 'var(--danger-bg)' : 'var(--bg-surface)',
                  border: `1px solid ${
                    isError
                      ? 'var(--danger-border)'
                      : isInfo
                        ? 'var(--border-strong)'
                        : 'var(--accent-bright)'
                  }`,
                  color: isError ? 'var(--danger-text)' : 'var(--text-primary)',
                  boxShadow: 'var(--card-shadow)',
                  fontSize: '13px',
                  fontWeight: 600,
                  maxWidth: '360px',
                }}
              >
                {isError ? (
                  <AlertCircle size={16} color="var(--danger-text)" style={{ flexShrink: 0 }} />
                ) : isInfo ? (
                  <Info size={16} color="var(--accent-bright)" style={{ flexShrink: 0 }} />
                ) : (
                  <CheckCircle2 size={16} color="#34d399" style={{ flexShrink: 0 }} />
                )}
                <span>{toast.message}</span>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
