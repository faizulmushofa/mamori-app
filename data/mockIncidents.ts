import type { IncidentItem } from '../types/incident';
import type { Coordinates } from '../lib/types/geo.types';
import { DEFAULT_CAMPUS } from './campusZones';

/** Titik tengah utama UMM Kampus III Terpadu (Jl. Raya Tlogomas No. 246, Malang) */
export const CAMPUS_CENTER: Coordinates = DEFAULT_CAMPUS.center;

export const MOCK_INCIDENTS: IncidentItem[] = [
  {
    id: 'inc-001',
    campusId: 'umm-3',
    title: 'Lampu Tangga Darurat GKB III Lantai 4 Mati Total',
    description:
      'Seluruh lampu penerangan tangga darurat sisi timur GKB III (Fakultas Teknik) padam total sejak sore. Area sangat gelap dan membahayakan mahasiswa saat turun kelas malam.',
    category: 'bencana',
    severity: 'tinggi',
    status: 'terverifikasi',
    locationLabel: 'GKB III (Teknik) • UMM Kampus 3',
    photoUrl:
      'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1080&q=80',
    coordinates: {
      latitude: -7.91942,
      longitude: 112.59552, // Berjarak ~3m dari titik anchor GKB III (masuk radius duplikat 10m)
    },
    reporterName: 'Rani Pratama',
    reporterRole: 'Mahasiswa Informatika',
    reporterAvatarUrl: 'https://i.pravatar.cc/150?img=47',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    evacuationBarrier: true,
    confirmationsCount: 14,
    commentsCount: 4,
    unresponsiveDays: 3,
    verifiedBy: 'resmi',
  },
  {
    id: 'inc-002',
    campusId: 'umm-3',
    title: 'Saluran Drainase Depan Perpustakaan Pusat UMM Meluap',
    description:
      'Tumpukan daun kering dan sedimen menutup grill saluran air di selasar masuk Perpustakaan Pusat UMM. Air menggenang setinggi mata kaki saat hujan deras.',
    category: 'drainase',
    severity: 'tinggi',
    status: 'dikerjakan',
    locationLabel: 'Perpustakaan Pusat • UMM Kampus 3',
    photoUrl:
      'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=1080&q=80',
    coordinates: {
      latitude: -7.92148,
      longitude: 112.59738,
    },
    reporterName: 'Ahmad Fauzi',
    reporterRole: 'Staf K3 Kampus',
    reporterAvatarUrl: 'https://i.pravatar.cc/150?img=12',
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    evacuationBarrier: true,
    confirmationsCount: 19,
    commentsCount: 7,
    unresponsiveDays: 2,
    verifiedBy: 'resmi',
  },
  {
    id: 'inc-003',
    campusId: 'umm-3',
    title: 'Dahan Pohon Rindang Retak di Jalur Jembatan Danau UMM',
    description:
      'Dahan besar condong dan retak tepat di atas jalur pejalan kaki sekitar Danau UMM arah Helipad menuju GKB I. Rawan patah saat angin kencang di Tlogomas.',
    category: 'pohon',
    severity: 'tinggi',
    status: 'terverifikasi',
    locationLabel: 'Jalur Danau & Helipad • UMM Kampus 3',
    photoUrl:
      'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1080&q=80',
    coordinates: {
      latitude: -7.92065,
      longitude: 112.59695,
    },
    reporterName: 'Fajar Nugroho',
    reporterRole: 'Mahasiswa FEB',
    reporterAvatarUrl: 'https://i.pravatar.cc/150?img=33',
    createdAt: new Date(Date.now() - 9 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    evacuationBarrier: false,
    confirmationsCount: 9,
    commentsCount: 3,
    unresponsiveDays: 1,
    verifiedBy: 'resmi',
  },
  {
    id: 'inc-004',
    campusId: 'umm-3',
    title: 'Panel Lampu Koridor GKB IV Lantai 2 Berkedip & Berdengung',
    description:
      'Lampu penerangan koridor barat GKB IV terus berkedip disertai bunyi dengung dari rumah lampu sejak pagi.',
    category: 'listrik',
    severity: 'sedang',
    status: 'dilaporkan',
    locationLabel: 'GKB IV Lt. 2 • UMM Kampus 3',
    photoUrl:
      'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1080&q=80',
    coordinates: {
      latitude: -7.91992,
      longitude: 112.59682,
    },
    reporterName: 'Dimas Saputra',
    reporterRole: 'Mahasiswa FKIP',
    reporterAvatarUrl: 'https://i.pravatar.cc/150?img=59',
    createdAt: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
    evacuationBarrier: false,
    confirmationsCount: 6,
    commentsCount: 2,
    unresponsiveDays: 1,
    verifiedBy: 'komunitas',
  },
  {
    id: 'inc-005',
    campusId: 'umm-3',
    title: 'Keran Tempat Wudhu Masjid AR Fachruddin Bocor Teratasi',
    description:
      'Sambungan pipa keran wudhu lantai dasar Masjid AR Fachruddin sempat bocor dan membuat lantai licin. Tim BAU/Sarpras sudah mengganti katup pagi ini.',
    category: 'fasilitas',
    severity: 'rendah',
    status: 'selesai',
    locationLabel: 'Masjid AR Fachruddin • UMM Kampus 3',
    photoUrl:
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1080&q=80',
    coordinates: {
      latitude: -7.92112,
      longitude: 112.59584,
    },
    reporterName: 'Dr. Siti Rahma',
    reporterRole: 'Dosen UMM',
    reporterAvatarUrl: 'https://i.pravatar.cc/150?img=44',
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    evacuationBarrier: false,
    confirmationsCount: 5,
    commentsCount: 2,
    unresponsiveDays: 0,
    verifiedBy: 'resmi',
  },
  {
    id: 'inc-006',
    campusId: 'umm-2',
    title: 'Lampu Penerangan Area Parkir Barat Kampus II Padam',
    description:
      'Dua titik lampu tiang parkir barat Kampus II Bendungan Sutami mati sehingga area parkir gelap selepas maghrib.',
    category: 'listrik',
    severity: 'sedang',
    status: 'dilaporkan',
    locationLabel: 'Parkir Barat • UMM Kampus 2',
    photoUrl:
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1080&q=80',
    coordinates: {
      latitude: -7.95724,
      longitude: 112.61425,
    },
    reporterName: 'Nadia Putri',
    reporterRole: 'Mahasiswa FIKES',
    reporterAvatarUrl: 'https://i.pravatar.cc/150?img=25',
    createdAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
    evacuationBarrier: false,
    confirmationsCount: 4,
    commentsCount: 1,
    unresponsiveDays: 1,
    verifiedBy: 'komunitas',
  },
];
