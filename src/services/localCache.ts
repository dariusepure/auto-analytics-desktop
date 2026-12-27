import { invoke } from '@tauri-apps/api/core';

const isTauri = () =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

function reviveDates(_key: string, value: unknown): unknown {
  if (typeof value === 'string' && ISO_DATE_RE.test(value)) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return value;
}

export async function readLocalCache<T>(key: string): Promise<T | null> {
  try {
    let raw: string | null = null;
    if (isTauri()) {
      raw = await invoke<string | null>('read_local_cache', { key });
    } else if (typeof window !== 'undefined') {
      raw = window.localStorage.getItem(`aa_cache_${key}`);
    }
    if (!raw) return null;
    return JSON.parse(raw, reviveDates) as T;
  } catch (err) {
    console.warn(`Local cache read failed for "${key}":`, err);
    return null;
  }
}

export async function writeLocalCache<T>(key: string, value: T): Promise<void> {
  try {
    const serialized = JSON.stringify(value);
    if (isTauri()) {
      await invoke('write_local_cache', { key, value: serialized });
    } else if (typeof window !== 'undefined') {
      window.localStorage.setItem(`aa_cache_${key}`, serialized);
    }
  } catch (err) {
    console.warn(`Local cache write failed for "${key}":`, err);
  }
}

export async function deleteLocalCache(key: string): Promise<void> {
  try {
    if (isTauri()) {
      await invoke('delete_local_cache', { key });
    } else if (typeof window !== 'undefined') {
      window.localStorage.removeItem(`aa_cache_${key}`);
    }
  } catch (err) {
    console.warn(`Local cache delete failed for "${key}":`, err);
  }
}
