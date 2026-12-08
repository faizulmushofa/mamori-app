import React, { memo, useState } from 'react';
import { View, Text, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/my-reports.style';
import {
  CATEGORY_METADATA,
  STATUS_METADATA,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import type { IncidentItem, IncidentStatus } from '../../lib/types/incident.types';

const TIMELINE_STEPS: readonly IncidentStatus[] = [
  'dilaporkan',
  'terverifikasi',
  'diteruskan',
  'dikerjakan',
  'selesai',
];

export interface SubmittedReportCardProps {
  item: IncidentItem;
  maxWidth: number;
}

export const SubmittedReportCard = memo<SubmittedReportCardProps>(
  function SubmittedReportCard({ item, maxWidth }) {
    const { colors, isDark } = useTheme();
    const styles = useThemedStyles(createStyles);
    const [thumbFailed, setThumbFailed] = useState(false);

    const statusMeta = STATUS_METADATA[item.status];
    const statusPalette = resolveBadgePalette(statusMeta, isDark);
    const catMeta = CATEGORY_METADATA[item.category];

    return (
      <View
        style={[
          styles.itemRow,
          { maxWidth, width: '100%', alignSelf: 'center' },
        ]}
      >
        <View style={styles.itemHeaderWithMedia}>
          <View style={styles.itemThumbWrap}>
            {item.photoUrl && !thumbFailed ? (
              <Image
                source={{ uri: item.photoUrl }}
                style={styles.itemThumbImg}
                resizeMode="cover"
                onError={() => setThumbFailed(true)}
              />
            ) : (
              <Ionicons
                name="camera-outline"
                size={22}
                color={colors.textLight}
              />
            )}
          </View>

          <View style={styles.itemHeaderBody}>
            <View style={styles.itemTopMeta}>
              <Text style={styles.itemCategory} numberOfLines={1}>
                {catMeta.label} • {item.locationLabel || 'UMM Kampus 3'}
              </Text>
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: statusPalette.bgColor },
                ]}
              >
                <Text
                  style={[styles.statusPillText, { color: statusPalette.color }]}
                >
                  {statusMeta.label}
                </Text>
              </View>
            </View>

            <Text style={styles.itemTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.itemDesc} numberOfLines={2}>
              {item.description}
            </Text>
          </View>
        </View>

        <View style={styles.timelineTrack}>
          {TIMELINE_STEPS.map((stepKey, idx) => {
            const reached =
              STATUS_METADATA[stepKey].stepOrder <= statusMeta.stepOrder;
            return (
              <React.Fragment key={stepKey}>
                <View
                  style={[styles.stepDot, reached && styles.stepDotReached]}
                />
                {idx < TIMELINE_STEPS.length - 1 && (
                  <View
                    style={[styles.stepBar, reached && styles.stepBarReached]}
                  />
                )}
              </React.Fragment>
            );
          })}
        </View>

        <View style={styles.itemFooter}>
          <Text style={styles.footerMeta}>
            {new Date(item.createdAt).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
            })}
          </Text>
          <Text style={styles.footerMetaStrong}>
            ▲ {item.confirmationsCount} konfirmasi
          </Text>
        </View>
      </View>
    );
  }
);
