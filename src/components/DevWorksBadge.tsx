const DEVWORKS_URL = 'https://dariusdevworks.com';

function openDevWorksSite() {
  const ipc = (
    window as unknown as {
      ipcRenderer?: { invoke: (ch: string, arg?: unknown) => Promise<unknown> };
    }
  ).ipcRenderer;

  if (ipc?.invoke) {
    ipc.invoke('open-external', DEVWORKS_URL);
  } else {
    window.open(DEVWORKS_URL, '_blank', 'noopener,noreferrer');
  }
}

export default function DevWorksBadge({ compact = false }: { compact?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '3px',
        padding: compact ? '6px 0' : '12px 0 4px 0',
      }}
    >
      <a
        href={DEVWORKS_URL}
        onClick={(e) => {
          e.preventDefault();
          openDevWorksSite();
        }}
        style={{
          color: 'var(--accent-text)',
          fontSize: compact ? '12px' : '13px',
          fontWeight: 700,
          textDecoration: 'underline',
          cursor: 'pointer',
        }}
      >
        Developed by Darius DevWorks
      </a>
      <span
        style={{
          fontSize: '11px',
          color: 'var(--text-muted)',
          opacity: 0.75,
        }}
      >
        v{__APP_VERSION__}
      </span>
    </div>
  );
}
