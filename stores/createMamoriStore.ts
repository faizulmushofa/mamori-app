import { createStore } from 'zustand/vanilla';
import { DEFAULT_CAMPUS, type CampusZone } from '../data/campusZones.ts';
import type {
  IncidentCategory,
  IncidentItem,
  IncidentSeverity,
} from '../lib/types/incident.types.ts';
import type { Coordinates } from '../lib/types/geo.types.ts';
import type { ReportDraft } from '../lib/types/storage.types.ts';

export type DataSourceType = 'remote' | 'offline-cache';

export interface SyncBannerState {
  status: 'idle' | 'syncing' | 'completed' | 'error';
  current: number;
  total: number;
  message: string;
}

export interface SubmitIncidentInput {
  title: string;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  blocksEvacuation: boolean;
  coordinates: Coordinates;
  campusId?: CampusZone['id'];
  locationLabel?: string;
  photoUrl?: string;
  reporterId?: string;
  reporterName?: string;
}

export interface MamoriStoreDeps {
  fetchIncidents: () => Promise<{
    items: IncidentItem[];
    source: DataSourceType;
    isReachable: boolean;
  }>;
  submitIncidentRemote: (input: {
    title: string;
    description: string;
    category: IncidentCategory;
    severity: IncidentSeverity;
    blocksEvacuation: boolean;
    coordinates: Coordinates;
    locationLabel?: string;
    photoUri?: string | null;
  }) => Promise<{
    incidentId: string | null;
    photoUrl?: string | null;
    syncedRemotely: boolean;
  }>;
  toggleUpvoteRemote: (
    incidentId: string
  ) => Promise<{ upvoted: boolean; confirmationsCount: number } | null>;
  saveCachedIncidents: (items: IncidentItem[]) => Promise<void>;
  loadCachedUpvotes: () => Promise<Record<string, boolean>>;
  saveCachedUpvotes: (map: Record<string, boolean>) => Promise<void>;
  loadThemePreference?: () => Promise<'system' | 'light' | 'dark'>;
  saveThemePreference?: (pref: 'system' | 'light' | 'dark') => Promise<void>;
  listLocalDrafts: () => Promise<ReportDraft[]>;
  deleteLocalDraft: (draftId: string) => Promise<boolean | void>;
}

export interface MamoriState {
  // Single Source of Truth State Slices
  incidents: IncidentItem[];
  upvotedIds: Record<string, boolean>;
  activeCampus: CampusZone;
  isLoadingFeed: boolean;
  isRefreshing: boolean;
  isOnline: boolean;
  simulateOffline: boolean;
  dataSource: DataSourceType;
  drafts: ReportDraft[];
  isLoadingDrafts: boolean;
  syncBanner: SyncBannerState;
  themePreference: 'system' | 'light' | 'dark';

  // Pure UDF Actions (Tanpa mutasi state langsung)
  hydrateStore: () => Promise<void>;
  refreshIncidents: () => Promise<void>;
  setActiveCampus: (campus: CampusZone) => void;
  setThemePreference: (pref: 'system' | 'light' | 'dark') => Promise<void>;
  toggleUpvote: (incidentId: string) => Promise<void>;
  addOrPublishIncident: (input: SubmitIncidentInput) => Promise<{
    incident: IncidentItem;
    syncedRemotely: boolean;
  }>;
  mergeDuplicateConfirmation: (incidentId: string) => Promise<void>;
  reloadDrafts: () => Promise<ReportDraft[]>;
  removeOfflineDraft: (draftId: string) => Promise<void>;
  setConnectivity: (
    online: boolean,
    options?: { canAutoSync?: boolean; reporterName?: string }
  ) => Promise<void>;
  toggleSimulateOffline: (options?: {
    canAutoSync?: boolean;
    reporterName?: string;
  }) => Promise<void>;
  syncPendingDrafts: (options?: { reporterName?: string }) => Promise<number>;
  dismissSyncBanner: () => void;
}

const IDLE_BANNER: SyncBannerState = {
  status: 'idle',
  current: 0,
  total: 0,
  message: '',
};

function mapDraftCategoryToUi(
  cat: ReportDraft['category']
): IncidentCategory {
  if (cat === 'risiko-bencana') return 'bencana';
  return cat as IncidentCategory;
}

/**
 * Factory Store Zustand Mamori berarsitektur UDF (Unidirectional Data Flow).
 * Dipisahkan dengan dependency injection agar dapat diuji unit secara terisolasi (Sub-CPMK 12)
 * sekaligus dipakai langsung sebagai singleton store di React Native.
 */
export function createMamoriStore(deps: MamoriStoreDeps) {
  let bannerTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleBannerAutoHide = (
    setFn: (partial: Partial<MamoriState>) => void,
    delayMs = 3200
  ) => {
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      setFn({ syncBanner: IDLE_BANNER });
      bannerTimer = null;
    }, delayMs);
  };

  return createStore<MamoriState>((set, get) => ({
    incidents: [],
    upvotedIds: {},
    activeCampus: DEFAULT_CAMPUS,
    isLoadingFeed: false,
    isRefreshing: false,
    isOnline: true,
    simulateOffline: false,
    dataSource: 'remote',
    drafts: [],
    isLoadingDrafts: false,
    syncBanner: IDLE_BANNER,
    themePreference: 'system',

    hydrateStore: async () => {
      set({ isLoadingFeed: true });
      const [upvotes, draftsList, savedTheme] = await Promise.all([
        deps.loadCachedUpvotes(),
        deps.listLocalDrafts().catch(() => []),
        deps.loadThemePreference
          ? deps.loadThemePreference().catch(() => 'system' as const)
          : Promise.resolve('system' as const),
      ]);

      if (get().simulateOffline) {
        set({
          upvotedIds: upvotes,
          drafts: draftsList,
          themePreference: savedTheme,
          isOnline: false,
          dataSource: 'offline-cache',
          isLoadingFeed: false,
        });
        return;
      }

      const res = await deps.fetchIncidents();
      set({
        incidents: res.items,
        upvotedIds: upvotes,
        drafts: draftsList,
        themePreference: savedTheme,
        isOnline: res.isReachable,
        dataSource: res.source,
        isLoadingFeed: false,
      });
    },

    refreshIncidents: async () => {
      if (get().simulateOffline) {
        set({ isRefreshing: false, isOnline: false, dataSource: 'offline-cache' });
        return;
      }

      set({ isRefreshing: true });
      const res = await deps.fetchIncidents();
      set({
        incidents: res.items,
        isOnline: res.isReachable,
        dataSource: res.source,
        isRefreshing: false,
      });
    },

    setActiveCampus: (campus) => {
      set({ activeCampus: campus });
    },

    setThemePreference: async (pref) => {
      set({ themePreference: pref });
      if (deps.saveThemePreference) {
        await deps.saveThemePreference(pref);
      }
    },

    toggleUpvote: async (incidentId) => {
      const prevState = get();
      const currentlyUpvoted = Boolean(prevState.upvotedIds[incidentId]);
      const nextUpvoted = !currentlyUpvoted;

      const nextUpvoteMap: Record<string, boolean> = {
        ...prevState.upvotedIds,
      };
      if (nextUpvoted) {
        nextUpvoteMap[incidentId] = true;
      } else {
        delete nextUpvoteMap[incidentId];
      }

      const optimisticIncidents = prevState.incidents.map((item) => {
        if (item.id !== incidentId) return item;
        return {
          ...item,
          confirmationsCount: nextUpvoted
            ? item.confirmationsCount + 1
            : Math.max(0, item.confirmationsCount - 1),
        };
      });

      // 1. Optimistic UI update tanpa mutasi objek lama
      set({
        upvotedIds: nextUpvoteMap,
        incidents: optimisticIncidents,
      });
      await deps.saveCachedUpvotes(nextUpvoteMap);
      await deps.saveCachedIncidents(optimisticIncidents);

      // 2. Sinkronisasi ke Supabase jika sedang online
      if (prevState.isOnline && !prevState.simulateOffline) {
        const remote = await deps.toggleUpvoteRemote(incidentId);
        if (remote) {
          const reconciled = get().incidents.map((item) =>
            item.id === incidentId
              ? { ...item, confirmationsCount: remote.confirmationsCount }
              : item
          );
          set({ incidents: reconciled });
          await deps.saveCachedIncidents(reconciled);
        }
      }
    },

    addOrPublishIncident: async (input) => {
      const state = get();
      let remoteId: string | null = null;
      let remotePhotoUrl: string | null = null;
      let syncedRemotely = false;

      if (state.isOnline && !state.simulateOffline) {
        const res = await deps.submitIncidentRemote({
          title: input.title,
          description: input.description,
          category: input.category,
          severity: input.severity,
          blocksEvacuation: input.blocksEvacuation,
          coordinates: input.coordinates,
          locationLabel: input.locationLabel,
          photoUri: input.photoUrl,
        });
        remoteId = res.incidentId;
        remotePhotoUrl = res.photoUrl ?? null;
        syncedRemotely = res.syncedRemotely;
      }

      const nowIso = new Date().toISOString();
      const newIncident: IncidentItem = {
        id: remoteId ?? `local-${Date.now()}`,
        campusId: input.campusId ?? state.activeCampus.id,
        title: input.title.trim(),
        description: input.description.trim() || input.title.trim(),
        category: input.category,
        severity: input.severity,
        status: 'dilaporkan',
        coordinates: input.coordinates,
        locationLabel: input.locationLabel ?? state.activeCampus.shortName,
        photoUrl: remotePhotoUrl ?? (syncedRemotely ? undefined : input.photoUrl),
        reporterId: input.reporterId,
        reporterName: input.reporterName ?? 'Sivitas UMM',
        createdAt: nowIso,
        updatedAt: nowIso,
        evacuationBarrier: input.blocksEvacuation,
        confirmationsCount: 1,
        commentsCount: 0,
      };

      const updatedList = [newIncident, ...get().incidents];
      set({ incidents: updatedList });
      await deps.saveCachedIncidents(updatedList);

      return { incident: newIncident, syncedRemotely };
    },

    mergeDuplicateConfirmation: async (incidentId) => {
      const updated = get().incidents.map((item) =>
        item.id === incidentId
          ? { ...item, confirmationsCount: item.confirmationsCount + 1 }
          : item
      );
      set({ incidents: updated });
      await deps.saveCachedIncidents(updated);
    },

    reloadDrafts: async () => {
      set({ isLoadingDrafts: true });
      try {
        const list = await deps.listLocalDrafts();
        set({ drafts: list, isLoadingDrafts: false });
        return list;
      } catch {
        set({ isLoadingDrafts: false });
        return get().drafts;
      }
    },

    removeOfflineDraft: async (draftId) => {
      await deps.deleteLocalDraft(draftId);
      set({
        drafts: get().drafts.filter((d) => d.id !== draftId),
      });
    },

    setConnectivity: async (online, options = {}) => {
      const prevOnline = get().isOnline;
      const effectiveOnline = get().simulateOffline ? false : online;

      set({
        isOnline: effectiveOnline,
        dataSource: effectiveOnline ? get().dataSource : 'offline-cache',
      });

      // Jika transisi dari offline -> online (atau baru aktif) dan ada draf menunggu:
      // Jalankan auto-upload di background sambil menampilkan banner progres!
      if (!prevOnline && effectiveOnline) {
        await get().refreshIncidents();
      }

      if (effectiveOnline && options.canAutoSync) {
        const currentDrafts = await get().reloadDrafts();
        if (currentDrafts.length > 0 && get().syncBanner.status !== 'syncing') {
          await get().syncPendingDrafts({ reporterName: options.reporterName });
        }
      }
    },

    toggleSimulateOffline: async (options = {}) => {
      const nextSim = !get().simulateOffline;
      set({
        simulateOffline: nextSim,
        isOnline: !nextSim,
        dataSource: nextSim ? 'offline-cache' : get().dataSource,
      });

      if (!nextSim) {
        await get().refreshIncidents();
        if (options.canAutoSync) {
          const pending = await get().reloadDrafts();
          if (pending.length > 0) {
            await get().syncPendingDrafts({
              reporterName: options.reporterName,
            });
          }
        }
      }
    },

    syncPendingDrafts: async (options = {}) => {
      if (!get().isOnline || get().simulateOffline) return 0;
      if (get().syncBanner.status === 'syncing') return 0;

      const queue = await deps.listLocalDrafts().catch(() => get().drafts);
      if (queue.length === 0) {
        set({ drafts: [] });
        return 0;
      }

      const total = queue.length;
      let syncedCount = 0;

      for (let idx = 0; idx < queue.length; idx++) {
        const draft = queue[idx];
        set({
          syncBanner: {
            status: 'syncing',
            current: idx + 1,
            total,
            message: `Menyinkronkan draf laporan ke server (${idx + 1}/${total})...`,
          },
        });

        const uiCat = mapDraftCategoryToUi(draft.category);
        const titleLine =
          draft.description.split('\n')[0]?.slice(0, 80) ||
          'Laporan Draf Sivitas UMM';

        try {
          await get().addOrPublishIncident({
            title: titleLine,
            description: draft.description,
            category: uiCat,
            severity: draft.severity,
            blocksEvacuation: draft.blocksEvacuation,
            coordinates: draft.coords,
            locationLabel: get().activeCampus.shortName,
            photoUrl: draft.photo?.localUri,
            reporterName: options.reporterName ?? 'Sivitas UMM',
          });

          await deps.deleteLocalDraft(draft.id);
          syncedCount += 1;
        } catch {
          // Biarkan draf tetap aman di penyimpanan lokal jika gagal di tengah jalan
        }
      }

      const remaining = await deps.listLocalDrafts().catch(() => []);
      if (remaining.length === 0) {
        set({
          drafts: [],
          syncBanner: {
            status: 'completed',
            current: total,
            total,
            message: `${syncedCount} draf offline berhasil disinkronkan ke server`,
          },
        });
        scheduleBannerAutoHide(set);
      } else {
        set({
          drafts: remaining,
          syncBanner: {
            status: 'error',
            current: syncedCount,
            total,
            message: `Sebagian draf tersinkron (${syncedCount}/${total}). Sisanya tetap aman di lokal.`,
          },
        });
        scheduleBannerAutoHide(set, 4500);
      }

      return syncedCount;
    },

    dismissSyncBanner: () => {
      if (bannerTimer) {
        clearTimeout(bannerTimer);
        bannerTimer = null;
      }
      set({ syncBanner: IDLE_BANNER });
    },
  }));
}
