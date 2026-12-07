import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import MapView, { Marker, Circle, Polygon, type Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radii, typography, shadows } from '../../constants/tokens';
import { DUPLICATE_RADIUS_METERS } from '../../lib/actions/geo.actions';
import type { IncidentCategory } from '../../types/incident';
import type { MapViewLBSProps } from './MapViewLBS.types';

const getCategoryPinIcon = (category: IncidentCategory) => {
  switch (category) {
    case 'bencana':
      return 'warning' as const;
    case 'drainase':
      return 'water' as const;
    case 'listrik':
      return 'flash' as const;
    case 'pohon':
      return 'leaf' as const;
    case 'kebersihan':
      return 'trash' as const;
    case 'fasilitas':
      return 'construct' as const;
    default:
      return 'alert-circle' as const;
  }
};

/**
 * Peta LBS Interaktif UMM (Native `react-native-maps`)
 * Menampilkan garis batas denah kampus (`<Polygon />`), gedung & titik kumpul UMM,
 * pemilih Kampus 3 / 2 / 1, dan lingkaran radius duplikat 10 meter.
 */
export const MapViewLBS: React.FC<MapViewLBSProps> = ({
  activeCampus,
  campuses,
  onSelectCampus,
  userCoords,
  isInsideCampus,
  isSimulatedInside,
  onToggleSimulation,
  permissionGranted,
  isLoadingGPS,
  incidents,
  selectedIncident,
  onSelectIncident,
  onRefreshGPS,
  topInset = 16,
}) => {
  const mapRef = useRef<MapView | null>(null);
  const [mapType, setMapType] = useState<'standard' | 'hybrid'>('standard');

  const initialRegion: Region = {
    latitude: activeCampus.center.latitude,
    longitude: activeCampus.center.longitude,
    latitudeDelta: activeCampus.zoomDelta,
    longitudeDelta: activeCampus.zoomDelta,
  };

  // Fokuskan kamera ke batas denah kampus saat kampus diganti
  useEffect(() => {
    mapRef.current?.animateToRegion(
      {
        latitude: activeCampus.center.latitude,
        longitude: activeCampus.center.longitude,
        latitudeDelta: activeCampus.zoomDelta,
        longitudeDelta: activeCampus.zoomDelta,
      },
      380
    );
  }, [activeCampus]);

  // Fokus halus ke titik insiden terpilih
  useEffect(() => {
    if (selectedIncident && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: selectedIncident.coordinates.latitude - 0.00035,
          longitude: selectedIncident.coordinates.longitude,
          latitudeDelta: 0.0022,
          longitudeDelta: 0.0022,
        },
        320
      );
    }
  }, [selectedIncident]);

  const handleFocusCampusOrUser = () => {
    onRefreshGPS();
    const target = isInsideCampus && userCoords ? userCoords : activeCampus.center;
    const delta = isInsideCampus && userCoords ? 0.0024 : activeCampus.zoomDelta;
    mapRef.current?.animateToRegion(
      {
        latitude: target.latitude,
        longitude: target.longitude,
        latitudeDelta: delta,
        longitudeDelta: delta,
      },
      350
    );
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        mapType={mapType}
        showsUserLocation={permissionGranted && !isSimulatedInside}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
        onPress={() => onSelectIncident(null)}
      >
        {/* 1. Poligon Pembatas Denah Kampus UMM */}
        <Polygon
          coordinates={activeCampus.boundary}
          strokeColor={colors.primary}
          strokeWidth={2}
          fillColor="rgba(15, 23, 42, 0.045)"
        />

        {/* 2. Titik Kumpul & Landmark Gedung UMM */}
        {activeCampus.landmarks.map((lm) => {
          const isAssembly = lm.kind === 'assembly_point';
          return (
            <Marker
              key={lm.id}
              coordinate={lm.coordinates}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
            >
              <View
                style={[
                  styles.landmarkTag,
                  isAssembly && styles.landmarkAssemblyTag,
                ]}
              >
                {isAssembly && (
                  <Ionicons name="shield-checkmark" size={10} color={colors.success} />
                )}
                <Text
                  style={[
                    styles.landmarkTagText,
                    isAssembly && styles.landmarkAssemblyText,
                  ]}
                >
                  {lm.name}
                </Text>
              </View>
            </Marker>
          );
        })}

        {/* 3. Titik Posisi Simulasi di Dalam Kampus (jika diaktifkan saat tes di luar kampus) */}
        {isSimulatedInside && userCoords && (
          <Marker
            coordinate={userCoords}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
          >
            <View style={styles.simUserOuter}>
              <View style={styles.simUserDot} />
            </View>
          </Marker>
        )}

        {/* 4. Lingkaran Radius Duplikat Spasial 10 Meter */}
        {selectedIncident && (
          <Circle
            center={selectedIncident.coordinates}
            radius={DUPLICATE_RADIUS_METERS}
            fillColor={colors.radius25mCircle}
            strokeColor={colors.radius25mStroke}
            strokeWidth={2}
          />
        )}

        {/* 5. Pin Insiden di Koordinat Gedung UMM Asli */}
        {incidents.map((inc) => {
          const isSelected = selectedIncident?.id === inc.id;
          return (
            <Marker
              key={inc.id}
              coordinate={inc.coordinates}
              onPress={(e) => {
                e.stopPropagation();
                onSelectIncident(inc);
              }}
              tracksViewChanges={false}
            >
              <View style={styles.markerWrapper}>
                {isSelected && (
                  <View style={styles.radiusTag}>
                    <Text style={styles.radiusTagText}>
                      Radius {DUPLICATE_RADIUS_METERS}m
                    </Text>
                  </View>
                )}
                <View
                  style={[
                    styles.markerPin,
                    isSelected ? styles.markerPinSelected : styles.markerPinDefault,
                  ]}
                >
                  <Ionicons
                    name={getCategoryPinIcon(inc.category)}
                    size={isSelected ? 17 : 15}
                    color={colors.textInverse}
                  />
                </View>
                <View
                  style={[
                    styles.markerTip,
                    {
                      borderTopColor: isSelected
                        ? colors.danger
                        : colors.primary,
                    },
                  ]}
                />
              </View>
            </Marker>
          );
        })}
      </MapView>

      {/* Top Floating Header + Campus Selector */}
      <View style={[styles.topOverlayWrap, { top: topInset + 6 }]}>
        <View style={styles.topFloatingBar}>
          <View style={styles.statusLeft}>
            <View
              style={[
                styles.gpsDot,
                {
                  backgroundColor: isLoadingGPS
                    ? colors.warning
                    : isInsideCampus
                    ? colors.success
                    : colors.warning,
                },
              ]}
            />
            <Text style={styles.statusTitle} numberOfLines={1}>
              {activeCampus.shortName} •{' '}
              {isLoadingGPS
                ? 'Mencari GPS...'
                : isInsideCampus
                ? isSimulatedInside
                  ? 'Mode Simulasi Kampus'
                  : 'Di Dalam Area'
                : 'Di Luar Denah'}
            </Text>
            {isLoadingGPS && (
              <ActivityIndicator size="small" color={colors.primary} />
            )}
          </View>

          <Pressable
            onPress={onToggleSimulation}
            style={[
              styles.simTogglePill,
              isSimulatedInside && styles.simTogglePillActive,
            ]}
          >
            <Text
              style={[
                styles.simToggleText,
                isSimulatedInside && styles.simToggleTextActive,
              ]}
            >
              {isSimulatedInside ? 'GPS Asli' : 'Tes di GKB 3'}
            </Text>
          </Pressable>
        </View>

        {/* Pemilih Denah Per Kampus UMM */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.campusSelectorRow}
        >
          {campuses.map((c) => {
            const active = c.id === activeCampus.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => onSelectCampus(c)}
                style={[styles.campusChip, active && styles.campusChipActive]}
              >
                <Text
                  style={[
                    styles.campusChipText,
                    active && styles.campusChipTextActive,
                  ]}
                >
                  {c.shortName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Right-Side Floating Circular Controls */}
      <View
        style={[
          styles.rightControls,
          selectedIncident ? styles.rightControlsRaised : styles.rightControlsLow,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fokus ke denah kampus"
          style={({ pressed }) => [
            styles.circleControlBtn,
            pressed && styles.btnPressed,
          ]}
          onPress={handleFocusCampusOrUser}
        >
          <Ionicons name="locate" size={20} color={colors.textMain} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ubah lapisan peta satelit"
          style={({ pressed }) => [
            styles.circleControlBtn,
            mapType === 'hybrid' && styles.circleControlBtnActive,
            pressed && styles.btnPressed,
          ]}
          onPress={() =>
            setMapType((prev) => (prev === 'standard' ? 'hybrid' : 'standard'))
          }
        >
          <Ionicons
            name="layers-outline"
            size={20}
            color={mapType === 'hybrid' ? colors.textInverse : colors.textMain}
          />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
  },
  topOverlayWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    gap: 8,
  },
  topFloatingBar: {
    marginHorizontal: spacing.md,
    height: 46,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    ...shadows.sm,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  gpsDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusTitle: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
    flexShrink: 1,
  },
  simTogglePill: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  simTogglePillActive: {
    backgroundColor: colors.verifiedLight,
    borderColor: colors.verified,
  },
  simToggleText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  simToggleTextActive: {
    color: colors.verified,
  },
  campusSelectorRow: {
    paddingHorizontal: spacing.md,
    gap: 6,
  },
  campusChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  campusChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  campusChipText: {
    fontSize: 12,
    fontWeight: typography.weight.semibold,
    color: colors.textBody,
  },
  campusChipTextActive: {
    color: colors.textInverse,
  },
  landmarkTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  landmarkAssemblyTag: {
    backgroundColor: colors.successLight,
    borderColor: '#A7F3D0',
  },
  landmarkTagText: {
    fontSize: 9.5,
    fontWeight: typography.weight.semibold,
    color: colors.secondary,
  },
  landmarkAssemblyText: {
    color: colors.success,
  },
  simUserOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(37, 99, 235, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  simUserDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.verified,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  markerWrapper: {
    alignItems: 'center',
  },
  radiusTag: {
    backgroundColor: colors.surface,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.danger,
    marginBottom: 4,
  },
  radiusTagText: {
    fontSize: 10,
    fontWeight: typography.weight.bold,
    color: colors.danger,
  },
  markerPin: {
    width: 34,
    height: 34,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
    ...shadows.md,
  },
  markerPinDefault: {
    backgroundColor: colors.primary,
  },
  markerPinSelected: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.danger,
    borderWidth: 2.5,
  },
  markerTip: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
  rightControls: {
    position: 'absolute',
    right: spacing.md,
    gap: 10,
  },
  rightControlsLow: {
    bottom: 76,
  },
  rightControlsRaised: {
    bottom: 248,
  },
  circleControlBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  circleControlBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  btnPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
});
