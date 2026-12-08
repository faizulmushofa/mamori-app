import React, { memo } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/report.style';
import {
  CATEGORY_METADATA,
  SEVERITY_METADATA,
} from '../../lib/constants/incident.constants';
import {
  REPORT_CATEGORIES,
  REPORT_SEVERITIES,
} from '../../lib/constants/report.constants';
import type {
  IncidentCategory,
  IncidentSeverity,
} from '../../lib/types/incident.types';

interface ReportCategoryChipsProps {
  value: IncidentCategory;
  onChange: (category: IncidentCategory) => void;
}

/** Pemilih topik laporan (chip horizontal yang dapat digulir). */
export const ReportCategoryChips = memo<ReportCategoryChipsProps>(
  function ReportCategoryChips({ value, onChange }) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);

    return (
      <View style={styles.formSection}>
        <Text style={styles.sectionLabel}>Topik Laporan</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {REPORT_CATEGORIES.map((categoryKey) => {
            const meta = CATEGORY_METADATA[categoryKey];
            const selected = value === categoryKey;
            return (
              <Pressable
                key={categoryKey}
                accessibilityRole="button"
                accessibilityLabel={`Topik ${meta.label}`}
                accessibilityState={{ selected }}
                style={[styles.topicChip, selected && styles.topicChipSelected]}
                onPress={() => onChange(categoryKey)}
              >
                <Ionicons
                  name={meta.icon as never}
                  size={14}
                  color={selected ? colors.textInverse : colors.textBody}
                />
                <Text
                  style={[
                    styles.topicChipText,
                    selected && styles.topicChipTextSelected,
                  ]}
                >
                  {meta.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    );
  }
);

interface ReportSeveritySelectorProps {
  value: IncidentSeverity;
  onChange: (severity: IncidentSeverity) => void;
}

/** Pemilih tingkat urgensi (segmented control 3 opsi). */
export const ReportSeveritySelector = memo<ReportSeveritySelectorProps>(
  function ReportSeveritySelector({ value, onChange }) {
    const styles = useThemedStyles(createStyles);

    return (
      <View style={styles.formSection}>
        <Text style={styles.sectionLabel}>Tingkat Urgensi</Text>
        <View style={styles.severitySegmented}>
          {REPORT_SEVERITIES.map((severityKey) => {
            const meta = SEVERITY_METADATA[severityKey];
            const selected = value === severityKey;
            return (
              <Pressable
                key={severityKey}
                accessibilityRole="button"
                accessibilityLabel={`Urgensi ${meta.label}`}
                accessibilityState={{ selected }}
                style={[
                  styles.severityBtn,
                  selected && styles.severityBtnSelected,
                ]}
                onPress={() => onChange(severityKey)}
              >
                <View
                  style={[styles.severityDot, { backgroundColor: meta.color }]}
                />
                <Text
                  style={[
                    styles.severityBtnText,
                    selected && styles.severityBtnTextSelected,
                  ]}
                >
                  {meta.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }
);

interface EvacuationBarrierRowProps {
  value: boolean;
  onChange: (value: boolean) => void;
}

/** Sakelar penanda masalah yang menghalangi jalur evakuasi. */
export const EvacuationBarrierRow = memo<EvacuationBarrierRowProps>(
  function EvacuationBarrierRow({ value, onChange }) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);

    return (
      <View style={styles.formSection}>
        <View style={styles.inlineRow}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.rowLabel}>Menghalangi Jalur Evakuasi</Text>
            <Text style={styles.rowSublabel}>
              Aktifkan jika masalah menutup tangga darurat, pintu keluar, atau
              akses disabilitas
            </Text>
          </View>
          <Switch
            accessibilityLabel="Menghalangi jalur evakuasi"
            value={value}
            onValueChange={onChange}
            trackColor={{ false: colors.border, true: colors.danger }}
            thumbColor={colors.textOnAccent}
          />
        </View>
      </View>
    );
  }
);
