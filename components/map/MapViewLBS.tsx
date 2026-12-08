import React, { memo, useRef, useState, useEffect } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/map-view.style';
import { DUPLICATE_RADIUS_METERS } from '../../lib/actions/geo.actions';
import type { IncidentCategory } from '../../lib/types/incident.types';
import type { MapViewLBSProps } from '../../lib/types/map.types';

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
 */
export const MapViewLBS = memo<MapViewLBSProps>(function MapViewLBS({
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
}) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { mapControlsRaisedBottom, isCompactHeight, isLandscape } =
    useResponsiveLayout();
  const mapRef = useRef<MapView | null>(null);
  const [mapType, setMapType] = useState<'standard' | 'hybrid'>('standard');
  // Izinkan Google Maps / Apple Maps merender ulang bitmap marker saat mount, tema berubah, atau pin dipilih sebelum membekukan tracksViewChanges.
  const markerSignature = `${activeCampus.id}:${isDark}:${selectedIncident?.id ?? ''}:${incidents.length}:${isSimulatedInside}`;
  const [settledSignature, setSettledSignature] = useState<string>('');
  const trackMarkerChanges = settledSignature !== markerSignature;

  useEffect(() => {
    const timer = setTimeout(() => setSettledSignature(markerSignature), 450);
    return () => clearTimeout(timer);
  }, [markerSignature]);

  const initialRegion: Region = {
    latitude: activeCampus.center.latitude,
    longitude: activeCampus.center.longitude,
    latitudeDelta: activeCampus.zoomDelta,
    longitudeDelta: activeCampus.zoomDelta,
  };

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
        userInterfaceStyle={isDark ? 'dark' : 'light'}
        showsUserLocation={permissionGranted && !isSimulatedInside}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
        onPress={() => onSelectIncident(null)}
      >
        <Polygon
          coordinates={activeCampus.boundary}
          strokeColor={colors.mapBoundaryStroke}
          strokeWidth={3}
          fillColor={colors.mapBoundaryFill}
        />

        {activeCampus.landmarks.map((lm) => {
          const isAssembly = lm.kind === 'assembly_point';
          return (
            <Marker
              key={`${lm.id}-${isDark ? 'dark' : 'light'}`}
              coordinate={lm.coordinates}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={trackMarkerChanges}
            >
              <View
                collapsable={false}
                style={[
                  styles.landmarkTag,
                  isAssembly && styles.landmarkAssemblyTag,
                ]}
              >
                {isAssembly && (
                  <Ionicons name="shield-checkmark" size={11} color={colors.success} />
                )}
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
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

        {isSimulatedInside && userCoords && (
          <Marker
            coordinate={userCoords}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={trackMarkerChanges}
          >
            <View collapsable={false} style={styles.simUserOuter}>
              <View style={styles.simUserDot} />
            </View>
          </Marker>
        )}

        {selectedIncident && (
          <Circle
            center={selectedIncident.coordinates}
            radius={DUPLICATE_RADIUS_METERS}
            fillColor={colors.radiusCircle}
            strokeColor={colors.radiusStroke}
            strokeWidth={2}
          />
        )}

        {incidents.map((inc) => {
          const isSelected = selectedIncident?.id === inc.id;
          return (
            <Marker
              key={`${inc.id}-${isSelected ? 'sel' : 'def'}-${isDark ? 'dark' : 'light'}`}
              coordinate={inc.coordinates}
              anchor={{ x: 0.5, y: 1 }}
              onPress={(e) => {
                e.stopPropagation();
                onSelectIncident(inc);
              }}
              tracksViewChanges={trackMarkerChanges}
            >
              <View collapsable={false} style={styles.markerWrapper}>
                <View
                  style={[
                    styles.markerPin,
                    isSelected ? styles.markerPinSelected : styles.markerPinDefault,
                  ]}
                >
                  <Ionicons
                    name={getCategoryPinIcon(inc.category)}
                    size={isSelected ? 18 : 15}
                    color={isSelected ? colors.textOnAccent : colors.textInverse}
                  />
                </View>
                <View
                  style={[
                    styles.markerStem,
                    {
                      backgroundColor: isSelected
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

      <View
        style={[
          styles.topOverlayWrap,
          {
            top: isCompactHeight ? Math.max(insets.top, 6) : topInset + 6,
            left: isLandscape ? insets.left : 0,
            right: isLandscape ? insets.right : 0,
            gap: isCompactHeight ? 6 : 8,
          },
        ]}
      >
        <View
          style={[
            styles.topFloatingBar,
            isCompactHeight && { height: 40, borderRadius: 12 },
          ]}
        >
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

      <View
        style={[
          styles.rightControls,
          { right: isLandscape ? Math.max(insets.right, 12) : 12 },
          selectedIncident
            ? {
              bottom:
                isLandscape
                  ? 50 + Math.max(insets.bottom, 8) + 12
                  : mapControlsRaisedBottom + 56,
            }
            : {
              bottom:
                (isCompactHeight ? 56 : 64) +
                Math.max(insets.bottom, isCompactHeight ? 8 : 14) +
                60,
            },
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
});
