import React, { createElement, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radii, typography, shadows } from '../../constants/tokens';
import { DUPLICATE_RADIUS_METERS } from '../../lib/actions/geo.actions';
import type { MapViewLBSProps } from './MapViewLBS.types';

/**
 * Implementasi Web Peta UMM Kampus III (Leaflet + CartoDB Positron Light)
 * Menampilkan batas poligon denah kampus UMM, gedung/titik kumpul, dan radius 10m.
 */
export const MapViewLBS: React.FC<MapViewLBSProps> = ({
  activeCampus,
  campuses,
  onSelectCampus,
  userCoords,
  isInsideCampus,
  isSimulatedInside,
  onToggleSimulation,
  isLoadingGPS,
  incidents,
  selectedIncident,
  onSelectIncident,
  onRefreshGPS,
  topInset = 16,
}) => {
  const [mapLayer, setMapLayer] = useState<'light' | 'osm'>('light');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handler = (event: MessageEvent) => {
      if (!event.data || typeof event.data !== 'object') return;
      if (event.data.type === 'MAMORI_SELECT_INCIDENT') {
        const found = incidents.find((item) => item.id === event.data.id) || null;
        onSelectIncident(found);
      } else if (event.data.type === 'MAMORI_CLEAR_INCIDENT') {
        onSelectIncident(null);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [incidents, onSelectIncident]);

  const mapHtml = useMemo(() => {
    const center = selectedIncident
      ? selectedIncident.coordinates
      : activeCampus.center;

    const zoom = selectedIncident ? 18 : 16;

    const tileUrl =
      mapLayer === 'light'
        ? 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const payload = JSON.stringify({
      center,
      zoom,
      userCoords,
      boundary: activeCampus.boundary,
      landmarks: activeCampus.landmarks,
      radiusMeters: DUPLICATE_RADIUS_METERS,
      incidents: incidents.map((i) => ({
        id: i.id,
        title: i.title,
        category: i.category,
        coordinates: i.coordinates,
      })),
      selectedId: selectedIncident?.id ?? null,
      tileUrl,
    });

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.6; }
    .mamori-pin {
      width: 34px; height: 34px; border-radius: 11px;
      background: #0F172A; border: 2.5px solid #FFFFFF;
      box-shadow: 0 4px 10px rgba(15,23,42,0.22);
      display: flex; align-items: center; justify-content: center;
      color: #FFFFFF; font-size: 14px; font-weight: 700;
    }
    .mamori-pin.selected {
      width: 40px; height: 40px; border-radius: 13px;
      background: #DC2626;
    }
    .lm-label {
      background: rgba(255,255,255,0.92); border: 1px solid #E2E8F0;
      border-radius: 4px; padding: 2px 6px; font-size: 10px;
      font-weight: 600; color: #475569; white-space: nowrap;
    }
    .lm-label.assembly {
      background: #ECFDF5; border-color: #A7F3D0; color: #059669;
    }
    .user-dot {
      width: 14px; height: 14px; border-radius: 50%;
      background: #2563EB; border: 2.5px solid #FFFFFF;
      box-shadow: 0 0 0 7px rgba(37,99,235,0.22);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const data = ${payload};
    const map = L.map('map', { zoomControl: false }).setView([data.center.latitude, data.center.longitude], data.zoom);
    L.tileLayer(data.tileUrl, { maxZoom: 20 }).addTo(map);

    if (data.boundary && data.boundary.length >= 3) {
      const latlngs = data.boundary.map(p => [p.latitude, p.longitude]);
      L.polygon(latlngs, {
        color: '#0F172A',
        weight: 2,
        dashArray: '6, 4',
        fillColor: '#0F172A',
        fillOpacity: 0.045,
      }).addTo(map);
    }

    (data.landmarks || []).forEach((lm) => {
      const cls = lm.kind === 'assembly_point' ? 'lm-label assembly' : 'lm-label';
      const icon = L.divIcon({
        className: '',
        html: '<div class="' + cls + '">' + lm.name + '</div>',
        iconSize: [90, 20],
        iconAnchor: [45, 10],
      });
      L.marker([lm.coordinates.latitude, lm.coordinates.longitude], { icon, interactive: false }).addTo(map);
    });

    map.on('click', () => {
      window.parent.postMessage({ type: 'MAMORI_CLEAR_INCIDENT' }, '*');
    });

    if (data.userCoords) {
      const userIcon = L.divIcon({ className: '', html: '<div class="user-dot"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });
      L.marker([data.userCoords.latitude, data.userCoords.longitude], { icon: userIcon }).addTo(map);
    }

    const glyph = { bencana: '!', drainase: '💧', listrik: '⚡', pohon: '🌿', kebersihan: '♻', fasilitas: '🔧', lainnya: '•' };

    data.incidents.forEach((inc) => {
      const isSel = inc.id === data.selectedId;
      if (isSel) {
        L.circle([inc.coordinates.latitude, inc.coordinates.longitude], {
          radius: data.radiusMeters,
          color: '#DC2626',
          weight: 2,
          fillColor: '#DC2626',
          fillOpacity: 0.16,
        }).addTo(map);
      }
      const size = isSel ? 40 : 34;
      const icon = L.divIcon({
        className: '',
        html: '<div class="mamori-pin ' + (isSel ? 'selected' : '') + '">' + (glyph[inc.category] || '!') + '</div>',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });
      const marker = L.marker([inc.coordinates.latitude, inc.coordinates.longitude], { icon }).addTo(map);
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        window.parent.postMessage({ type: 'MAMORI_SELECT_INCIDENT', id: inc.id }, '*');
      });
    });
  </script>
</body>
</html>`;
  }, [activeCampus, incidents, selectedIncident, userCoords, mapLayer]);

  return (
    <View style={styles.container}>
      {createElement('iframe', {
        srcDoc: mapHtml,
        title: 'Peta Denah UMM Mamori',
        style: {
          border: 'none',
          width: '100%',
          height: '100%',
          position: 'absolute',
          top: 0,
          left: 0,
        },
      })}

      {/* Top Floating Bar + Campus Switcher */}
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

      {/* Right Controls */}
      <View
        style={[
          styles.rightControls,
          selectedIncident ? styles.rightControlsRaised : styles.rightControlsLow,
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            styles.circleControlBtn,
            pressed && styles.btnPressed,
          ]}
          onPress={onRefreshGPS}
        >
          <Ionicons name="locate" size={20} color={colors.textMain} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.circleControlBtn,
            mapLayer === 'osm' && styles.circleControlBtnActive,
            pressed && styles.btnPressed,
          ]}
          onPress={() =>
            setMapLayer((prev) => (prev === 'light' ? 'osm' : 'light'))
          }
        >
          <Ionicons
            name="layers-outline"
            size={20}
            color={mapLayer === 'osm' ? colors.textInverse : colors.textMain}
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
  },
});
