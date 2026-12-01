import { formatRupiah } from '@/lib/format';
import type { Destination } from '@/types';
import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';

export interface DestinationMapProps {
  destination?: Destination;
  destinations?: Destination[];
  interactive?: boolean;
  showRoadLayer?: boolean;
  showSignalLayer?: boolean;
  userPosition?: { lat: number; lng: number } | null;
  navigationProgress?: number | null;
  onSelectDestination?: (destinationId: string) => void;
  className?: string;
  recenterKey?: number;
}

function interpolateRoutePoint(
  points: Array<[number, number]>,
  progress: number,
): [number, number] | null {
  if (points.length === 0) return null;
  if (points.length === 1) return points[0]!;
  const clamped = Math.max(0, Math.min(1, progress));
  const scaled = clamped * (points.length - 1);
  const idx = Math.min(points.length - 2, Math.floor(scaled));
  const t = scaled - idx;
  const p1 = points[idx]!;
  const p2 = points[idx + 1]!;
  return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t];
}

export function DestinationMap({
  destination,
  destinations,
  interactive = true,
  showRoadLayer = true,
  showSignalLayer = true,
  userPosition,
  navigationProgress = null,
  onSelectDestination,
  className = 'h-full w-full',
  recenterKey = 0,
}: DestinationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [zoomLevel, setZoomLevel] = useState(destination ? 13 : 8);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const initialCenter: [number, number] = destination
      ? [destination.coordinates.lat, destination.coordinates.lng]
      : [-8.18, 112.65];

    const map = L.map(el, {
      center: initialCenter,
      zoom: destination ? 13 : 8,
      zoomControl: false,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      touchZoom: interactive,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
    }).addTo(map);

    map.on('zoomend', () => {
      setZoomLevel(map.getZoom());
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [destination, interactive]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const layerGroup = L.layerGroup().addTo(map);

    if (destination) {
      const boundsPoints: L.LatLngExpression[] = [
        [destination.coordinates.lat, destination.coordinates.lng],
      ];
      const combinedPolyline: Array<[number, number]> = [];

      destination.roadSegments.forEach((segment) => {
        segment.points.forEach((pt) => {
          combinedPolyline.push(pt);
          boundsPoints.push(pt);
        });

        if (showRoadLayer) {
          const isGood = segment.condition === 'aspal_baik';
          L.polyline(segment.points, {
            color: isGood ? '#0284C7' : '#F59E0B',
            weight: 5,
            opacity: 0.92,
            dashArray: isGood ? undefined : '8 6',
          }).addTo(layerGroup);
        }
      });

      const gateIcon = L.divIcon({
        className: 'wk-map-pin',
        html: `<div style="display:flex;align-items:center;gap:4px;background:#0284C7;color:#fff;padding:4px 9px;border-radius:9999px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(15,23,42,0.18);border:2px solid #fff;">Loket Resmi Pokdarwis</div>`,
        iconSize: [142, 28],
        iconAnchor: [71, 14],
      });

      L.marker([destination.coordinates.lat, destination.coordinates.lng], {
        icon: gateIcon,
      }).addTo(layerGroup);

      if (showSignalLayer) {
        destination.blankSpotPoints.forEach((spot) => {
          boundsPoints.push([spot.lat, spot.lng]);
          const signalIcon = L.divIcon({
            className: 'wk-signal-pin',
            html: `<div style="background:#FEF3C7;color:#B45309;padding:3px 8px;border-radius:9999px;font-family:'Plus Jakarta Sans',sans-serif;font-size:10px;font-weight:700;white-space:nowrap;border:1.5px solid #F59E0B;box-shadow:0 2px 8px rgba(15,23,42,0.12);">Area Blank Spot Sinyal</div>`,
            iconSize: [130, 24],
            iconAnchor: [65, 12],
          });

          L.marker([spot.lat, spot.lng], { icon: signalIcon })
            .bindPopup(`<strong>Area Blank Spot Sinyal</strong><br/>${spot.label}`)
            .addTo(layerGroup);
        });
      }

      if (typeof navigationProgress === 'number') {
        const navPoint = interpolateRoutePoint(combinedPolyline, navigationProgress);
        if (navPoint) {
          const navIcon = L.divIcon({
            className: 'wk-nav-dot',
            html: `<div style="height:18px;width:18px;border-radius:9999px;background:#0284C7;border:3px solid #FFFFFF;box-shadow:0 0 0 6px rgba(56,189,248,0.35);"></div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          });
          L.marker(navPoint, { icon: navIcon }).addTo(layerGroup);
        }
      }

      if (userPosition) {
        const userIcon = L.divIcon({
          className: 'wk-user-dot',
          html: `<div style="height:14px;width:14px;border-radius:9999px;background:#15803D;border:2.5px solid #FFFFFF;box-shadow:0 2px 8px rgba(15,23,42,0.25);"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([userPosition.lat, userPosition.lng], { icon: userIcon }).addTo(layerGroup);
      }

      if (navigationProgress === null) {
        if (boundsPoints.length > 1) {
          map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36] });
        } else {
          map.setView([destination.coordinates.lat, destination.coordinates.lng], 13);
        }
      }
    } else if (destinations && destinations.length > 0) {
      // Simple grid clustering when zoomed out (zoom <= 9)
      if (zoomLevel <= 9 && destinations.length > 3) {
        const buckets = new Map<string, Destination[]>();
        destinations.forEach((d) => {
          const key = `${Math.round(d.coordinates.lat * 2)}:${Math.round(d.coordinates.lng * 2)}`;
          const list = buckets.get(key) ?? [];
          list.push(d);
          buckets.set(key, list);
        });

        buckets.forEach((group) => {
          if (group.length === 1) {
            const item = group[0]!;
            const priceIcon = L.divIcon({
              className: 'wk-price-pin',
              html: `<div style="background:#0284C7;color:#FFFFFF;padding:4px 9px;border-radius:9999px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(15,23,42,0.18);">${formatRupiah(item.htm.weekday)}</div>`,
              iconSize: [74, 26],
              iconAnchor: [37, 13],
            });
            const marker = L.marker([item.coordinates.lat, item.coordinates.lng], {
              icon: priceIcon,
            }).addTo(layerGroup);
            marker.on('click', () => onSelectDestination?.(item.id));
          } else {
            const avgLat = group.reduce((s, d) => s + d.coordinates.lat, 0) / group.length;
            const avgLng = group.reduce((s, d) => s + d.coordinates.lng, 0) / group.length;
            const clusterIcon = L.divIcon({
              className: 'wk-cluster-pin',
              html: `<div style="display:flex;align-items:center;justify-content:center;height:34px;width:34px;border-radius:9999px;background:#0284C7;color:#FFFFFF;font-family:'Plus Jakarta Sans',sans-serif;font-size:12px;font-weight:700;border:3px solid #E0F2FE;box-shadow:0 4px 14px rgba(15,23,42,0.2);">${group.length}</div>`,
              iconSize: [34, 34],
              iconAnchor: [17, 17],
            });
            const marker = L.marker([avgLat, avgLng], { icon: clusterIcon }).addTo(layerGroup);
            marker.on('click', () => {
              map.setView([avgLat, avgLng], Math.min(12, zoomLevel + 2));
            });
          }
        });
      } else {
        destinations.forEach((item) => {
          const priceIcon = L.divIcon({
            className: 'wk-price-pin',
            html: `<div style="background:#0284C7;color:#FFFFFF;padding:4px 9px;border-radius:9999px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(15,23,42,0.18);">${formatRupiah(item.htm.weekday)}</div>`,
            iconSize: [74, 26],
            iconAnchor: [37, 13],
          });

          const marker = L.marker([item.coordinates.lat, item.coordinates.lng], {
            icon: priceIcon,
          }).addTo(layerGroup);

          marker.on('click', () => {
            onSelectDestination?.(item.id);
          });
        });
      }
    }

    return () => {
      layerGroup.clearLayers();
      layerGroup.remove();
    };
  }, [
    destination,
    destinations,
    navigationProgress,
    onSelectDestination,
    recenterKey,
    showRoadLayer,
    showSignalLayer,
    userPosition,
    zoomLevel,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !destinations || destinations.length === 0 || destination) return;
    const allPoints: L.LatLngExpression[] = destinations.map((d) => [
      d.coordinates.lat,
      d.coordinates.lng,
    ]);
    if (allPoints.length > 1) {
      map.fitBounds(L.latLngBounds(allPoints), { padding: [30, 30] });
    }
  }, [destination, destinations, recenterKey]);

  return <div ref={containerRef} className={className} />;
}
