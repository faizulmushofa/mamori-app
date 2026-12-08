import React, { memo } from 'react';
import { View, Text, Modal, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/feed.style';
import {
  CATEGORY_METADATA,
  STATUS_METADATA,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import { formatDistance } from '../../lib/actions/geo.actions';
import type { IncidentItem } from '../../lib/types/incident.types';

export interface IncidentDetailSheetProps {
  incident: IncidentItem | null;
  distanceMeters: number | null;
  onClose: () => void;
  onOpenMap: (incident: IncidentItem) => void;
}

export const IncidentDetailSheet = memo<IncidentDetailSheetProps>(
  function IncidentDetailSheet({ incident, distanceMeters, onClose, onOpenMap }) {
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();
    const styles = useThemedStyles(createStyles);
    const { modalMaxWidth } = useResponsiveLayout();

    return (
      <Modal
        visible={incident !== null}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={onClose} />
          {incident && (
            <View
              style={[
                styles.detailSheetCard,
                {
                  paddingBottom: Math.max(insets.bottom, 20),
                  maxWidth: modalMaxWidth,
                  width: '100%',
                  alignSelf: 'center',
                },
              ]}
            >
              <View style={styles.sheetHandle} />
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.detailMetaRow}>
                  <Text style={styles.detailCategory}>
                    {CATEGORY_METADATA[incident.category].label} •{' '}
                    {incident.locationLabel || 'UMM Kampus 3'}
                  </Text>
                  <Text
                    style={[
                      styles.detailStatusText,
                      {
                        color: resolveBadgePalette(
                          STATUS_METADATA[incident.status],
                          isDark
                        ).color,
                      },
                    ]}
                  >
                    {STATUS_METADATA[incident.status].label}
                  </Text>
                </View>

                <Text style={styles.detailTitle}>{incident.title}</Text>
                <Text style={styles.detailBody}>{incident.description}</Text>

                <View style={styles.detailStatsBox}>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatLabel}>Pelapor</Text>
                    <Text style={styles.detailStatValue}>
                      {incident.reporterName}
                    </Text>
                  </View>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatLabel}>Jarak</Text>
                    <Text style={styles.detailStatValue}>
                      {formatDistance(distanceMeters)}
                    </Text>
                  </View>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatLabel}>Dukungan</Text>
                    <Text style={styles.detailStatValue}>
                      {incident.confirmationsCount} warga
                    </Text>
                  </View>
                </View>

                <View style={styles.detailActionsRow}>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.detailSecondaryBtn}
                    onPress={onClose}
                  >
                    <Text style={styles.detailSecondaryText}>Tutup</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.detailPrimaryBtn}
                    onPress={() => {
                      const target = incident;
                      onClose();
                      onOpenMap(target);
                    }}
                  >
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={colors.textInverse}
                    />
                    <Text style={styles.detailPrimaryText}>Buka Titik Peta</Text>
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>
    );
  }
);
