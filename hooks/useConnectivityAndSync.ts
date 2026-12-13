import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { useMamoriStore, mamoriStore } from '../stores/useMamoriStore';
import { subscribeToRealtimeIncidents } from '../lib/actions/incident.actions';
import { useAuth } from './useAuth';

/**
 * Hook Orkestrasi Global Milestone 3 (Dipasang satu kali di RootLayout):
 * 1. Menghidrasi Zustand Store dari Supabase + Offline Cache.
 * 2. Berlangganan Supabase Realtime WebSocket dengan pembersihan otomatis (Zero Memory Leak).
 * 3. Memantau perubahan koneksi & AppState untuk memicu auto-sync draf offline di background.
 */
export function useConnectivityAndRealtimeSync() {
  const { isAuthenticated, profile } = useAuth();
  const hydrateStore = useMamoriStore((s) => s.hydrateStore);

  // 1. Hidrasi awal saat aplikasi dibuka
  useEffect(() => {
    hydrateStore();
  }, [hydrateStore]);

  // 2. Langganan Supabase Realtime WebSocket + Cleanup ketat saat unmount
  useEffect(() => {
    const unsubscribeRealtime = subscribeToRealtimeIncidents(() => {
      if (!mamoriStore.getState().simulateOffline) {
        mamoriStore.getState().refreshIncidents();
      }
    });

    return () => {
      unsubscribeRealtime();
    };
  }, []);

  // 3. Auto-sync ketika user baru saja login dan sedang online serta memiliki draf lokal
  useEffect(() => {
    if (isAuthenticated && mamoriStore.getState().isOnline) {
      mamoriStore.getState().reloadDrafts().then((pending) => {
        if (pending.length > 0) {
          mamoriStore.getState().syncPendingDrafts({
            reporterName: profile?.name,
          });
        }
      });
    }
  }, [isAuthenticated, profile?.name]);

  // 4. Listener status jaringan Browser (Web) & AppState foreground resume (iOS/Android)
  useEffect(() => {
    const checkConnectivityAndSync = async () => {
      if (mamoriStore.getState().simulateOffline) return;

      const webOnline =
        Platform.OS === 'web' && typeof navigator !== 'undefined'
          ? navigator.onLine
          : true;

      if (!webOnline) {
        await mamoriStore.getState().setConnectivity(false);
        return;
      }

      // Cek jangkauan ringan lewat refreshIncidents atau probe cepat
      const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const supabaseKey =
        process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      if (!supabaseUrl) return;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch(`${supabaseUrl}/rest/v1/`, {
          method: 'HEAD',
          headers: supabaseKey ? { apikey: supabaseKey } : undefined,
          signal: controller.signal,
        });
        clearTimeout(timeout);
        await mamoriStore.getState().setConnectivity(res.status < 500, {
          canAutoSync: isAuthenticated,
          reporterName: profile?.name,
        });
      } catch {
        clearTimeout(timeout);
        await mamoriStore.getState().setConnectivity(false);
      }
    };

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkConnectivityAndSync();
      }
    });

    let cleanupWebListeners: (() => void) | undefined;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const onOnline = () => {
        mamoriStore.getState().setConnectivity(true, {
          canAutoSync: isAuthenticated,
          reporterName: profile?.name,
        });
      };
      const onOffline = () => {
        mamoriStore.getState().setConnectivity(false);
      };
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      cleanupWebListeners = () => {
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
      };
    }

    return () => {
      appStateSub.remove();
      cleanupWebListeners?.();
    };
  }, [isAuthenticated, profile?.name]);
}
