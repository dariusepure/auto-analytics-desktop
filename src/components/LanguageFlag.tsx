import { useState } from 'react';

export default function LanguageFlag({ code }: { code: 'gb' | 'us' | 'ro' }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    <img
      src={`https://flagcdn.com/w40/${code}.png`}
      alt={code.toUpperCase()}
      onError={() => setFailed(true)}
      style={{
        width: '18px',
        height: '13px',
        objectFit: 'cover',
        borderRadius: '3px',
        border: '1px solid var(--border-color)',
        flexShrink: 0,
        display: 'block',
      }}
    />
  );
}
