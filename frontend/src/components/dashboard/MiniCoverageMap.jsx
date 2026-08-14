import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { API_BASE_URL } from '../../config';
import { authHeaders } from '../../api/tokenStorage';

export default function MiniCoverageMap() {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadAndRender() {
      try {
        const res = await fetch(`${API_BASE_URL}/network/coverage/map`, { headers: authHeaders() });
        if (!res.ok) throw new Error(`Coverage API error: ${res.status}`);
        const data = await res.json();
        const features = data.features || [];

        if (cancelled || !mapContainer.current) return;

        if (!map.current) {
          map.current = L.map(mapContainer.current, {
            zoomControl: false,
            attributionControl: false,
            dragging: true,
            scrollWheelZoom: false,
          }).setView([39.8283, -98.5795], 3.4);

          L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 18,
          }).addTo(map.current);
        }

        const points = [];

        features.forEach((feature) => {
          const coords = feature.geometry?.coordinates;
          if (!coords || coords.length < 2) return;

          const [lon, lat] = coords;
          const coverage = feature.properties.coverage;
          const name = feature.properties.name;
          points.push([lat, lon]);

          let color = '#dc2626';
          if (coverage >= 95) color = '#015f46';
          else if (coverage >= 90) color = '#ca8a04';
          else if (coverage >= 85) color = '#ea580c';

          L.circleMarker([lat, lon], {
            radius: 7,
            fillColor: color,
            color: '#fff',
            weight: 1.5,
            opacity: 1,
            fillOpacity: 0.9,
          })
            .bindPopup(`${name}<br/>Coverage: ${coverage}%`)
            .addTo(map.current);
        });

        if (points.length > 0) {
          map.current.fitBounds(points, { padding: [4, 4], maxZoom: 6 });
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAndRender();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative rounded-lg overflow-hidden border border-slate-200" style={{ height: '420px' }}>
      <div ref={mapContainer} className="w-full h-full bg-slate-100" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50 text-xs text-slate-400 font-medium">
          Loading coverage map...
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50 text-xs text-red-500 font-medium">
          Could not load map: {error}
        </div>
      )}
    </div>
  );
}
