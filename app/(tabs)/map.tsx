import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radii, typography, shadows } from '../../constants/tokens';
import { useLocationTracking } from '../../hooks/useLocationTracking';
import { MapViewLBS } from '../../components/map/MapViewLBS';
import { IncidentSummaryCard } from '../../components/map/IncidentSummaryCard';
import { DuplicateDetectionModal } from '../../components/map/DuplicateDetectionModal';
import { MOCK_INCIDENTS } from '../../data/mockIncidents';
import {
  UMM_CAMPUSES,
  DEFAULT_CAMPUS,
  type CampusZone,
} from '../../data/campusZones';
import type { IncidentItem } from '../../types/incident';
import {
  DUPLICATE_RADIUS_METERS,
  calculateHaversineDistance,
  isDuplicateCandidate,
  isPointInsidePolygon,
} from '../../lib/actions/geo.actions';

/**
 * Tab 2: Peta Denah UMM (Kampus 3 Tlogomas, Kampus 2, Kampus 1)
 * Membatasi pantauan sesuai poligon denah per kampus & radius duplikat 10 meter.
 */
export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { incidentId } = useLocalSearchParams<{ incidentId?: string }>();

  const {
    coords,
    permissionGranted,
    isLoading: isLoadingGPS,
    errorMsg: gpsError,
    refresh,
  } = useLocationTracking();

  const [activeCampus, setActiveCampus] = useState<CampusZone>(DEFAULT_CAMPUS);
  const [isSimulatedInside, setIsSimulatedInside] = useState<boolean>(false);
  const [incidents, setIncidents] = useState<IncidentItem[]>(MOCK_INCIDENTS);
  const [selectedIncident, setSelectedIncident] = useState<IncidentItem | null>(
    () => MOCK_INCIDENTS[0] ?? null
  );

  const [duplicateModalVisible, setDuplicateModalVisible] = useState<boolean>(false);
  const [testedIncident, setTestedIncident] = useState<IncidentItem | null>(null);

  // Koordinat efektif (GPS asli perangkat vs titik simulasi di dalam kampus UMM)
  const effectiveCoords = useMemo(() => {
    if (isSimulatedInside) {
      return activeCampus.demoAnchor;
    }
    if (!coords) return null;
    return { latitude: coords.latitude, longitude: coords.longitude };
  }, [coords, isSimulatedInside, activeCampus]);

  // Cek apakah pengguna berada di dalam garis denah kampus aktif
  const isInsideCampus = useMemo(() => {
    if (!effectiveCoords) return false;
    return isPointInsidePolygon(effectiveCoords, activeCampus.boundary);
  }, [effectiveCoords, activeCampus]);

  // Filter daftar insiden sesuai kampus aktif
  const campusIncidents = useMemo(
    () =>
      incidents.filter(
        (item) => (item.campusId ?? 'umm-3') === activeCampus.id
      ),
    [incidents, activeCampus]
  );

  useEffect(() => {
    if (incidentId) {
      const target = incidents.find((item) => item.id === incidentId);
      if (target) {
        const targetCampus =
          UMM_CAMPUSES.find((c) => c.id === (target.campusId ?? 'umm-3')) ??
          DEFAULT_CAMPUS;
        setActiveCampus(targetCampus);
        setSelectedIncident(target);
      }
    }
  }, [incidentId, incidents]);

  const handleSelectCampus = useCallback(
    (campus: CampusZone) => {
      setActiveCampus(campus);
      const firstInCampus =
        incidents.find((item) => (item.campusId ?? 'umm-3') === campus.id) ??
        null;
      setSelectedIncident(firstInCampus);
    },
    [incidents]
  );

  const selectedDistance = useMemo(() => {
    if (!effectiveCoords || !selectedIncident) return null;
    return calculateHaversineDistance(
      effectiveCoords,
      selectedIncident.coordinates
    );
  }, [effectiveCoords, selectedIncident]);

  const handleSelectIncident = useCallback((incident: IncidentItem | null) => {
    setSelectedIncident((prev) => {
      if (!incident) return null;
      return prev?.id === incident.id ? prev : incident;
    });
  }, []);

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

  const handleMergeDuplicate = useCallback((id: string) => {
    setDuplicateModalVisible(false);
    setIncidents((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, confirmationsCount: item.confirmationsCount + 1 }
          : item
      )
    );
    setSelectedIncident((prev) =>
      prev && prev.id === id
        ? { ...prev, confirmationsCount: prev.confirmationsCount + 1 }
        : prev
    );
    Alert.alert(
      'Dukungan Ditambahkan',
      'Konfirmasi Anda digabungkan pada laporan gedung ini sebagai sinyal prioritas penanganan.'
    );
  }, []);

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
        <View style={styles.bottomSheetOverlay}>
          <IncidentSummaryCard
            incident={selectedIncident}
            userCoords={effectiveCoords}
            haversineDistance={selectedDistance}
            onCheckDuplicate={handleCheckDuplicate}
            onClose={() => setSelectedIncident(null)}
            onViewDetails={() => router.push('/(tabs)')}
          />
        </View>
      ) : (
        <View style={styles.bottomHintPill}>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
  },
  bottomSheetOverlay: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
  },
  bottomHintPill: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadows.sm,
  },
  bottomHintText: {
    fontSize: 12.5,
    fontWeight: typography.weight.medium,
    color: colors.secondary,
  },
});
