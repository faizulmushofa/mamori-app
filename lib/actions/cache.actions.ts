import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IncidentItem } from '../types/incident.types.ts';

const INCIDENTS_CACHE_KEY = 'mamori.cache.incidents.v1';
const UPVOTES_CACHE_KEY = 'mamori.cache.upvotes.v1';
const THEME_CACHE_KEY = 'mamori.pref.theme.v1';

export type CachedThemePreference = 'system' | 'light' | 'dark';

const memoryFallback = new Map<string, string>();

async function safeGetItem(key: string): Promise<string | null> {
  try {
    if (AsyncStorage && typeof AsyncStorage.getItem === 'function') {
      return await AsyncStorage.getItem(key);
    }
  } catch {
    // Fallback aman untuk lingkungan Node test runner / non-native
  }
  return memoryFallback.get(key) ?? null;
}

async function safeSetItem(key: string, value: string): Promise<void> {
  memoryFallback.set(key, value);
  try {
    if (AsyncStorage && typeof AsyncStorage.setItem === 'function') {
      await AsyncStorage.setItem(key, value);
    }
  } catch {
    // Disimpan di memoryFallback bila bridge belum aktif
  }
}

/**
 * Menyaring entri mock/lokal lama agar cache perangkat hanya berisi data valid dari Supabase.
 */
export function sanitizeCachedIncidents(items: IncidentItem[]): IncidentItem[] {
  return items.filter((item) => {
    if (!item || typeof item.id !== 'string') return false;
    if (item.id.startsWith('inc-')) return false;
    if (
      typeof item.photoUrl === 'string' &&
      (item.photoUrl.includes('images.unsplash.com') ||
        item.photoUrl.includes('i.pravatar.cc'))
    ) {
      return false;
    }
    return true;
  });
}

export async function saveCachedIncidents(items: IncidentItem[]): Promise<void> {
  const clean = sanitizeCachedIncidents(items);
  await safeSetItem(INCIDENTS_CACHE_KEY, JSON.stringify(clean));
}

export async function loadCachedIncidents(): Promise<IncidentItem[] | null> {
  const raw = await safeGetItem(INCIDENTS_CACHE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const clean = sanitizeCachedIncidents(parsed as IncidentItem[]);
    if (clean.length !== parsed.length) {
      await saveCachedIncidents(clean);
    }
    return clean;
  } catch {
    return null;
  }
}

export async function saveCachedUpvotes(
  upvotedMap: Record<string, boolean>
): Promise<void> {
  await safeSetItem(UPVOTES_CACHE_KEY, JSON.stringify(upvotedMap));
}

export async function loadCachedUpvotes(): Promise<Record<string, boolean>> {
  const raw = await safeGetItem(UPVOTES_CACHE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveThemePreference(
  pref: CachedThemePreference
): Promise<void> {
  await safeSetItem(THEME_CACHE_KEY, pref);
}

export async function loadThemePreference(): Promise<CachedThemePreference> {
  const raw = await safeGetItem(THEME_CACHE_KEY);
  if (raw === 'light' || raw === 'dark' || raw === 'system') {
    return raw;
  }
  return 'system';
}
