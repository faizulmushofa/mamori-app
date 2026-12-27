import React from 'react';
import { Alert } from 'react-native';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import MapScreen from '../../app/(tabs)/map';
import { mamoriStore } from '../../stores/useMamoriStore';
import { DEFAULT_CAMPUS, UMM_CAMPUSES } from '../../data/campusZones';
import {
  calculateHaversineDistance,
  DUPLICATE_RADIUS_METERS,
} from '../../lib/actions/geo.actions';
import type { IncidentItem } from '../../lib/types/incident.types';
import type { MapViewLBSProps } from '../../lib/types/map.types';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('react-native-reanimated', () => {
  const { View: RNView } = require('react-native');
  return {
    __esModule: true,
    default: { View: RNView },
    View: RNView,
    FadeOutDown: { duration: () => ({}) },
    SlideInDown: { duration: () => ({}) },
  };
});

// Simulasikan GPS awal berada di luar area kampus (Alun-Alun Malang)
jest.mock('../../hooks/useLocationTracking', () => ({
  useLocationTracking: () => ({
    coords: { latitude: -7.9826, longitude: 112.6308 },
    permissionGranted: true,
    isLoading: false,
    errorMsg: null,
    refresh: jest.fn(),
  }),
}));

jest.mock('../../lib/actions/incident.actions', () => ({
  fetchIncidentsWithFallback: jest.fn(async () => ({
    items: [],
    source: 'remote',
    isReachable: true,
  })),
  submitIncidentToSupabase: jest.fn(async () => ({
    incidentId: 'remote-1',
    syncedRemotely: true,
  })),
  toggleIncidentConfirmationRemote: jest.fn(async () => ({
    upvoted: true,
    confirmationsCount: 15,
  })),
}));

// Mock boundary native MapViewLBS saja; semua logika poligon, Haversine, store, & modal tetap asli
jest.mock('../../components/map/MapViewLBS', () => {
  const mockReact = require('react');
  const { View, Text, Pressable } = require('react-native');
  return {
    MapViewLBS: (props: MapViewLBSProps) =>
      mockReact.createElement(
        View,
        null,
        mockReact.createElement(
          Text,
          { testID: 'active-campus-label' },
          props.activeCampus.shortName
        ),
        mockReact.createElement(
          Text,
          { testID: 'geofence-status' },
          props.isInsideCampus ? 'INSIDE_CAMPUS' : 'OUTSIDE_CAMPUS'
        ),
        mockReact.createElement(
          Text,
          { testID: 'campus-incident-count' },
          String(props.incidents.length)
        ),
        mockReact.createElement(
          Pressable,
          {
            accessibilityRole: 'button',
            accessibilityLabel: 'Tes di GKB 3',
            onPress: props.onToggleSimulation,
          },
          mockReact.createElement(Text, null, 'Tes di GKB 3')
        ),
        props.campuses.map((campus) =>
          mockReact.createElement(
            Pressable,
            {
              key: campus.id,
              accessibilityRole: 'button',
              accessibilityLabel: `Pilih ${campus.shortName}`,
              onPress: () => props.onSelectCampus(campus),
            },
            mockReact.createElement(Text, null, campus.shortName)
          )
        )
      ),
  };
});

const MAP_INCIDENTS: IncidentItem[] = [
  {
    id: 'inc-umm3-gkb3',
    campusId: 'umm-3',
    title: 'Kabel Terkelupas Koridor GKB III',
    description: 'Berbahaya saat hujan di selasar lantai 1.',
    category: 'listrik',
    severity: 'tinggi',
    status: 'terverifikasi',
    locationLabel: 'GKB III',
    // ~1 m dari DEFAULT_CAMPUS.demoAnchor (-7.921185, 112.599305)
    coordinates: { latitude: -7.921182, longitude: 112.599301 },
    reporterName: 'Rani Pratama',
    createdAt: '2026-12-20T09:00:00Z',
    updatedAt: '2026-12-20T09:10:00Z',
    confirmationsCount: 14,
  },
  {
    id: 'inc-umm2-parkir',
    campusId: 'umm-2',
    title: 'Drainase Parkir Kampus II Tersumbat',
    description: 'Air meluap saat hujan deras.',
    category: 'drainase',
    severity: 'sedang',
    status: 'dilaporkan',
    locationLabel: 'UMM Kampus 2',
    coordinates: UMM_CAMPUSES[1].center,
    reporterName: 'Budi Santoso',
    createdAt: '2026-12-20T08:00:00Z',
    updatedAt: '2026-12-20T08:05:00Z',
    confirmationsCount: 3,
  },
];

describe('Integration: MapScreen + Zustand Store + Geofence Poligon & Duplikat 10m', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mamoriStore.setState({
      incidents: MAP_INCIDENTS.map((item) => ({ ...item })),
      upvotedIds: {},
      resolvedVotedIds: {},
      activeCampus: DEFAULT_CAMPUS,
      isLoadingFeed: false,
      isRefreshing: false,
      isOnline: true,
      simulateOffline: false,
      dataSource: 'remote',
      drafts: [],
    });
  });

  test('ganti kampus memperbarui Zustand activeCampus dan menyaring laporan peta', async () => {
    await render(<MapScreen />);

    expect(screen.getByTestId('active-campus-label')).toHaveTextContent('UMM Kampus 3');
    expect(screen.getByTestId('geofence-status')).toHaveTextContent('OUTSIDE_CAMPUS');
    expect(screen.getByText('Kabel Terkelupas Koridor GKB III')).toBeOnTheScreen();

    // Pindah ke UMM Kampus 2
    await fireEvent.press(screen.getByRole('button', { name: 'Pilih UMM Kampus 2' }));

    expect(mamoriStore.getState().activeCampus.id).toBe('umm-2');
    expect(screen.getByTestId('active-campus-label')).toHaveTextContent('UMM Kampus 2');
    expect(screen.getByText('Drainase Parkir Kampus II Tersumbat')).toBeOnTheScreen();
  });

  test('simulasi posisi dalam poligon UMM 3 memicu deteksi duplikat ≤10m dan merge ke Zustand store', async () => {
    await render(<MapScreen />);

    // Aktifkan simulasi lokasi di dalam poligon UMM Kampus 3 (demoAnchor)
    await fireEvent.press(screen.getByRole('button', { name: 'Tes di GKB 3' }));
    expect(screen.getByTestId('geofence-status')).toHaveTextContent('INSIDE_CAMPUS');

    // Verifikasi jarak Haversine ≤ 10m muncul di IncidentSummaryCard
    const expectedDist = calculateHaversineDistance(
      DEFAULT_CAMPUS.demoAnchor,
      MAP_INCIDENTS[0].coordinates
    );
    expect(expectedDist).toBeLessThanOrEqual(DUPLICATE_RADIUS_METERS);
    expect(
      screen.getByText(new RegExp(`${expectedDist} m dari Anda • ≤${DUPLICATE_RADIUS_METERS}m`))
    ).toBeOnTheScreen();

    // Klik "Uji Radius 10m" -> Modal Deteksi Duplikat terbuka
    await fireEvent.press(
      screen.getByRole('button', {
        name: `Uji radius duplikat ${DUPLICATE_RADIUS_METERS} meter`,
      })
    );
    expect(await screen.findByText('Laporan Serupa Ditemukan')).toBeOnTheScreen();

    // Klik gabung bukti tambahan -> state Zustand confirmationsCount naik
    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Gabung sebagai bukti tambahan pada laporan serupa',
      })
    );

    await waitFor(() => {
      const updated = mamoriStore
        .getState()
        .incidents.find((i) => i.id === 'inc-umm3-gkb3');
      expect(updated?.confirmationsCount).toBe(15);
    });
  });
});
