import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

import { getCoverageMap } from '../../api/coverageApi';

function accessColor(minutes) {
  if (minutes <= 30) return '#16a34a';
  if (minutes <= 45) return '#eab308';
  return '#dc2626';
}

function parseMinutes(value) {
  const match = String(value).match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 999;
}

function providerClusterIcon(cluster) {
  const markers = cluster.getAllChildMarkers();

  const times = markers
    .map((m) => m.options.accessMinutes)
    .filter(Number.isFinite);

  const averageTime = times.length
    ? times.reduce((sum, value) => sum + value, 0) / times.length
    : 31;

  const color = accessColor(averageTime);
  const count = cluster.getChildCount();

  const size =
    count >= 6 ? 'large' : count >= 3 ? 'medium' : 'small';

  return L.divIcon({
    html: `
      <div
        class="provider-cluster provider-cluster-${size}"
        style="--cluster-color:${color}"
      >
        <span>${count}</span>
      </div>
    `,
    className: 'provider-cluster-wrapper',
    iconSize: [46, 46],
    iconAnchor: [23, 23],
  });
}

function createProviderIcon(minutes) {
  const ring = accessColor(minutes);

  return L.divIcon({
    html: `
      <div
        class="provider-marker"
        style="--marker-ring:${ring}"
      >
        <span class="provider-marker-dot"></span>
      </div>
    `,
    className: 'provider-marker-wrapper',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function createGapIcon(minutes) {
  const color = accessColor(minutes);

  return L.divIcon({
    html: `
      <div
        class="gap-marker"
        style="--gap-color:${color}"
      >
        <span>!</span>
      </div>
    `,
    className: 'gap-marker-wrapper',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

export default function ProviderLeafletMap({
  showProviders = true,
  showGaps = true,
  showAccessZones = false,
  selectedGap = null,
  onSelectGap,
  className = 'w-full h-full',
  initialZoom = 6,
  resetSignal = 0,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const providerLayerRef = useRef(null);
  const gapLayerRef = useRef(null);
  const accessLayerRef = useRef(null);

  // Backend map data
  const [mapData, setMapData] = useState({
    providers: [],
    gaps: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // =========================================================
  // LOAD COVERAGE DATA FROM NESTJS
  // =========================================================

  useEffect(() => {
    async function loadCoverageMap() {
      try {
        setLoading(true);
        setError(null);

        const data = await getCoverageMap();

        setMapData({
          providers: Array.isArray(data.providers)
            ? data.providers
            : [],
          gaps: Array.isArray(data.gaps)
            ? data.gaps
            : [],
        });
      } catch (err) {
        console.error('Failed to load coverage map:', err);
        setError('Unable to load coverage map data.');
      } finally {
        setLoading(false);
      }
    }

    loadCoverageMap();
  }, []);

  // =========================================================
  // CREATE LEAFLET MAP
  // =========================================================

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(containerRef.current, {
      zoomControl: false,
      scrollWheelZoom: true,
      attributionControl: true,
    }).setView([39.8283, -98.5795], initialZoom);

    L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
      },
    ).addTo(map);

    L.control
      .zoom({
        position: 'topright',
      })
      .addTo(map);

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });

    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();

      map.remove();

      mapRef.current = null;
    };
  }, [initialZoom]);

  // =========================================================
  // ADD BACKEND DATA TO MAP
  // =========================================================

  useEffect(() => {
    const map = mapRef.current;

    if (!map || loading) {
      return;
    }

    // Remove previous layers
    if (providerLayerRef.current) {
      map.removeLayer(providerLayerRef.current);
      providerLayerRef.current = null;
    }

    if (gapLayerRef.current) {
      map.removeLayer(gapLayerRef.current);
      gapLayerRef.current = null;
    }

    if (accessLayerRef.current) {
      map.removeLayer(accessLayerRef.current);
      accessLayerRef.current = null;
    }

    // =======================================================
    // PROVIDERS
    // =======================================================

    if (showProviders) {
      const clusterGroup = L.markerClusterGroup({
        showCoverageOnHover: false,
        spiderfyOnMaxZoom: true,
        zoomToBoundsOnClick: true,
        removeOutsideVisibleBounds: true,
        maxClusterRadius: 48,
        iconCreateFunction: providerClusterIcon,
      });

      mapData.providers.forEach((provider) => {
        const accessMinutes = Number(
          provider.accessMinutes ?? 999,
        );

        const latitude = Number(provider.latitude);
        const longitude = Number(provider.longitude);

        if (
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude)
        ) {
          return;
        }

        const marker = L.marker(
          [latitude, longitude],
          {
            icon: createProviderIcon(accessMinutes),
            title: provider.name,
            accessMinutes,
          },
        );

        marker.bindPopup(`
          <div class="provider-popup">
            <div class="provider-popup-title">
              ${provider.name}
            </div>

            <div class="provider-popup-specialty">
              ${provider.specialty}
            </div>

            <div class="provider-popup-access">
              ${accessMinutes} min access
            </div>

            <div class="provider-popup-status">
              ${provider.status ?? 'Active'}
            </div>
          </div>
        `);

        clusterGroup.addLayer(marker);
      });

      clusterGroup.addTo(map);

      providerLayerRef.current = clusterGroup;
    }

    // =======================================================
    // ACCESS ZONES
    // =======================================================

    if (showAccessZones) {
      const accessLayer = L.layerGroup();

      mapData.gaps.forEach((gap) => {
        const latitude = Number(gap.latitude);
        const longitude = Number(gap.longitude);

        if (
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude)
        ) {
          return;
        }

        const accessMinutes = parseMinutes(
          gap.avgTravelTime,
        );

        const zoneColor = accessColor(accessMinutes);

        L.circle(
          [latitude, longitude],
          {
            radius:
              accessMinutes <= 30
                ? 65000
                : accessMinutes <= 45
                  ? 80000
                  : 95000,

            color: zoneColor,
            fillColor: zoneColor,
            fillOpacity: 0.12,
            weight: 2,
            dashArray: '7 5',
            interactive: false,
          },
        ).addTo(accessLayer);
      });

      accessLayer.addTo(map);

      accessLayerRef.current = accessLayer;
    }

    // =======================================================
    // COVERAGE GAPS
    // =======================================================

    if (showGaps) {
      const gapLayer = L.layerGroup();

      mapData.gaps.forEach((gap) => {
        const latitude = Number(gap.latitude);
        const longitude = Number(gap.longitude);

        if (
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude)
        ) {
          return;
        }

        const accessMinutes = parseMinutes(
          gap.avgTravelTime,
        );

        const marker = L.marker(
          [latitude, longitude],
          {
            icon: createGapIcon(accessMinutes),
            title: gap.name,
            zIndexOffset: 500,
          },
        );

        marker.on('click', () => {
          if (onSelectGap) {
            onSelectGap(gap);
          }
        });

        marker.bindTooltip(gap.name, {
          direction: 'top',
          offset: [0, -16],
          className: 'gap-tooltip',
        });

        marker.addTo(gapLayer);
      });

      gapLayer.addTo(map);

      gapLayerRef.current = gapLayer;
    }

    return () => {
      if (providerLayerRef.current) {
        map.removeLayer(providerLayerRef.current);
        providerLayerRef.current = null;
      }

      if (gapLayerRef.current) {
        map.removeLayer(gapLayerRef.current);
        gapLayerRef.current = null;
      }

      if (accessLayerRef.current) {
        map.removeLayer(accessLayerRef.current);
        accessLayerRef.current = null;
      }
    };
  }, [
    mapData,
    loading,
    showProviders,
    showGaps,
    showAccessZones,
    onSelectGap,
  ]);

  // =========================================================
  // MOVE MAP TO SELECTED GAP
  // =========================================================

  useEffect(() => {
    if (!mapRef.current || !selectedGap) {
      return;
    }

    const latitude = Number(selectedGap.latitude);
    const longitude = Number(selectedGap.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      return;
    }

    mapRef.current.panTo(
      [latitude, longitude],
      {
        animate: true,
        duration: 0.45,
      },
    );
  }, [selectedGap]);

  // =========================================================
  // RESET MAP
  // =========================================================

  useEffect(() => {
    if (!mapRef.current) {
      return;
    }

    const providerCoordinates = mapData.providers
      .map((provider) => [
        Number(provider.latitude),
        Number(provider.longitude),
      ])
      .filter(
        ([lat, lng]) =>
          Number.isFinite(lat) &&
          Number.isFinite(lng),
      );

    const gapCoordinates = mapData.gaps
      .map((gap) => [
        Number(gap.latitude),
        Number(gap.longitude),
      ])
      .filter(
        ([lat, lng]) =>
          Number.isFinite(lat) &&
          Number.isFinite(lng),
      );

    const allCoordinates = [
      ...providerCoordinates,
      ...gapCoordinates,
    ];

    if (allCoordinates.length === 0) {
      return;
    }

    const bounds = L.latLngBounds(allCoordinates);

    mapRef.current.fitBounds(bounds, {
      padding: [40, 40],
      animate: true,
      duration: 0.45,
    });
  }, [resetSignal, mapData]);

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <div
        ref={containerRef}
        className={`${className} flex items-center justify-center bg-slate-100`}
      >
        <div className="bg-white rounded-xl shadow-md px-4 py-3 text-xs font-bold text-slate-600">
          Loading coverage map...
        </div>
      </div>
    );
  }

  // =========================================================
  // ERROR
  // =========================================================

  if (error) {
    return (
      <div
        ref={containerRef}
        className={`${className} flex items-center justify-center bg-slate-100`}
      >
        <div className="bg-white rounded-xl shadow-md border border-red-200 px-5 py-4 text-center">
          <div className="text-sm font-bold text-red-700">
            Coverage map unavailable
          </div>

          <div className="text-xs text-slate-500 mt-1">
            {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        ref={containerRef}
        className={className}
      />

      {/* Map Legend */}
      <div className="absolute left-1/2 -translate-x-1/2 top-4 z-[900] pointer-events-none">
        <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl shadow-sm px-4 py-2.5 flex items-center gap-5 text-xs font-semibold text-slate-700">

          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            ≤30 min
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500" />
            31–45 min
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500" />
            &gt;45 min
          </span>

        </div>
      </div>

      <style>{`
        .provider-cluster-wrapper,
        .provider-marker-wrapper,
        .gap-marker-wrapper {
          background: transparent !important;
          border: 0 !important;
        }

        .provider-cluster {
          width: 46px;
          height: 46px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #1e293b;
          font-weight: 800;
          font-size: 13px;
          border: 3px solid rgba(255,255,255,.95);
          box-shadow: 0 3px 12px rgba(15,23,42,.20);
        }

        .provider-cluster-small,
        .provider-cluster-medium,
        .provider-cluster-large {
          background: color-mix(
            in srgb,
            var(--cluster-color) 22%,
            white
          );
          border-color: var(--cluster-color);
          color: #0f172a;
        }

        .provider-marker {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          border: 2px solid var(--marker-ring);
          box-shadow: 0 2px 8px rgba(15,23,42,.20);
        }

        .provider-marker-dot {
          width: 11px;
          height: 11px;
          border-radius: 50%;
          background: var(--marker-ring);
        }

        .gap-marker {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--gap-color);
          color: white;
          font-size: 13px;
          font-weight: 800;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(15,23,42,.25);
        }

        .provider-popup {
          min-width: 190px;
          padding: 2px;
        }

        .provider-popup-title {
          font-size: 14px;
          font-weight: 800;
          color: #0f172a;
        }

        .provider-popup-specialty {
          margin-top: 4px;
          font-size: 12px;
          color: #64748b;
        }

        .provider-popup-access {
          margin-top: 5px;
          font-size: 12px;
          color: #2563eb;
          font-weight: 700;
        }

        .provider-popup-status {
          margin-top: 3px;
          font-size: 11px;
          color: #059669;
          font-weight: 700;
        }

        .leaflet-container {
          font-family: inherit;
        }

        .leaflet-control-zoom a {
          color: #334155 !important;
        }

        .leaflet-popup-content-wrapper {
          border-radius: 12px;
        }

        .leaflet-popup-content {
          margin: 12px 14px;
        }

        .gap-tooltip {
          border: 0;
          border-radius: 7px;
          font-weight: 700;
          box-shadow: 0 3px 10px rgba(15,23,42,.18);
        }
      `}</style>
    </>
  );
}