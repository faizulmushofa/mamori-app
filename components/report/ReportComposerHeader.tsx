import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/report.style';
import {
  CAMPUS_SIMULATION_ACTIVE_LABEL,
  CAMPUS_SIMULATION_LABEL,
} from '../../lib/constants/report.constants';
import type { CampusZone } from '../../lib/types/map.types';
import type { Coordinates } from '../../lib/types/geo.types';

interface ReportAuthorBannerProps {
  authorName: string;
  authorInitials: string;
  detectedCampus: CampusZone | null;
  /** Mode split (landscape/tablet) memakai padding horizontal 0. */
  compact?: boolean;
}

/** Header komposer: avatar inisial, nama pelapor, dan lokasi kampus. */
export const ReportAuthorBanner: React.FC<ReportAuthorBannerProps> = ({
  authorName,
  authorInitials,
  detectedCampus,
  compact = false,
}) => {
  const styles = useThemedStyles(createStyles);

  return (
    <View
      style={[
        styles.authorPostBanner,
        compact && { paddingHorizontal: 0, paddingVertical: 8 },
      ]}
    >
      <View style={styles.authorBannerLeft}>
        <View style={styles.authorAvatar}>
          <Text style={styles.authorAvatarText}>{authorInitials}</Text>
        </View>
        <View>
          <Text style={styles.authorBannerName}>{authorName}</Text>
          <Text style={styles.authorBannerSub}>
            {detectedCampus
              ? detectedCampus.shortName
              : 'Lokasi belum masuk area kampus'}
          </Text>
        </View>
      </View>
    </View>
  );
};

interface ReportMediaPreviewProps {
  photoUri: string | null;
  photoUris?: string[];
  maxPhotos?: number;
  coords: Coordinates | null;
  maxHeight: number;
  /** Mode split memakai lebar penuh tanpa margin. */
  compact?: boolean;
  onPress: () => void;
  onAddPhoto?: () => void;
  onRemovePhoto?: (index: number) => void;
}

/** Pratinjau foto bukti (mendukung multi-foto) + pil GPS terkunci. */
export const ReportMediaPreview: React.FC<ReportMediaPreviewProps> = ({
  photoUri,
  photoUris = [],
  maxPhotos = 5,
  coords,
  maxHeight,
  compact = false,
  onPress,
  onAddPhoto,
  onRemovePhoto,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Buka kamera untuk mengambil atau mengulang foto bukti"
        onPress={onPress}
        style={({ pressed }) => [
          styles.heroMediaFrame,
          compact ? { marginHorizontal: 0, width: '100%' } : { maxHeight },
          pressed && styles.pressed,
        ]}
      >
        {photoUri ? (
          <>
            <Image source={{ uri: photoUri }} style={styles.heroMediaImage} resizeMode="cover" />
            <View style={styles.retakeFloatingPill}>
              <Ionicons
                name="camera-outline"
                size={13}
                color={colors.textOnAccent}
              />
              <Text style={styles.retakeFloatingText}>
                {photoUris.length > 1 ? `${photoUris.length} Foto` : 'Foto Ulang'}
              </Text>
            </View>
            <View style={styles.heroGpsPill}>
              <Ionicons
                name="location-outline"
                size={12}
                color={colors.textOnAccent}
              />
              <Text style={styles.heroGpsText}>
                {coords
                  ? `GPS Terkunci • ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`
                  : 'Mencari GPS...'}
              </Text>
            </View>
          </>
        ) : (
          <View style={styles.heroNoPhotoBox}>
            <Ionicons name="camera-outline" size={32} color={colors.textLight} />
            <Text style={styles.heroNoPhotoTitle}>Ambil Foto Bukti</Text>
            <Text style={styles.heroNoPhotoSub}>
              Ketuk untuk memotret langsung kondisi di lokasi kejadian.
            </Text>
          </View>
        )}
      </Pressable>

      {photoUris.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: compact ? 0 : 16,
            paddingTop: 10,
            gap: 8,
            alignItems: 'center',
          }}
        >
          {photoUris.map((uri, idx) => (
            <View key={`${uri}-${idx}`} style={{ position: 'relative' }}>
              <Image
                source={{ uri }}
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 10,
                  backgroundColor: colors.surfaceSubtle,
                }}
              />
              {onRemovePhoto && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus foto ke-${idx + 1}`}
                  onPress={() => onRemovePhoto(idx)}
                  style={{
                    position: 'absolute',
                    top: -6,
                    right: -6,
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    backgroundColor: colors.textMain,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="close" size={12} color={colors.textInverse} />
                </Pressable>
              )}
            </View>
          ))}

          {onAddPhoto && photoUris.length < maxPhotos && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tambah foto bukti lainnya"
              onPress={onAddPhoto}
              style={{
                width: 56,
                height: 56,
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
              }}
            >
              <Ionicons name="add" size={18} color={colors.textMain} />
              <Text style={{ fontSize: 10, color: colors.textMuted }}>
                {photoUris.length}/{maxPhotos}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      )}
    </View>
  );
};

interface ReportLocationRowProps {
  detectedCampus: CampusZone | null;
  coords: Coordinates | null;
  isSimulated: boolean;
  onToggleSimulation: () => void;
}

/** Baris lokasi: nama kampus + koordinat + tombol simulasi GPS. */
export const ReportLocationRow: React.FC<ReportLocationRowProps> = ({
  detectedCampus,
  coords,
  isSimulated,
  onToggleSimulation,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.formSection}>
      <View style={styles.inlineRow}>
        <View style={styles.inlineRowLeft}>
          <View style={styles.rowIconBadge}>
            <Ionicons
              name="location-outline"
              size={18}
              color={detectedCampus ? colors.success : colors.warning}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowLabel}>
              {detectedCampus
                ? detectedCampus.shortName
                : 'Di Luar Denah Kampus UMM'}
            </Text>
            <Text style={styles.coordsValue}>
              {coords
                ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
                : 'Mencari sinyal GPS...'}
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ubah sumber lokasi laporan"
          accessibilityState={{ selected: isSimulated }}
          onPress={onToggleSimulation}
          style={[styles.topicChip, isSimulated && styles.topicChipSelected]}
        >
          <Text
            style={[
              styles.topicChipText,
              isSimulated && styles.topicChipTextSelected,
            ]}
          >
            {isSimulated ? CAMPUS_SIMULATION_ACTIVE_LABEL : CAMPUS_SIMULATION_LABEL}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

interface DuplicateIncidentBannerProps {
  title: string;
  radiusMeters: number;
  onPressDetail: () => void;
}

/** Peringatan laporan serupa dalam radius deteksi duplikat. */
export const DuplicateIncidentBanner: React.FC<DuplicateIncidentBannerProps> = ({
  title,
  radiusMeters,
  onPressDetail,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.duplicateBanner}>
      <Ionicons name="information-circle" size={18} color={colors.danger} />
      <View style={{ flex: 1 }}>
        <Text style={styles.duplicateTitle}>
          Laporan serupa berjarak ≤{radiusMeters}m terdeteksi
        </Text>
        <Text style={styles.duplicateDesc} numberOfLines={2}>
          &ldquo;{title}&rdquo; sudah aktif di area gedung ini.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Lihat laporan serupa di peta"
        onPress={onPressDetail}
      >
        <Text style={styles.duplicateLink}>Cek</Text>
      </Pressable>
    </View>
  );
};
