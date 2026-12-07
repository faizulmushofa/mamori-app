import type { Coordinates } from '../lib/types/geo.types';

export interface CampusLandmark {
  id: string;
  name: string;
  kind: 'building' | 'assembly_point' | 'mosque' | 'facility';
  coordinates: Coordinates;
}

export interface CampusZone {
  id: 'umm-3' | 'umm-2' | 'umm-1';
  shortName: string;
  name: string;
  address: string;
  center: Coordinates;
  zoomDelta: number;
  /** Titik simulasi default di dalam kampus untuk pengujian saat berada di luar kampus */
  demoAnchor: Coordinates;
  /** Poligon batas pagar area kampus (urutan searah jarum jam) */
  boundary: Coordinates[];
  landmarks: CampusLandmark[];
}

/**
 * Data Spasial Resmi Denah Universitas Muhammadiyah Malang (UMM)
 * Fokus Utama: Kampus III Terpadu (Jl. Raya Tlogomas No. 246, Malang)
 */
export const UMM_CAMPUSES: CampusZone[] = [
  {
    id: 'umm-3',
    shortName: 'UMM Kampus 3',
    name: 'UMM Kampus III Terpadu (Tlogomas)',
    address: 'Jl. Raya Tlogomas No. 246, Lowokwaru, Kota Malang',
    center: {
      latitude: -7.9209,
      longitude: 112.5972,
    },
    zoomDelta: 0.0052,
    // Dekat GKB III (~6m dari inc-001) untuk memudahkan demo deteksi duplikat 10m
    demoAnchor: {
      latitude: -7.91944,
      longitude: 112.59553,
    },
    boundary: [
      { latitude: -7.91845, longitude: 112.59445 }, // Batas Barat Laut (Area GKB III / Utara)
      { latitude: -7.91855, longitude: 112.59760 }, // Batas Utara (Aliran Brantas Utara)
      { latitude: -7.91965, longitude: 112.60015 }, // Batas Timur Laut (Area GKB I & II)
      { latitude: -7.92195, longitude: 112.60025 }, // Batas Tenggara (Belakang GKB II)
      { latitude: -7.92445, longitude: 112.59745 }, // Batas Selatan (Selatan UMM Dome)
      { latitude: -7.92425, longitude: 112.59495 }, // Batas Barat Daya (Area Dome & Karyawiguna)
      { latitude: -7.92105, longitude: 112.59465 }, // Gerbang Barat Jl. Raya Tlogomas (Masjid AR Fachruddin)
    ],
    landmarks: [
      {
        id: 'lm-gkb1',
        name: 'GKB I',
        kind: 'building',
        coordinates: { latitude: -7.92080, longitude: 112.59820 },
      },
      {
        id: 'lm-gkb2',
        name: 'GKB II',
        kind: 'building',
        coordinates: { latitude: -7.92110, longitude: 112.59920 },
      },
      {
        id: 'lm-gkb3',
        name: 'GKB III (Teknik)',
        kind: 'building',
        coordinates: { latitude: -7.91940, longitude: 112.59550 },
      },
      {
        id: 'lm-gkb4',
        name: 'GKB IV',
        kind: 'building',
        coordinates: { latitude: -7.91990, longitude: 112.59680 },
      },
      {
        id: 'lm-rektorat',
        name: 'Gedung Rektorat',
        kind: 'building',
        coordinates: { latitude: -7.92040, longitude: 112.59755 },
      },
      {
        id: 'lm-perpus',
        name: 'Perpustakaan Pusat',
        kind: 'facility',
        coordinates: { latitude: -7.92150, longitude: 112.59740 },
      },
      {
        id: 'lm-masjid',
        name: 'Masjid AR Fachruddin',
        kind: 'mosque',
        coordinates: { latitude: -7.92113, longitude: 112.59583 },
      },
      {
        id: 'lm-dome',
        name: 'Titik Kumpul UMM Dome',
        kind: 'assembly_point',
        coordinates: { latitude: -7.92365, longitude: 112.59585 },
      },
      {
        id: 'lm-helipad',
        name: 'Titik Kumpul Helipad',
        kind: 'assembly_point',
        coordinates: { latitude: -7.92075, longitude: 112.59665 },
      },
    ],
  },
  {
    id: 'umm-2',
    shortName: 'UMM Kampus 2',
    name: 'UMM Kampus II (Bendungan Sutami)',
    address: 'Jl. Bendungan Sutami No. 188, Sumbersari, Kota Malang',
    center: {
      latitude: -7.9572,
      longitude: 112.6142,
    },
    zoomDelta: 0.0032,
    demoAnchor: {
      latitude: -7.95722,
      longitude: 112.61422,
    },
    boundary: [
      { latitude: -7.95635, longitude: 112.61335 },
      { latitude: -7.95635, longitude: 112.61515 },
      { latitude: -7.95810, longitude: 112.61515 },
      { latitude: -7.95810, longitude: 112.61335 },
    ],
    landmarks: [
      {
        id: 'lm-k2-main',
        name: 'Gedung Kuliah Kampus II',
        kind: 'building',
        coordinates: { latitude: -7.95720, longitude: 112.61420 },
      },
    ],
  },
  {
    id: 'umm-1',
    shortName: 'UMM Kampus 1',
    name: 'UMM Kampus I (Jl. Bandung)',
    address: 'Jl. Bandung No. 1, Penanggungan, Klojen, Kota Malang',
    center: {
      latitude: -7.9734,
      longitude: 112.6231,
    },
    zoomDelta: 0.0028,
    demoAnchor: {
      latitude: -7.97342,
      longitude: 112.62312,
    },
    boundary: [
      { latitude: -7.97275, longitude: 112.62245 },
      { latitude: -7.97275, longitude: 112.62380 },
      { latitude: -7.97410, longitude: 112.62380 },
      { latitude: -7.97410, longitude: 112.62245 },
    ],
    landmarks: [
      {
        id: 'lm-k1-main',
        name: 'Gedung Pascasarjana Kampus I',
        kind: 'building',
        coordinates: { latitude: -7.97340, longitude: 112.62310 },
      },
    ],
  },
];

export const DEFAULT_CAMPUS: CampusZone = UMM_CAMPUSES[0];
