import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  getCategoryMeta,
} from '../lib/constants';
import { formatDateShort } from '../lib/validation';
import type { PublicIssuePin } from '../types';

function createCategoryIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: 'civiceye-marker',
    html: `<div class="civiceye-pin" style="background:${color}"><div class="civiceye-pin-inner"></div></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -30],
  });
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

interface IssueMapProps {
  pins: PublicIssuePin[];
  selectedId?: string | null;
  onSelectPin?: (complaintId: string) => void;
  height?: string;
}

export const IssueMap: React.FC<IssueMapProps> = ({
  pins,
  selectedId,
  onSelectPin,
  height = '100%',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Record<string, L.Marker>>({});

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      markerMapRef.current = {};
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerMapRef.current = {};

    if (pins.length === 0) {
      map.setView(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
      return;
    }

    const bounds = L.latLngBounds([]);

    pins.forEach((pin) => {
      const meta = getCategoryMeta(pin.category);
      const marker = L.marker([pin.latitude, pin.longitude], {
        icon: createCategoryIcon(meta.color),
      });

      const popupHtml = `
        <div class="map-popup">
          <div class="map-popup-title">${escapeHtml(meta.label)}</div>
          <div class="map-popup-row"><span>ID</span><strong>${escapeHtml(pin.complaintId)}</strong></div>
          <div class="map-popup-row"><span>Status</span><strong>${escapeHtml(pin.status)}</strong></div>
          <div class="map-popup-row"><span>Severity</span><strong>${escapeHtml(pin.severity)}</strong></div>
          <div class="map-popup-meta">
            ${escapeHtml(pin.address)}<br/>
            Reported: ${escapeHtml(formatDateShort(pin.createdAt))}
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        onSelectPin?.(pin.complaintId);
      });
      marker.addTo(layer);
      markerMapRef.current[pin.complaintId] = marker;
      bounds.extend([pin.latitude, pin.longitude]);
    });

    if (pins.length === 1) {
      map.setView([pins[0].latitude, pins[0].longitude], 15);
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [pins, onSelectPin]);

  useEffect(() => {
    if (!selectedId || !mapRef.current) return;
    const marker = markerMapRef.current[selectedId];
    if (marker) {
      const latLng = marker.getLatLng();
      mapRef.current.setView(latLng, Math.max(mapRef.current.getZoom(), 15), { animate: true });
      marker.openPopup();
    }
  }, [selectedId]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height, minHeight: 220 }}
      aria-label="Interactive OpenStreetMap view of civic issues"
    />
  );
};

interface LocationPickerMapProps {
  latitude: number | null;
  longitude: number | null;
  onChange?: (lat: number, lng: number) => void;
  interactive?: boolean;
}

export const LocationPickerMap: React.FC<LocationPickerMapProps> = ({
  latitude,
  longitude,
  onChange,
  interactive = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef<LocationPickerMapProps['onChange']>(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const initialCenter: [number, number] =
      latitude !== null && longitude !== null ? [latitude, longitude] : DEFAULT_MAP_CENTER;
    const initialZoom = latitude !== null && longitude !== null ? 15 : DEFAULT_MAP_ZOOM;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    if (interactive) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onChangeRef.current?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      });
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [interactive]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (latitude !== null && longitude !== null) {
      const icon = createCategoryIcon('#10B981');
      if (!markerRef.current) {
        markerRef.current = L.marker([latitude, longitude], { icon }).addTo(map);
      } else {
        markerRef.current.setLatLng([latitude, longitude]);
      }
      map.setView([latitude, longitude], Math.max(map.getZoom(), 15));
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', minHeight: 220 }}
      aria-label="Location picker map"
    />
  );
};
