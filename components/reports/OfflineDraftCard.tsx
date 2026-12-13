import React, { memo } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/my-reports.style';
import { CATEGORY_METADATA } from '../../lib/constants/incident.constants';
import type { IncidentCategory } from '../../lib/types/incident.types';
import type { ReportDraft } from '../../lib/types/storage.types';

export interface OfflineDraftCardProps {
  item: ReportDraft;
  maxWidth: number;
  isOnline: boolean;
  isSyncing: boolean;
  onDelete: (draftId: string) => void;
  onSyncAll: () => void;
}

export const OfflineDraftCard = memo<OfflineDraftCardProps>(function OfflineDraftCard({
  item,
  maxWidth,
  isOnline,
  isSyncing,
  onDelete,
  onSyncAll,
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const cat = (
    item.category === 'risiko-bencana' ? 'bencana' : item.category
  ) as IncidentCategory;
  const catMeta = CATEGORY_METADATA[cat] || CATEGORY_METADATA.lainnya;

  return (
    <View
      style={[
        styles.itemRow,
        { maxWidth, width: '100%', alignSelf: 'center' },
      ]}
    >
      <View style={styles.itemTopMeta}>
        <Text style={styles.itemCategory}>
          {catMeta.label} • Antrean Auto-Sync
        </Text>
        <Text style={styles.footerMeta}>
          {new Date(item.createdAt).toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>

      <Text style={styles.itemTitle} numberOfLines={2}>
        {item.description}
      </Text>
      <Text style={styles.coordsMono}>
        GPS: {item.coords.latitude.toFixed(5)},{' '}
        {item.coords.longitude.toFixed(5)}
      </Text>

      <View style={styles.draftActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Hapus draf ${catMeta.label}`}
          style={styles.deleteBtn}
          onPress={() => onDelete(item.id)}
        >
          <Text style={styles.deleteBtnText}>Hapus</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sinkronkan draf laporan"
          accessibilityState={{ disabled: isSyncing }}
          disabled={isSyncing}
          style={styles.syncBtn}
          onPress={onSyncAll}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color={colors.textInverse} />
          ) : (
            <>
              <Ionicons
                name="arrow-up-outline"
                size={15}
                color={colors.textInverse}
              />
              <Text style={styles.syncBtnText}>
                {isOnline ? 'Sinkronkan Sekarang' : 'Menunggu Sinyal'}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
});
