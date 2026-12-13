import React from 'react';
import { View, Text, Modal, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/duplicate-modal.style';
import {
  CATEGORY_METADATA,
  STATUS_METADATA,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import type { IncidentItem } from '../../lib/types/incident.types';

interface DuplicateDetectionModalProps {
  visible: boolean;
  existingIncident: IncidentItem | null;
  distanceMeters: number | null;
  onMerge: (incidentId: string) => void;
  onCreateNew: () => void;
  onCancel: () => void;
}

/**
 * Modal Interaktif Pencegahan Duplikat Spasial (PRD F-11 & F-12)
 */
export const DuplicateDetectionModal: React.FC<DuplicateDetectionModalProps> = ({
  visible,
  existingIncident,
  distanceMeters,
  onMerge,
  onCreateNew,
  onCancel,
}) => {
  const { colors, isDark } = useTheme();
  const { modalMaxWidth } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);

  if (!existingIncident) return null;

  const categoryMeta = CATEGORY_METADATA[existingIncident.category];
  const categoryPalette = resolveBadgePalette(categoryMeta, isDark);
  const statusMeta = STATUS_METADATA[existingIncident.status];
  const roundedDistance = distanceMeters != null ? Math.round(distanceMeters) : 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { maxWidth: modalMaxWidth, width: '100%' }]}>
          <View style={styles.header}>
            <View style={styles.badgeWarning}>
              <Ionicons name="alert-circle" size={14} color={colors.danger} />
              <Text style={styles.badgeWarningText}>DETEKSI DUPLIKAT SPASIAL</Text>
            </View>
            <Text style={styles.title}>Laporan Serupa Ditemukan</Text>
            <Text style={styles.subtitle}>
              Ditemukan masalah sejenis berjarak hanya{' '}
              <Text style={styles.distanceHighlight}>{roundedDistance} meter</Text> dari
              posisi Anda.
            </Text>
          </View>

          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.existingCard}>
              <View style={styles.rowBetween}>
                <View
                  style={[
                    styles.categoryTag,
                    { backgroundColor: categoryPalette.bgColor },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryTagText,
                      { color: categoryPalette.color },
                    ]}
                  >
                    {categoryMeta.label}
                  </Text>
                </View>
                <Text style={styles.statusPill}>{statusMeta.label}</Text>
              </View>

              <Text style={styles.incidentTitle}>{existingIncident.title}</Text>
              <Text style={styles.incidentDesc} numberOfLines={3}>
                {existingIncident.description}
              </Text>

              <View style={styles.metaRow}>
                <Text style={styles.metaText}>
                  Pelapor: {existingIncident.reporterName}
                </Text>
                <Text style={styles.metaText}>
                  Dukungan: {existingIncident.confirmationsCount} warga
                </Text>
              </View>
            </View>

            <View style={styles.infoBox}>
              <View style={styles.infoTitleRow}>
                <Ionicons name="information-circle" size={16} color={colors.textMain} />
                <Text style={styles.infoTitle}>Mengapa disarankan bergabung?</Text>
              </View>
              <Text style={styles.infoDesc}>
                Menggabungkan laporan Anda memperkuat bukti dan meningkatkan prioritas
                penanganan tim Sarpras tanpa membuat antrean ganda.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.actionContainer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gabung sebagai bukti tambahan pada laporan serupa"
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={() => onMerge(existingIncident.id)}
            >
              <Ionicons name="checkmark-circle" size={18} color={colors.textInverse} />
              <Text style={styles.primaryBtnText}>
                Gabung Sebagai Bukti Tambahan
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tetap buat laporan baru"
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={onCreateNew}
            >
              <Ionicons name="add-circle-outline" size={18} color={colors.textMain} />
              <Text style={styles.secondaryBtnText}>
                Tetap Buat Laporan Baru
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Batal mengirim laporan"
              style={({ pressed }) => [
                styles.cancelBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={onCancel}
            >
              <Text style={styles.cancelBtnText}>Batal</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
