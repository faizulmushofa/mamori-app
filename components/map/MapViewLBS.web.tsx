import React, { createElement, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/map-view.style';
import { DUPLICATE_RADIUS_METERS } from '../../lib/actions/geo.actions';
import type { MapViewLBSProps } from '../../lib/types/map.types';

/**
 * Implementasi Web Peta UMM Kampus III (Leaflet + CartoDB Positron Light)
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
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { mapControlsRaisedBottom } = useResponsiveLayout();
  const [mapLayer, setMapLayer] = useState<'osm' | 'satellite'>('osm');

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
      mapLayer === 'osm'
        ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

    const tileFilterCss =
      isDark && mapLayer === 'osm'
        ? '.leaflet-tile-pane { filter: invert(100%) hue-rotate(180deg) brightness(92%) contrast(90%); }'
        : '';

    const payload = JSON.stringify({
      center,
      zoom,
      isDark,
      userCoords,
      boundary: activeCampus.boundary,
      boundaryStroke: colors.mapBoundaryStroke,
      userDotColor: colors.mapUserDot,
      pinBg: colors.primary,
      pinFg: colors.textInverse,
      dangerColor: colors.danger,
      radiusStroke: colors.radiusStroke,
      radiusFill: colors.radiusCircle,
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

    const bgHex = isDark ? '#090D16' : '#F1F5F9';
    const labelBg = isDark ? 'rgba(17,24,39,0.92)' : 'rgba(255,255,255,0.94)';
    const labelBorder = isDark ? '#334155' : '#E2E8F0';
    const labelText = isDark ? '#E2E8F0' : '#475569';
    const assemblyBg = isDark ? 'rgba(16,185,129,0.2)' : '#ECFDF5';
    const assemblyBorder = isDark ? 'rgba(52,211,153,0.45)' : '#A7F3D0';
    const assemblyText = isDark ? '#34D399' : '#059669';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: ${bgHex}; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
    ${tileFilterCss}
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.6; }
    .mamori-pin {
      width: 34px; height: 34px; border-radius: 11px;
      background: ${colors.primary}; border: 2.5px solid ${colors.surface};
      box-shadow: 0 4px 10px rgba(0,0,0,0.28);
      display: flex; align-items: center; justify-content: center;
      color: ${colors.textInverse}; font-size: 14px; font-weight: 700;
    }
    .mamori-pin.selected {
      width: 40px; height: 40px; border-radius: 13px;
      background: ${colors.danger}; color: #FFFFFF;
    }
    .lm-label {
      background: ${labelBg}; border: 1px solid ${labelBorder};
      border-radius: 4px; padding: 2px 6px; font-size: 10px;
      font-weight: 600; color: ${labelText}; white-space: nowrap;
    }
    .lm-label.assembly {
      background: ${assemblyBg}; border-color: ${assemblyBorder}; color: ${assemblyText};
    }
    .user-dot {
      width: 14px; height: 14px; border-radius: 50%;
      background: ${colors.mapUserDot}; border: 2.5px solid #FFFFFF;
      box-shadow: 0 0 0 7px ${colors.mapUserHalo};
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
        color: data.boundaryStroke,
        weight: 3,
        opacity: 0.95,
        dashArray: '8, 5',
        fillColor: data.boundaryStroke,
        fillOpacity: data.isDark ? 0.16 : 0.11,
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
  }, [activeCampus, incidents, selectedIncident, userCoords, mapLayer, colors, isDark]);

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

      <View
        style={[
          styles.rightControls,
          selectedIncident
            ? { bottom: mapControlsRaisedBottom }
            : styles.rightControlsLow,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fokus ke denah kampus"
          style={({ pressed }) => [
            styles.circleControlBtn,
            pressed && styles.btnPressed,
          ]}
          onPress={onRefreshGPS}
        >
          <Ionicons name="locate" size={20} color={colors.textMain} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ubah lapisan peta satelit"
          style={({ pressed }) => [
            styles.circleControlBtn,
            mapLayer === 'satellite' && styles.circleControlBtnActive,
            pressed && styles.btnPressed,
          ]}
          onPress={() =>
            setMapLayer((prev) => (prev === 'osm' ? 'satellite' : 'osm'))
          }
        >
          <Ionicons
            name="layers-outline"
            size={20}
            color={mapLayer === 'satellite' ? colors.textInverse : colors.textMain}
          />
        </Pressable>
      </View>
    </View>
  );
};
