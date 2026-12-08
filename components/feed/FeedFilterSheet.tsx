import React, { memo } from 'react';
import { View, Text, Modal, Pressable, ScrollView, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/feed.style';
import type { FeedSortOption, FeedStatusFilter } from '../../lib/actions/rxjs.actions';
import type { IncidentSeverity } from '../../lib/types/incident.types';

export const SORT_OPTIONS: {
  key: FeedSortOption;
  label: string;
  icon: 'time-outline' | 'trending-up-outline' | 'alert-circle-outline' | 'navigate-outline';
}[] = [
  { key: 'newest', label: 'Terbaru', icon: 'time-outline' },
  { key: 'most_confirmed', label: 'Paling Banyak Dikonfirmasi', icon: 'trending-up-outline' },
  { key: 'highest_severity', label: 'Urgensi Tertinggi', icon: 'alert-circle-outline' },
  { key: 'nearby', label: 'Terdekat dari Saya', icon: 'navigate-outline' },
];

export const SEVERITY_FILTERS: { key: 'all' | IncidentSeverity; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'tinggi', label: 'Darurat' },
  { key: 'sedang', label: 'Sedang' },
  { key: 'rendah', label: 'Rendah' },
];

export const STATUS_FILTERS: { key: FeedStatusFilter; label: string }[] = [
  { key: 'all', label: 'Semua Status' },
  { key: 'active', label: 'Belum Selesai' },
  { key: 'resolved', label: 'Sudah Selesai' },
];

export interface FeedFilterSheetProps {
  visible: boolean;
  sortOption: FeedSortOption;
  severityFilter: 'all' | IncidentSeverity;
  statusFilter: FeedStatusFilter;
  onlyEvacuation: boolean;
  hasCustomSortOrFilter: boolean;
  onClose: () => void;
  onSelectSort: (option: FeedSortOption) => void;
  onSelectSeverity: (severity: 'all' | IncidentSeverity) => void;
  onSelectStatus: (status: FeedStatusFilter) => void;
  onToggleEvacuation: (value: boolean) => void;
  onReset: () => void;
}

export const FeedFilterSheet = memo<FeedFilterSheetProps>(function FeedFilterSheet({
  visible,
  sortOption,
  severityFilter,
  statusFilter,
  onlyEvacuation,
  hasCustomSortOrFilter,
  onClose,
  onSelectSort,
  onSelectSeverity,
  onSelectStatus,
  onToggleEvacuation,
  onReset,
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { modalMaxWidth } = useResponsiveLayout();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.sheetOverlay}>
        <Pressable style={styles.sheetBackdrop} onPress={onClose} />
        <View
          style={[
            styles.sheetCard,
            {
              paddingBottom: Math.max(insets.bottom, 20),
              maxWidth: modalMaxWidth,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
        >
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeaderRow}>
            <Text style={styles.sheetTitle}>Urutkan & Saring Laporan</Text>
            {hasCustomSortOrFilter && (
              <Pressable accessibilityRole="button" onPress={onReset}>
                <Text style={styles.resetFilterText}>Atur Ulang</Text>
              </Pressable>
            )}
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.sheetSectionLabel}>Urutkan Berdasarkan</Text>
            {SORT_OPTIONS.map((opt) => {
              const active = sortOption === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  style={styles.filterOptionRow}
                  onPress={() => onSelectSort(opt.key)}
                >
                  <View style={styles.filterOptionLeft}>
                    <Ionicons
                      name={opt.icon}
                      size={18}
                      color={active ? colors.verified : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.filterOptionLabel,
                        active && styles.filterOptionLabelActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </View>
                  {active && (
                    <Ionicons name="checkmark" size={18} color={colors.verified} />
                  )}
                </Pressable>
              );
            })}

            <Text style={styles.sheetSectionLabel}>Tingkat Urgensi</Text>
            <View style={styles.filterChipsRow}>
              {SEVERITY_FILTERS.map((opt) => {
                const active = severityFilter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => onSelectSeverity(opt.key)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sheetSectionLabel}>Status Penanganan</Text>
            <View style={styles.filterChipsRow}>
              {STATUS_FILTERS.map((opt) => {
                const active = statusFilter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => onSelectStatus(opt.key)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.evacFilterRow}>
              <Text style={styles.filterOptionLabel}>
                Hanya Penghalang Jalur Evakuasi
              </Text>
              <Switch
                accessibilityLabel="Saring hanya penghalang jalur evakuasi"
                value={onlyEvacuation}
                onValueChange={onToggleEvacuation}
                trackColor={{ false: colors.border, true: colors.danger }}
                thumbColor={colors.textOnAccent}
              />
            </View>
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.applySheetBtn, pressed && styles.pressed]}
            onPress={onClose}
          >
            <Text style={styles.applySheetBtnText}>Terapkan</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
});
