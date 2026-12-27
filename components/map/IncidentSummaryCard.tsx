import React from 'react';
import { View, Text, Pressable } from 'react-native';
import Animated, { FadeOutDown, SlideInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/incident-summary.style';
import {
  STATUS_METADATA,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import type { IncidentItem } from '../../lib/types/incident.types';
import type { Coordinates } from '../../lib/types/geo.types';
import {
  DUPLICATE_RADIUS_METERS,
  formatDistance,
} from '../../lib/actions/geo.actions';

interface IncidentSummaryCardProps {
  incident: IncidentItem;
  userCoords: Coordinates | null;
  haversineDistance: number | null;
  onViewDetails?: (incident: IncidentItem) => void;
  onCheckDuplicate?: (incident: IncidentItem) => void;
  onClose?: () => void;
}

/**
 * Floating Bottom Sheet Ringkasan Insiden di Peta LBS (Clean Monochrome)
 */
export const IncidentSummaryCard: React.FC<IncidentSummaryCardProps> = ({
  incident,
  haversineDistance,
  onViewDetails,
  onCheckDuplicate,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const { isCompactHeight } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);

  const statusMeta = STATUS_METADATA[incident.status];
  const statusPalette = resolveBadgePalette(statusMeta, isDark);
  const isNearbyWithinRadius =
    haversineDistance != null && haversineDistance <= DUPLICATE_RADIUS_METERS;

  return (
    <Animated.View
      entering={SlideInDown.duration(240)}
      exiting={FadeOutDown.duration(160)}
      style={[
        styles.sheet,
        isCompactHeight && {
          paddingTop: 10,
          paddingBottom: 10,
          paddingHorizontal: 12,
        },
      ]}
    >
      {!isCompactHeight && <View style={styles.dragHandle} />}

      <View style={styles.topRow}>
        <View style={styles.pillsGroup}>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusPalette.bgColor },
            ]}
          >
            {incident.verifiedBy === 'resmi' && (
              <Ionicons
                name="checkmark-circle-outline"
                size={13}
                color={statusPalette.color}
              />
            )}
            <Text style={[styles.statusPillText, { color: statusPalette.color }]}>
              {statusMeta.label}
            </Text>
          </View>

          {incident.severity === 'tinggi' && incident.status !== 'selesai' && (
            <View style={styles.evacPill}>
              <Text style={styles.evacPillText}>Darurat</Text>
            </View>
          )}
        </View>

        {onClose && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup ringkasan insiden"
            hitSlop={10}
            onPress={onClose}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <Text style={styles.title} numberOfLines={isCompactHeight ? 1 : 2}>
        {incident.title}
      </Text>

      <View
        style={[
          styles.metricsStrip,
          isCompactHeight && { paddingVertical: 6, marginBottom: 8 },
        ]}
      >
        <Text
          style={[
            styles.metricText,
            isNearbyWithinRadius && styles.metricAlertText,
          ]}
          numberOfLines={1}
        >
          {haversineDistance != null
            ? `${formatDistance(haversineDistance)} dari Anda${
                isNearbyWithinRadius ? ` • ≤${DUPLICATE_RADIUS_METERS}m` : ''
              }`
            : incident.locationLabel || 'Area Kampus'}
        </Text>

        <Text style={styles.metricSeparator}>|</Text>

        <Text style={styles.metricText} numberOfLines={1}>
          {incident.locationLabel || 'UMM'}
        </Text>

        <Text style={styles.metricSeparator}>|</Text>

        <Text style={styles.metricText}>
          {incident.confirmationsCount} konfirmasi
        </Text>
      </View>

      <View style={styles.actionsRow}>
        {onCheckDuplicate && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Uji radius duplikat ${DUPLICATE_RADIUS_METERS} meter`}
            style={({ pressed }) => [
              styles.secondaryBtn,
              isCompactHeight && { height: 36 },
              pressed && styles.pressed,
            ]}
            onPress={() => onCheckDuplicate(incident)}
          >
            <Text style={styles.secondaryBtnText}>
              Uji Radius {DUPLICATE_RADIUS_METERS}m
            </Text>
          </Pressable>
        )}

        {onViewDetails && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lihat postingan insiden"
            style={({ pressed }) => [
              styles.primaryBtn,
              isCompactHeight && { height: 36 },
              pressed && styles.pressed,
            ]}
            onPress={() => onViewDetails(incident)}
          >
            <Text style={styles.primaryBtnText}>Lihat Postingan</Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
};
