import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { View, Text, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/map.style';
import { useLocationTracking } from '../../hooks/useLocationTracking';
import { useMamoriStore } from '../../stores/useMamoriStore';
import { MapViewLBS } from '../../components/map/MapViewLBS';
import { IncidentSummaryCard } from '../../components/map/IncidentSummaryCard';
import { DuplicateDetectionModal } from '../../components/map/DuplicateDetectionModal';
import {
  UMM_CAMPUSES,
  DEFAULT_CAMPUS,
  type CampusZone,
} from '../../data/campusZones';
import type { IncidentItem } from '../../lib/types/incident.types';
import {
  DUPLICATE_RADIUS_METERS,
  calculateHaversineDistance,
  isDuplicateCandidate,
  isPointInsidePolygon,
} from '../../lib/actions/geo.actions';

/**
 * Tab 2: Peta Denah UMM Terhubung ke Zustand UDF Store
 */
export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { mapSheetMaxWidth, isLandscape, isTablet, isCompactHeight } =
    useResponsiveLayout();
  const styles = useThemedStyles(createStyles);
  const { incidentId, focusTs } = useLocalSearchParams<{
    incidentId?: string;
    focusTs?: string;
  }>();

  const {
    coords,
    permissionGranted,
    isLoading: isLoadingGPS,
    errorMsg: gpsError,
    refresh,
  } = useLocationTracking();

  const incidents = useMamoriStore((s) => s.incidents);
  const activeCampus = useMamoriStore((s) => s.activeCampus);
  const setActiveCampus = useMamoriStore((s) => s.setActiveCampus);
  const mergeDuplicateConfirmation = useMamoriStore(
    (s) => s.mergeDuplicateConfirmation
  );

  const [isSimulatedInside, setIsSimulatedInside] = useState<boolean>(false);
  const routeFocusKey = incidentId ? `${incidentId}:${focusTs ?? ''}` : '';
  const [manualSelection, setManualSelection] = useState<{
    focusKey: string;
    id: string | null;
  }>(() => ({ focusKey: '', id: incidents[0]?.id ?? null }));

  const routeTarget = useMemo(
    () => (incidentId ? incidents.find((item) => item.id === incidentId) ?? null : null),
    [incidents, incidentId]
  );

  const selectedIncidentId =
    routeTarget && manualSelection.focusKey !== routeFocusKey
      ? routeTarget.id
      : manualSelection.id;

  const [duplicateModalVisible, setDuplicateModalVisible] = useState<boolean>(false);
  const [testedIncident, setTestedIncident] = useState<IncidentItem | null>(null);

  const selectedIncident = useMemo(
    () => incidents.find((item) => item.id === selectedIncidentId) ?? null,
    [incidents, selectedIncidentId]
  );

  const effectiveCoords = useMemo(() => {
    if (isSimulatedInside) {
      return activeCampus.demoAnchor;
    }
    if (!coords) return null;
    return { latitude: coords.latitude, longitude: coords.longitude };
  }, [coords, isSimulatedInside, activeCampus]);

  const isInsideCampus = useMemo(() => {
    if (!effectiveCoords) return false;
    return isPointInsidePolygon(effectiveCoords, activeCampus.boundary);
  }, [effectiveCoords, activeCampus]);

  const campusIncidents = useMemo(
    () =>
      incidents.filter(
        (item) => (item.campusId ?? 'umm-3') === activeCampus.id
      ),
    [incidents, activeCampus]
  );

  useEffect(() => {
    if (routeTarget) {
      const targetCampus =
        UMM_CAMPUSES.find((c) => c.id === (routeTarget.campusId ?? 'umm-3')) ??
        DEFAULT_CAMPUS;
      if (activeCampus.id !== targetCampus.id) {
        setActiveCampus(targetCampus);
      }
    }
  }, [routeTarget, activeCampus.id, setActiveCampus]);

  const handleSelectCampus = useCallback(
    (campus: CampusZone) => {
      setActiveCampus(campus);
      const firstInCampus =
        incidents.find((item) => (item.campusId ?? 'umm-3') === campus.id) ??
        null;
      setManualSelection({ focusKey: routeFocusKey, id: firstInCampus?.id ?? null });
    },
    [incidents, routeFocusKey, setActiveCampus]
  );

  const selectedDistance = useMemo(() => {
    if (!effectiveCoords || !selectedIncident) return null;
    return calculateHaversineDistance(
      effectiveCoords,
      selectedIncident.coordinates
    );
  }, [effectiveCoords, selectedIncident]);

  const handleSelectIncident = useCallback(
    (incident: IncidentItem | null) => {
      setManualSelection({ focusKey: routeFocusKey, id: incident?.id ?? null });
    },
    [routeFocusKey]
  );

  const handleCheckDuplicate = useCallback(
    (incident: IncidentItem) => {
      if (!effectiveCoords) {
        Alert.alert(
          'Lokasi Belum Tersedia',
          'Aktifkan izin GPS atau ketuk tombol "Tes di GKB 3" di kanan atas peta untuk mensimulasikan posisi di dalam UMM Kampus 3.'
        );
        return;
      }

      if (!isInsideCampus) {
        Alert.alert(
          'Di Luar Denah Kampus',
          `Posisi GPS Anda saat ini berada di luar garis denah ${activeCampus.shortName}. Ketuk "Tes di GKB 3" di kanan atas jika ingin menguji simulasi radius ${DUPLICATE_RADIUS_METERS}m di dalam kampus.`
        );
        return;
      }

      const isDup = isDuplicateCandidate(
        effectiveCoords,
        incident.coordinates,
        DUPLICATE_RADIUS_METERS
      );

      setTestedIncident(incident);

      if (isDup) {
        setDuplicateModalVisible(true);
      } else {
        const dist = calculateHaversineDistance(
          effectiveCoords,
          incident.coordinates
        );
        Alert.alert(
          `Di Luar Radius ${DUPLICATE_RADIUS_METERS} Meter`,
          `Jarak posisi Anda di kampus ke titik ini adalah ${dist} m (> ${DUPLICATE_RADIUS_METERS} m). Laporan Anda di titik ini akan menjadi temuan terpisah.`
        );
      }
    },
    [effectiveCoords, isInsideCampus, activeCampus]
  );

  const handleMergeDuplicate = useCallback(
    async (id: string) => {
      setDuplicateModalVisible(false);
      await mergeDuplicateConfirmation(id);
      Alert.alert(
        'Dukungan Ditambahkan',
        'Konfirmasi Anda berhasil digabungkan ke laporan ini dan langsung tampil di lini masa.'
      );
    },
    [mergeDuplicateConfirmation]
  );

  const handleCreateNewReport = useCallback(() => {
    setDuplicateModalVisible(false);
    router.push('/(tabs)/report');
  }, [router]);

  return (
    <View style={styles.container}>
      <MapViewLBS
        activeCampus={activeCampus}
        campuses={UMM_CAMPUSES}
        onSelectCampus={handleSelectCampus}
        userCoords={effectiveCoords}
        isInsideCampus={isInsideCampus}
        isSimulatedInside={isSimulatedInside}
        onToggleSimulation={() => setIsSimulatedInside((prev) => !prev)}
        permissionGranted={permissionGranted}
        isLoadingGPS={isLoadingGPS}
        gpsError={gpsError}
        incidents={campusIncidents}
        selectedIncident={selectedIncident}
        onSelectIncident={handleSelectIncident}
        onRefreshGPS={refresh}
        topInset={Math.max(insets.top, 12)}
      />

      {selectedIncident ? (
        <View
          style={[
            styles.bottomSheetOverlay,
            {
              left: isLandscape ? Math.max(insets.left, 12) : 12,
              bottom:
                (isCompactHeight ? 56 : 64) +
                Math.max(insets.bottom, isCompactHeight ? 8 : 14) +
                10,
              maxWidth: mapSheetMaxWidth,
              right: isLandscape || isTablet ? undefined : 12,
              width: isLandscape || isTablet ? mapSheetMaxWidth : undefined,
            },
          ]}
        >
          <IncidentSummaryCard
            incident={selectedIncident}
            userCoords={effectiveCoords}
            haversineDistance={selectedDistance}
            onCheckDuplicate={handleCheckDuplicate}
            onClose={() => handleSelectIncident(null)}
            onViewDetails={(inc) =>
              router.push({
                pathname: '/(tabs)',
                params: { incidentId: inc.id, focusTs: String(Date.now()) },
              })
            }
          />
        </View>
      ) : (
        <View
          style={[
            styles.bottomHintPill,
            {
              bottom:
                (isCompactHeight ? 56 : 64) +
                Math.max(insets.bottom, isCompactHeight ? 8 : 14) +
                10,
              maxWidth: mapSheetMaxWidth,
              alignSelf: 'center',
            },
          ]}
        >
          <Ionicons name="radio-button-on" size={14} color={colors.primary} />
          <Text style={styles.bottomHintText}>
            Ketuk pin di denah {activeCampus.shortName} untuk cek radius{' '}
            {DUPLICATE_RADIUS_METERS}m
          </Text>
        </View>
      )}

      <DuplicateDetectionModal
        visible={duplicateModalVisible}
        existingIncident={testedIncident}
        distanceMeters={
          effectiveCoords && testedIncident
            ? calculateHaversineDistance(
              effectiveCoords,
              testedIncident.coordinates
            )
            : null
        }
        onMerge={handleMergeDuplicate}
        onCreateNew={handleCreateNewReport}
        onCancel={() => setDuplicateModalVisible(false)}
      />
    </View>
  );
}
