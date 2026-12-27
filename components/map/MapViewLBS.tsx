import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/map-view.style';
import { DUPLICATE_RADIUS_METERS } from '../../lib/actions/geo.actions';
import type { MapViewLBSProps } from '../../lib/types/map.types';

type WebViewHandle = { injectJavaScript: (script: string) => void };
const LeafletWebView = WebView as unknown as React.ComponentType<Record<string, unknown>>;

/**
 * Peta LBS Interaktif UMM (Android/iOS) berbasis Leaflet + CartoDB/OpenStreetMap
 * di dalam `react-native-webview` — gratis penuh tanpa Google Maps API key / billing.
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
  const webViewRef = useRef<WebViewHandle | null>(null);
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { isCompactHeight, isLandscape, mapControlsRaisedBottom } =
    useResponsiveLayout();
  const styles = useThemedStyles(createStyles);
  const [mapLayer, setMapLayer] = useState<'osm' | 'satellite'>('osm');
  const [mapReady, setMapReady] = useState(false);

  const showUserDot =
    Boolean(userCoords) && (isSimulatedInside || permissionGranted);

  const mapPayload = useMemo(
    () => ({
      campusId: activeCampus.id,
      center: selectedIncident ? selectedIncident.coordinates : activeCampus.center,
      campusCenter: activeCampus.center,
      zoom: selectedIncident ? 18 : 16,
      isDark,
      userCoords: showUserDot ? userCoords : null,
      boundary: activeCampus.boundary,
      boundaryStroke: colors.mapBoundaryStroke,
      userDotColor: colors.mapUserDot,
      userHaloColor: colors.mapUserHalo,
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
    }),
    [
      activeCampus,
      colors.danger,
      colors.mapBoundaryStroke,
      colors.mapUserDot,
      colors.mapUserHalo,
      colors.primary,
      colors.radiusCircle,
      colors.radiusStroke,
      colors.textInverse,
      incidents,
      isDark,
      selectedIncident,
      showUserDot,
      userCoords,
    ]
  );

  // HTML dasar hanya dibangun ulang ketika tema atau sumber tile berubah
  // agar WebView tidak berkedip saat filter/marker berubah.
  const mapHtml = useMemo(() => {
    const tileUrl =
      mapLayer === 'osm'
        ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

    const tileAttribution =
      mapLayer === 'osm' ? '© OpenStreetMap' : '© Esri World Imagery';

    const tileFilterCss =
      isDark && mapLayer === 'osm'
        ? '.leaflet-tile-pane { filter: invert(100%) hue-rotate(180deg) brightness(92%) contrast(90%); }'
        : '';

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
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: ${bgHex}; font-family: -apple-system, Roboto, sans-serif; }
    ${tileFilterCss}
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.65; }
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
      width: fit-content; transform: translate(-50%, -50%);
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
    (function () {
      const initialData = ${JSON.stringify(mapPayload)};
      const map = L.map('map', { zoomControl: false, attributionControl: true })
        .setView([initialData.center.latitude, initialData.center.longitude], initialData.zoom);

      L.tileLayer(${JSON.stringify(tileUrl)}, {
        maxZoom: 19,
        attribution: ${JSON.stringify(tileAttribution)}
      }).addTo(map);

      const boundaryLayer = L.layerGroup().addTo(map);
      const landmarkLayer = L.layerGroup().addTo(map);
      const userLayer = L.layerGroup().addTo(map);
      const incidentLayer = L.layerGroup().addTo(map);

      let lastCampusId = null;
      let lastSelectedId = null;

      const glyph = {
        bencana: '!',
        drainase: '💧',
        listrik: '⚡',
        pohon: '🌿',
        kebersihan: '♻',
        fasilitas: '🔧',
        lainnya: '•'
      };

      function post(msg) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(msg));
        }
      }

      map.on('click', function () {
        post({ type: 'MAMORI_CLEAR_INCIDENT' });
      });

      function renderData(data, forceCenter) {
        boundaryLayer.clearLayers();
        landmarkLayer.clearLayers();
        userLayer.clearLayers();
        incidentLayer.clearLayers();

        if (data.boundary && data.boundary.length >= 3) {
          const latlngs = data.boundary.map(function (p) { return [p.latitude, p.longitude]; });
          L.polygon(latlngs, {
            color: data.boundaryStroke,
            weight: 3,
            opacity: 0.95,
            dashArray: '8, 5',
            fillColor: data.boundaryStroke,
            fillOpacity: data.isDark ? 0.16 : 0.11,
          }).addTo(boundaryLayer);
        }

        (data.landmarks || []).forEach(function (lm) {
          const cls = lm.kind === 'assembly_point' ? 'lm-label assembly' : 'lm-label';
          const icon = L.divIcon({
            className: '',
            html: '<div class="' + cls + '">' + String(lm.name).replace(/</g, '&lt;') + '</div>',
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          });
          L.marker([lm.coordinates.latitude, lm.coordinates.longitude], { icon, interactive: false }).addTo(landmarkLayer);
        });

        if (data.userCoords) {
          const userIcon = L.divIcon({
            className: '',
            html: '<div class="user-dot"></div>',
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          });
          L.marker([data.userCoords.latitude, data.userCoords.longitude], { icon: userIcon, interactive: false }).addTo(userLayer);
        }

        (data.incidents || []).forEach(function (inc) {
          const isSel = inc.id === data.selectedId;
          if (isSel) {
            L.circle([inc.coordinates.latitude, inc.coordinates.longitude], {
              radius: data.radiusMeters,
              color: data.dangerColor || '#DC2626',
              weight: 2,
              fillColor: data.dangerColor || '#DC2626',
              fillOpacity: 0.16,
            }).addTo(incidentLayer);
          }
          const size = isSel ? 40 : 34;
          const icon = L.divIcon({
            className: '',
            html: '<div class="mamori-pin ' + (isSel ? 'selected' : '') + '">' + (glyph[inc.category] || '!') + '</div>',
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
          });
          const marker = L.marker([inc.coordinates.latitude, inc.coordinates.longitude], { icon }).addTo(incidentLayer);
          marker.on('click', function (e) {
            L.DomEvent.stopPropagation(e);
            post({ type: 'MAMORI_SELECT_INCIDENT', id: inc.id });
          });
        });

        if (forceCenter || lastCampusId !== data.campusId || lastSelectedId !== data.selectedId) {
          lastCampusId = data.campusId;
          lastSelectedId = data.selectedId;
          map.setView([data.center.latitude, data.center.longitude], data.zoom, { animate: true });
        }
      }

      window.__mamoriUpdate = renderData;
      window.__mamoriFocus = function (lat, lng, zoom) {
        map.setView([lat, lng], zoom, { animate: true });
      };

      renderData(initialData, false);
      post({ type: 'MAMORI_MAP_READY' });
    })();
  </script>
</body>
</html>`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapLayer, isDark]);

  // Sinkronkan marker/poligon/kampus/userCoords ke WebView tanpa reload HTML
  useEffect(() => {
    if (!mapReady || !webViewRef.current) return;
    const serialized = JSON.stringify(mapPayload);
    webViewRef.current.injectJavaScript(
      `window.__mamoriUpdate && window.__mamoriUpdate(${serialized}, false); true;`
    );
  }, [mapPayload, mapReady]);

  const handleWebViewMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data) as {
          type?: string;
          id?: string;
        };
        if (msg.type === 'MAMORI_MAP_READY') {
          setMapReady(true);
        } else if (msg.type === 'MAMORI_SELECT_INCIDENT' && msg.id) {
          const found = incidents.find((item) => item.id === msg.id) || null;
          onSelectIncident(found);
        } else if (msg.type === 'MAMORI_CLEAR_INCIDENT') {
          onSelectIncident(null);
        }
      } catch {
        // Abaikan pesan non-JSON
      }
    },
    [incidents, onSelectIncident]
  );

  const handleFocusCampusOrUser = useCallback(() => {
    onRefreshGPS();
    const target =
      isInsideCampus && userCoords ? userCoords : activeCampus.center;
    const zoom = isInsideCampus && userCoords ? 18 : 16;
    webViewRef.current?.injectJavaScript(
      `window.__mamoriFocus && window.__mamoriFocus(${target.latitude}, ${target.longitude}, ${zoom}); true;`
    );
  }, [activeCampus.center, isInsideCampus, onRefreshGPS, userCoords]);

  return (
    <View style={styles.container}>
      <LeafletWebView
        ref={webViewRef}
        source={{ html: mapHtml }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="compatibility"
        style={StyleSheet.absoluteFill}
        onMessage={handleWebViewMessage}
        onLoadStart={() => setMapReady(false)}
      />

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
                bottom: isLandscape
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
});
