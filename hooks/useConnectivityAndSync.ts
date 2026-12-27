import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { useMamoriStore, mamoriStore } from '../stores/useMamoriStore';
import { subscribeToRealtimeIncidents } from '../lib/actions/incident.actions';
import { useAuth } from './useAuth';

/**
 * Hook Orkestrasi Global (Dipasang satu kali di RootLayout):
 * 1. Menghidrasi Zustand Store dari Supabase + Offline Cache.
 * 2. Berlangganan Supabase Realtime WebSocket dengan pembersihan otomatis (Zero Memory Leak).
 * 3. Memantau perubahan koneksi & AppState dengan pembatalan AbortController saat unmount.
 */
export function useConnectivityAndRealtimeSync() {
  const { isAuthenticated, profile, user } = useAuth();
  const hydrateStore = useMamoriStore((s) => s.hydrateStore);
  const activeUserId = user?.id ?? null;

  // 1. Hidrasi awal saat aplikasi dibuka
  useEffect(() => {
    void hydrateStore();
  }, [hydrateStore]);

  // 1b. Sinkronkan state suara (upvotedIds & resolvedVotedIds) per akun aktif
  useEffect(() => {
    void mamoriStore.getState().syncUserVotes(activeUserId);
  }, [activeUserId]);

  // 2. Langganan Supabase Realtime WebSocket + Cleanup ketat saat unmount
  useEffect(() => {
    const unsubscribeRealtime = subscribeToRealtimeIncidents(() => {
      if (!mamoriStore.getState().simulateOffline) {
        void mamoriStore.getState().refreshIncidents();
      }
    });

    return () => {
      unsubscribeRealtime();
    };
  }, []);

  // 3. Auto-sync ketika user baru saja login dan sedang online serta memiliki draf lokal
  useEffect(() => {
    let active = true;
    if (isAuthenticated && mamoriStore.getState().isOnline) {
      mamoriStore
        .getState()
        .reloadDrafts()
        .then((pending) => {
          if (active && pending.length > 0) {
            void mamoriStore.getState().syncPendingDrafts({
              reporterName: profile?.name,
            });
          }
        })
        .catch(() => {
          // Graceful fallback apabila pembacaan storage sementara tertunda
        });
    }
    return () => {
      active = false;
    };
  }, [isAuthenticated, profile?.name]);

  // 4. Listener status jaringan Browser (Web) & AppState foreground resume (iOS/Android)
  useEffect(() => {
    let active = true;
    let activeController: AbortController | null = null;
    let activeTimeout: ReturnType<typeof setTimeout> | null = null;

    const clearPendingProbe = () => {
      if (activeTimeout) {
        clearTimeout(activeTimeout);
        activeTimeout = null;
      }
      if (activeController) {
        activeController.abort();
        activeController = null;
      }
    };

    const checkConnectivityAndSync = async () => {
      if (!active || mamoriStore.getState().simulateOffline) return;

      const webOnline =
        Platform.OS === 'web' && typeof navigator !== 'undefined'
          ? navigator.onLine
          : true;

      if (!webOnline) {
        await mamoriStore.getState().setConnectivity(false);
        return;
      }

      const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const supabaseKey =
        process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      if (!supabaseUrl) return;

      clearPendingProbe();
      const controller = new AbortController();
      activeController = controller;
      activeTimeout = setTimeout(() => controller.abort(), 4500);

      try {
        const res = await fetch(`${supabaseUrl}/rest/v1/`, {
          method: 'HEAD',
          headers: supabaseKey ? { apikey: supabaseKey } : undefined,
          signal: controller.signal,
        });
        if (!active || activeController !== controller) return;
        clearPendingProbe();
        await mamoriStore.getState().setConnectivity(res.status < 500, {
          canAutoSync: isAuthenticated,
          reporterName: profile?.name,
        });
      } catch {
        if (!active || activeController !== controller) return;
        clearPendingProbe();
        await mamoriStore.getState().setConnectivity(false);
      }
    };

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void checkConnectivityAndSync();
      }
    });

    let cleanupWebListeners: (() => void) | undefined;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const onOnline = () => {
        if (!active) return;
        void mamoriStore.getState().setConnectivity(true, {
          canAutoSync: isAuthenticated,
          reporterName: profile?.name,
        });
      };
      const onOffline = () => {
        if (!active) return;
        void mamoriStore.getState().setConnectivity(false);
      };
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      cleanupWebListeners = () => {
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
      };
    }

    return () => {
      active = false;
      clearPendingProbe();
      appStateSub.remove();
      cleanupWebListeners?.();
    };
  }, [isAuthenticated, profile?.name]);
}
