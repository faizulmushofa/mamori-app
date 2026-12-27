import { useStore } from 'zustand';
import { createMamoriStore, type MamoriState } from './createMamoriStore';
import {
  addIncidentPhotoToSupabase,
  deleteIncidentRemote,
  fetchIncidentsWithFallback,
  fetchUserConfirmationVotes,
  submitIncidentToSupabase,
  toggleIncidentConfirmationRemote,
} from '../lib/actions/incident.actions';
import {
  loadCachedUpvotes,
  loadThemePreference,
  saveCachedIncidents,
  saveCachedUpvotes,
  saveThemePreference,
} from '../lib/actions/cache.actions';
import { deleteDraft, listDrafts } from '../lib/actions/draft.actions';

/**
 * Singleton Instance Zustand Store Mamori untuk aplikasi React Native / Expo.
 */
export const mamoriStore = createMamoriStore({
  fetchIncidents: fetchIncidentsWithFallback,
  submitIncidentRemote: submitIncidentToSupabase,
  addIncidentPhotoRemote: addIncidentPhotoToSupabase,
  toggleUpvoteRemote: toggleIncidentConfirmationRemote,
  fetchUserVotes: fetchUserConfirmationVotes,
  deleteIncidentRemote,
  saveCachedIncidents,
  loadCachedUpvotes,
  saveCachedUpvotes,
  loadThemePreference,
  saveThemePreference,
  listLocalDrafts: listDrafts,
  deleteLocalDraft: deleteDraft,
});

/**
 * Hook selector presisi tinggi (`useMamoriStore(state => state.xxx)`)
 * agar komponen hanya me-render ulang ketika slice spesifik yang dibaca berubah (16ms Mandate).
 */
export function useMamoriStore<T>(selector: (state: MamoriState) => T): T {
  return useStore(mamoriStore, selector);
}
