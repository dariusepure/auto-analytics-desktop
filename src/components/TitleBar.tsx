import { useEffect, useState } from 'react';
import { Copy, Minus, Square, X } from 'lucide-react';

interface IpcBridge {
  send?: (channel: string, ...args: unknown[]) => void;
  invoke?: (channel: string, ...args: unknown[]) => Promise<unknown>;
  on?: (channel: string, listener: (...args: unknown[]) => void) => void;
  off?: (channel: string, listener: (...args: unknown[]) => void) => void;
}

function getIpc(): IpcBridge | undefined {
  return (window as unknown as { ipcRenderer?: IpcBridge }).ipcRenderer;
}

export default function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const ipc = getIpc();
    if (!ipc) return;

    ipc.invoke?.('window-is-maximized').then((val) => {
      if (typeof val === 'boolean') setIsMaximized(val);
    });

    const onChange = (val: unknown) => {
      if (typeof val === 'boolean') setIsMaximized(val);
    };
    ipc.on?.('window-maximized', onChange);
    return () => {
      ipc.off?.('window-maximized', onChange);
    };
  }, []);

  const ipc = getIpc();
  if (!ipc) return null;

  return (
    <header
      style={{
        height: '36px',
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingLeft: '14px',
        userSelect: 'none',
        flexShrink: 0,
        WebkitAppRegion: 'drag',
      } as React.CSSProperties}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <img
          src="/logo.jpg"
          alt="Auto Analytics"
          style={{ width: '18px', height: '18px', borderRadius: '5px', objectFit: 'cover' }}
        />
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.01em' }}>
          Auto Analytics
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          height: '100%',
          WebkitAppRegion: 'no-drag',
        } as React.CSSProperties}
      >
        <button
          type="button"
          onClick={() => ipc.send?.('window-minimize')}
          title="Minimize"
          className="titlebar-btn"
          style={{
            width: '44px',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          onClick={() => ipc.send?.('window-maximize')}
          title={isMaximized ? 'Restore' : 'Maximize'}
          className="titlebar-btn"
          style={{
            width: '44px',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          {isMaximized ? <Copy size={12} /> : <Square size={12} />}
        </button>
        <button
          type="button"
          onClick={() => ipc.send?.('window-close')}
          title="Close"
          className="titlebar-btn titlebar-close"
          style={{
            width: '46px',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={15} />
        </button>
      </div>
    </header>
  );
}
