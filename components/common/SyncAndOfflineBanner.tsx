import React from 'react';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/sync-banner.style';
import { useMamoriStore } from '../../stores/useMamoriStore';

/**
 * Banner Tipis Status Jaringan & Progres Auto-Sync Draf Offline
 */
export const SyncAndOfflineBanner: React.FC = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const isOnline = useMamoriStore((s) => s.isOnline);
  const simulateOffline = useMamoriStore((s) => s.simulateOffline);
  const draftsCount = useMamoriStore((s) => s.drafts.length);
  const syncBanner = useMamoriStore((s) => s.syncBanner);
  const dismissSyncBanner = useMamoriStore((s) => s.dismissSyncBanner);

  if (syncBanner.status === 'syncing') {
    const progressPct =
      syncBanner.total > 0
        ? Math.round((syncBanner.current / syncBanner.total) * 100)
        : 50;

    return (
      <View style={styles.syncingContainer}>
        <View style={styles.row}>
          <ActivityIndicator size="small" color={colors.textOnAccent} />
          <Text style={styles.inverseText} numberOfLines={1}>
            {syncBanner.message}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
      </View>
    );
  }

  if (syncBanner.status === 'completed') {
    return (
      <View style={styles.completedContainer}>
        <View style={styles.row}>
          <Ionicons
            name="checkmark-circle"
            size={15}
            color={colors.textOnAccent}
          />
          <Text style={styles.inverseText} numberOfLines={1}>
            {syncBanner.message}
          </Text>
        </View>
        <Pressable onPress={dismissSyncBanner} hitSlop={8}>
          <Ionicons name="close" size={15} color={colors.textOnAccent} />
        </Pressable>
      </View>
    );
  }

  if (syncBanner.status === 'error') {
    return (
      <View style={styles.errorContainer}>
        <View style={styles.row}>
          <Ionicons name="alert-circle" size={15} color={colors.textOnAccent} />
          <Text style={styles.inverseText} numberOfLines={1}>
            {syncBanner.message}
          </Text>
        </View>
        <Pressable onPress={dismissSyncBanner} hitSlop={8}>
          <Ionicons name="close" size={15} color={colors.textOnAccent} />
        </Pressable>
      </View>
    );
  }

  if (!isOnline) {
    return (
      <View style={styles.offlineContainer}>
        <View style={styles.row}>
          <Ionicons
            name="cloud-offline-outline"
            size={14}
            color={colors.textMain}
          />
          <Text style={styles.offlineText} numberOfLines={1}>
            {simulateOffline ? 'Simulasi Offline Aktif' : 'Mode Offline'} •{' '}
            {draftsCount > 0
              ? `${draftsCount} draf menunggu sinyal`
              : 'Menampilkan data tersimpan'}
          </Text>
        </View>
      </View>
    );
  }

  return null;
};
