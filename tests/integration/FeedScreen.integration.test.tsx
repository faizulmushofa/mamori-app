import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import FeedScreen from '../../app/(tabs)/index';
import { mamoriStore } from '../../stores/useMamoriStore';
import { DEFAULT_CAMPUS } from '../../data/campusZones';
import { calculateDistance, formatDistance } from '../../lib/actions/geo.actions';
import type { IncidentItem } from '../../lib/types/incident.types';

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

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) => children ?? null,
}));

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    View,
    useSharedValue: (init: number) => ({ value: init, set: jest.fn() }),
    useAnimatedStyle: () => ({}),
    withSequence: (v: unknown) => v,
    withSpring: (v: unknown) => v,
    cancelAnimation: jest.fn(),
    FadeOutDown: { duration: () => ({}) },
    SlideInDown: { duration: () => ({}) },
  };
});

jest.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    user: { id: 'user-student-1', email: 'student@mamori.ac.id' },
    profile: {
      id: 'user-student-1',
      name: 'Ahmad Faizul',
      email: 'student@mamori.ac.id',
      role: 'student',
      roles: ['student'],
    },
  }),
}));

// Gunakan kalkulasi Haversine asli dari geo.actions terhadap posisi pengguna di GKB III
const USER_COORDS_GKB3 = { latitude: -7.921182, longitude: 112.599301 };

jest.mock('../../hooks/useLocationTracking', () => {
  const geo = jest.requireActual('../../lib/actions/geo.actions');
  return {
    useLocationTracking: () => ({
      coords: USER_COORDS_GKB3,
      permissionGranted: true,
      isLoading: false,
      errorMsg: null,
      refresh: jest.fn(),
      getDistanceTo: (target: { latitude: number; longitude: number }) =>
        geo.calculateDistance(USER_COORDS_GKB3, target),
      formatDistanceTo: (target: { latitude: number; longitude: number }) =>
        geo.formatDistance(geo.calculateDistance(USER_COORDS_GKB3, target)),
    }),
  };
});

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
  addIncidentPhotoToSupabase: jest.fn(async () => ({
    ok: true,
    photoUrl: null,
    resolved: false,
  })),
  toggleIncidentConfirmationRemote: jest.fn(async () => ({
    upvoted: true,
    confirmationsCount: 15,
  })),
  updateIncidentStatusRemote: jest.fn(async () => ({ ok: true })),
}));

const FIXTURE_INCIDENTS: IncidentItem[] = [
  {
    id: 'inc-gkb3-bencana',
    campusId: 'umm-3',
    title: 'Tangga Darurat GKB III Licin',
    description: 'Genangan air di tangga darurat lantai 3.',
    category: 'bencana',
    severity: 'tinggi',
    status: 'terverifikasi',
    locationLabel: 'GKB III',
    coordinates: { latitude: -7.921185, longitude: 112.599305 }, // ~1 m dari user
    reporterId: 'user-2',
    reporterName: 'Rani Pratama',
    createdAt: '2026-12-20T09:00:00Z',
    updatedAt: '2026-12-20T09:10:00Z',
    confirmationsCount: 14,
  },
  {
    id: 'inc-dome-listrik',
    campusId: 'umm-3',
    title: 'Lampu Parkir UMM Dome Padam',
    description: 'Area parkir selatan gelap saat malam hari.',
    category: 'listrik',
    severity: 'sedang',
    status: 'dilaporkan',
    locationLabel: 'UMM Dome',
    coordinates: { latitude: -7.921255, longitude: 112.595863 }, // ~380 m dari user
    reporterId: 'user-3',
    reporterName: 'Budi Santoso',
    createdAt: '2026-12-20T08:00:00Z',
    updatedAt: '2026-12-20T08:05:00Z',
    confirmationsCount: 4,
  },
];

describe('Integration: FeedScreen + Zustand Store + Spasial Haversine', () => {
  beforeEach(() => {
    mamoriStore.setState({
      incidents: FIXTURE_INCIDENTS.map((item) => ({ ...item })),
      upvotedIds: {},
      resolvedVotedIds: {},
      activeCampus: DEFAULT_CAMPUS,
      isLoadingFeed: false,
      isRefreshing: false,
      isOnline: true,
      simulateOffline: false,
      dataSource: 'remote',
      drafts: [],
      syncBanner: { status: 'idle', current: 0, total: 0, message: '' },
    });
  });

  test('menampilkan daftar laporan dari store beserta jarak Haversine yang akurat', async () => {
    await render(<FeedScreen />);

    expect(await screen.findByText('Tangga Darurat GKB III Licin')).toBeOnTheScreen();
    expect(screen.getByText('Lampu Parkir UMM Dome Padam')).toBeOnTheScreen();

    // Verifikasi hasil kalkulasi jarak Haversine tampil pada kartu
    const domeDist = calculateDistance(
      USER_COORDS_GKB3,
      FIXTURE_INCIDENTS[1].coordinates
    );
    expect(
      screen.getByText(new RegExp(formatDistance(domeDist)))
    ).toBeOnTheScreen();
  });

  test('interaksi filter kategori dan pencarian RxJS memperbarui daftar UI secara akurat', async () => {
    await render(<FeedScreen />);
    expect(await screen.findByText('Tangga Darurat GKB III Licin')).toBeOnTheScreen();

    // 1. Klik chip kategori "Listrik"
    await fireEvent.press(screen.getAllByText('Listrik')[0]);

    await waitFor(() => {
      expect(screen.queryByText('Tangga Darurat GKB III Licin')).not.toBeOnTheScreen();
    });
    expect(screen.getByText('Lampu Parkir UMM Dome Padam')).toBeOnTheScreen();

    // 2. Kembali ke "Semua", lalu buka pencarian & ketik kata kunci
    await fireEvent.press(screen.getByText('Semua'));
    expect(await screen.findByText('Tangga Darurat GKB III Licin')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Cari laporan kampus' }));
    const searchInput = screen.getByPlaceholderText(/Cari/i);
    await fireEvent.changeText(searchInput, 'Tangga Darurat');

    await waitFor(() => {
      expect(screen.queryByText('Lampu Parkir UMM Dome Padam')).not.toBeOnTheScreen();
    });
    expect(screen.getByText('Tangga Darurat GKB III Licin')).toBeOnTheScreen();
  });

  test('klik tombol konfirmasi memperbarui Zustand store dan angka dukungan di UI', async () => {
    await render(<FeedScreen />);
    expect(await screen.findByText('Tangga Darurat GKB III Licin')).toBeOnTheScreen();

    const upvoteButtons = screen.getAllByRole('button', {
      name: 'Konfirmasi masalah masih ada di lokasi',
    });
    await fireEvent.press(upvoteButtons[0]);

    await waitFor(() => {
      expect(mamoriStore.getState().upvotedIds['inc-gkb3-bencana']).toBe(true);
    });

    const updated = mamoriStore
      .getState()
      .incidents.find((i) => i.id === 'inc-gkb3-bencana');
    expect(updated?.confirmationsCount).toBe(15);
  });
});
