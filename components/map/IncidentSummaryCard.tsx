import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radii, typography, shadows } from '../../constants/tokens';
import {
  STATUS_METADATA,
  type IncidentItem,
} from '../../types/incident';
import {
  DUPLICATE_RADIUS_METERS,
  formatDistance,
} from '../../lib/actions/geo.actions';
import type { Coordinates } from '../../lib/types/geo.types';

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
  const statusMeta = STATUS_METADATA[incident.status];
  const isNearbyWithinRadius =
    haversineDistance != null && haversineDistance <= DUPLICATE_RADIUS_METERS;

  return (
    <View style={styles.sheet}>
      <View style={styles.dragHandle} />

      <View style={styles.topRow}>
        <View style={styles.pillsGroup}>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusMeta.bgColor },
            ]}
          >
            {incident.verifiedBy === 'resmi' && (
              <Ionicons
                name="checkmark-circle-outline"
                size={13}
                color={statusMeta.color}
              />
            )}
            <Text style={[styles.statusPillText, { color: statusMeta.color }]}>
              {statusMeta.label}
            </Text>
          </View>

          {incident.evacuationBarrier && (
            <View style={styles.evacPill}>
              <Text style={styles.evacPillText}>Jalur Evakuasi</Text>
            </View>
          )}
        </View>

        {onClose && (
          <Pressable
            hitSlop={10}
            onPress={onClose}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {incident.title}
      </Text>

      <View style={styles.metricsStrip}>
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
            style={({ pressed }) => [
              styles.secondaryBtn,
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
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.pressed,
            ]}
            onPress={() => onViewDetails(incident)}
          >
            <Text style={styles.primaryBtnText}>Lihat Postingan</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    paddingBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  dragHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderDark,
    marginBottom: 10,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pillsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
  },
  evacPill: {
    backgroundColor: colors.dangerLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  evacPillText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
    color: colors.danger,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 16.5,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    lineHeight: 22,
    letterSpacing: -0.2,
    marginBottom: 10,
  },
  metricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.hairline,
    marginBottom: 12,
    gap: 6,
  },
  metricText: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: typography.weight.medium,
    flexShrink: 1,
  },
  metricAlertText: {
    color: colors.danger,
    fontWeight: typography.weight.semibold,
  },
  metricSeparator: {
    fontSize: 12,
    color: colors.borderDark,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderDark,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  primaryBtn: {
    flex: 1.15,
    height: 42,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  pressed: {
    opacity: 0.75,
  },
});
