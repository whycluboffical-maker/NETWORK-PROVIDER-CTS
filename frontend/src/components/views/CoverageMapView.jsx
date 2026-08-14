import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { API_BASE_URL } from '../../config';
import { authHeaders } from '../../api/tokenStorage';

export default function CoverageMapView() {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const providerMarkers = useRef([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mapData, setMapData] = useState([]);
  const [providers, setProviders] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [regionStats, setRegionStats] = useState(null);
  const [show30Min, setShow30Min] = useState(false);

  // Load data
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);

        console.log('📡 Fetching coverage map...');
        const coverageRes = await fetch(`${API_BASE_URL}/network/coverage/map`, { headers: authHeaders() });
        if (coverageRes.ok) {
          const data = await coverageRes.json();
          console.log('✓ Coverage loaded:', data.features?.length || 0);
          setMapData(data.features || []);
        } else {
          console.error('Coverage API error:', coverageRes.status);
        }

        console.log('📡 Fetching providers...');
        const providersRes = await fetch(`${API_BASE_URL}/providers?limit=1000`, { headers: authHeaders() });
        if (providersRes.ok) {
          const data = await providersRes.json();
          console.log('✓ Providers API response:', typeof data);
          console.log('✓ Providers count:', Array.isArray(data) ? data.length : 'Not an array');

          if (Array.isArray(data) && data.length > 0) {
            console.log('Sample provider data:', JSON.stringify(data[0], null, 2));
            console.log('Has latitude?', 'latitude' in data[0]);
            console.log('Has longitude?', 'longitude' in data[0]);
            console.log('Latitude value:', data[0].latitude);
            console.log('Longitude value:', data[0].longitude);
          }

          setProviders(Array.isArray(data) ? data : []);
        } else {
          console.error('Providers API error:', providersRes.status);
          setProviders([]);
        }
      } catch (err) {
        console.error('❌ Fetch error:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Calculate region stats
  useEffect(() => {
    if (selectedRegion === 'All' || !mapData.length) {
      setRegionStats(null);
      return;
    }

    const regionData = mapData.find(f => f.properties.name === selectedRegion);
    if (regionData) {
      setRegionStats({
        name: regionData.properties.name,
        coverage: regionData.properties.coverage,
        providers: regionData.properties.providers,
        avgQuality: regionData.properties.avgQuality,
        avgCost: regionData.properties.avgCost,
        accessGaps: Math.max(0, 100 - regionData.properties.coverage),
        affectedAreas: Math.round(regionData.properties.providers * (100 - regionData.properties.coverage) / 100)
      });
    }
  }, [selectedRegion, mapData]);

  // Analyze provider data distribution
  useEffect(() => {
    if (providers.length > 0) {
      const stateCount = {};
      providers.forEach(p => {
        const state = p.state || 'UNKNOWN';
        stateCount[state] = (stateCount[state] || 0) + 1;
      });

      console.log('\n🔍 PROVIDER STATE DISTRIBUTION:');
      Object.entries(stateCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .forEach(([state, count]) => {
          console.log(`   ${state}: ${count} providers`);
        });

      const total = Object.values(stateCount).reduce((a, b) => a + b, 0);
      const states = Object.keys(stateCount).length;
      console.log(`\n📊 SUMMARY: ${total} providers across ${states} states`);
    }
  }, [providers]);

  // Initialize Leaflet map when container is ready
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    console.log('🗺️ Creating Leaflet map...');
    try {
      map.current = L.map(mapContainer.current).setView([39.8283, -98.5795], 4);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '© OpenStreetMap',
      }).addTo(map.current);
      console.log('✅ Map initialized');
    } catch (err) {
      console.error('❌ Map error:', err);
      map.current = null;
    }
  }, [loading]);

  // Update state coverage markers
  useEffect(() => {
    if (!map.current || mapData.length === 0) return;

    // Clear existing state markers (not provider markers)
    map.current.eachLayer(layer => {
      if (layer instanceof L.CircleMarker && layer.options.fillColor !== '#3b82f6') {
        try {
          map.current.removeLayer(layer);
        } catch (e) {}
      }
    });

    // Add state markers
    let selectedCoords = null;
    mapData.forEach(feature => {
      const coords = feature.geometry.coordinates;
      if (!coords || coords.length < 2) return;

      const lat = coords[1];
      const lon = coords[0];
      const coverage = feature.properties.coverage;
      const name = feature.properties.name;
      const isSelected = selectedRegion !== 'All' && selectedRegion === name;

      if (isSelected) selectedCoords = [lat, lon];

      let color = '#dc2626';
      if (coverage >= 95) color = '#015f46';
      else if (coverage >= 90) color = '#ca8a04';
      else if (coverage >= 85) color = '#ea580c';

      const radius = isSelected ? 12 : 8;
      const opacity = isSelected ? 1 : 0.85;

      L.circleMarker([lat, lon], {
        radius: radius,
        fillColor: color,
        color: '#fff',
        weight: isSelected ? 3 : 1,
        opacity: opacity,
        fillOpacity: isSelected ? 0.9 : 0.5,
        zIndex: 1000,
      })
        .bindPopup(`${name}<br/>Coverage: ${coverage}%`)
        .addTo(map.current);
    });

    // Zoom to selected region
    if (selectedCoords && selectedRegion !== 'All') {
      map.current.setView(selectedCoords, 6);
    } else if (selectedRegion === 'All') {
      map.current.setView([39.8283, -98.5795], 4);
    }
  }, [mapData, selectedRegion]);

  // State coordinates for provider placement
  const stateCoords = {
    'AL': [32.8067, -86.7113], 'AK': [64.2008, -152.2782], 'AZ': [33.7298, -111.4312],
    'AR': [34.9697, -92.3731], 'CA': [36.1162, -119.6816], 'CO': [39.0598, -105.3111],
    'CT': [41.5978, -72.7554], 'DE': [39.3185, -75.5244], 'FL': [27.9947, -81.7603],
    'GA': [33.0406, -83.6431], 'HI': [21.0943, -157.4983], 'ID': [44.2405, -114.2430],
    'IL': [40.3495, -88.9861], 'IN': [39.8494, -86.2604], 'IA': [42.0115, -93.2105],
    'KS': [38.5266, -96.7265], 'KY': [38.1975, -84.8760], 'LA': [31.1695, -91.8749],
    'ME': [44.6939, -69.3819], 'MD': [39.0458, -76.6413], 'MA': [42.2352, -71.0275],
    'MI': [43.3266, -84.5361], 'MN': [45.6945, -93.9196], 'MS': [32.7416, -89.6787],
    'MO': [38.4561, -92.2884], 'MT': [46.9219, -103.6006], 'NE': [41.4925, -99.9018],
    'NV': [38.8026, -117.0554], 'NH': [43.1939, -71.5724], 'NJ': [40.0583, -74.4057],
    'NM': [34.5199, -105.8701], 'NY': [42.7657, -75.6751], 'NC': [35.6301, -79.8064],
    'ND': [47.5289, -101.0202], 'OH': [40.3888, -82.7649], 'OK': [35.5653, -97.5289],
    'OR': [43.8041, -120.5542], 'PA': [40.8258, -76.8860], 'RI': [41.5801, -71.4774],
    'SC': [34.0007, -81.1637], 'SD': [44.8985, -99.9018], 'TN': [35.5175, -86.5804],
    'TX': [31.9686, -99.9018], 'UT': [39.3210, -111.0937], 'VT': [43.9695, -72.7107],
    'VA': [37.7693, -78.1694], 'WA': [47.7511, -120.7401], 'WV': [38.4912, -82.9006],
    'WI': [44.2685, -89.6165], 'WY': [42.7559, -107.3025], 'AA': [28.2949, -81.3094]
  };

  // Toggle provider markers
  useEffect(() => {
    console.log('🔄 30-Min Access Toggle - show30Min:', show30Min, 'providers:', providers.length);

    if (!map.current) {
      console.log('❌ Map not ready');
      return;
    }

    // Remove all existing provider markers
    providerMarkers.current.forEach(marker => {
      try {
        map.current.removeLayer(marker);
      } catch (e) {}
    });
    providerMarkers.current = [];
    console.log('🗑️ Removed old provider markers');

    // Add new markers if filter is ON
    if (show30Min && providers.length > 0) {
      // Filter providers by selected region
      let providersToShow = providers;

      if (selectedRegion !== 'All') {
        providersToShow = providers.filter(p => p.state === selectedRegion);
        console.log(`📍 Filtering providers for region: ${selectedRegion}`);
      } else {
        console.log('📍 Showing ALL provider dots...');
      }

      console.log(`Adding ${providersToShow.length} provider dots`);
      let count = 0;
      let skipped = 0;

      providersToShow.forEach((provider, idx) => {
        try {
          const state = provider.state;
          if (!state || !stateCoords[state]) {
            skipped++;
            return;
          }

          const coords = stateCoords[state];

          // Spread providers across their state with larger random offset
          const lat = coords[0] + (Math.random() - 0.5) * 5;
          const lon = coords[1] + (Math.random() - 0.5) * 5;

          const marker = L.circleMarker([lat, lon], {
            radius: 3,
            fillColor: '#3b82f6',
            color: '#1e40af',
            weight: 0.5,
            opacity: 0.7,
            fillOpacity: 0.6,
            zIndex: 100,
          });

          const quality = provider.qualityscore || 'N/A';
          marker.bindPopup(
            `<strong>${provider.name}</strong><br/>State: ${provider.state}<br/>Specialty: ${provider.specialty}<br/>Quality: ${quality}/5<br/>30-Min Access: ✓ Yes`
          );
          marker.addTo(map.current);

          providerMarkers.current.push(marker);
          count++;
        } catch (err) {
          console.error('Error adding marker at index', idx, ':', err);
        }
      });

      console.log(`✅ ADDED ${count} provider dots (skipped ${skipped} with no state)`);
    } else {
      console.log('❌ Filter OFF or no providers');
    }
  }, [show30Min, providers]);

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-600">Error: {error}</div>;
  }

  // Calculate overall stats
  const totalProviders = mapData.reduce((sum, f) => sum + f.properties.providers, 0);
  const avgCoverage = mapData.length > 0 ? Math.round(mapData.reduce((sum, f) => sum + f.properties.coverage, 0) / mapData.length) : 0;
  const criticalGaps = mapData.filter(f => f.properties.coverage < 85).length;
  const adequateRegions = mapData.filter(f => f.properties.coverage >= 95).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Coverage Analysis</h1>
        <p className="text-slate-600 mt-1">30-minute drive-time access by region</p>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Providers</div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">{(totalProviders / 1000).toFixed(1)}K</div>
          <div className="text-[11px] text-slate-400 mt-1">Network size</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Avg Coverage</div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">{avgCoverage}%</div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-1">30-min access</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Adequate Regions</div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">{adequateRegions}/60</div>
          <div className="text-[11px] text-slate-400 mt-1">≥95% access</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Critical Gaps</div>
          <div className="text-3xl font-extrabold text-red-600 mt-2">{criticalGaps}</div>
          <div className="text-[11px] text-red-500 mt-1">&lt;85% access</div>
        </div>
      </div>

      {/* Map Section */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900">Geographic Coverage</h2>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  console.log('Button clicked! Current:', show30Min, 'New:', !show30Min);
                  setShow30Min(!show30Min);
                }}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
                  show30Min
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-900'
                }`}
              >
                30-Min Access
              </button>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="px-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-slate-900"
              >
                <option value="All">All Regions</option>
                {mapData.map((feature) => (
                  <option key={feature.properties.name} value={feature.properties.name}>
                    {feature.properties.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div
          ref={mapContainer}
          className="w-full bg-slate-100"
          style={{ height: '600px' }}
        />

        {/* Legend */}
        <div className="p-6 border-t border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Legend</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-green-600 mt-1"></div>
              <div className="text-xs">
                <div className="font-semibold text-slate-900">Adequate</div>
                <div className="text-slate-600">≥95%</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-yellow-600 mt-1"></div>
              <div className="text-xs">
                <div className="font-semibold text-slate-900">At Risk</div>
                <div className="text-slate-600">90-95%</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-orange-600 mt-1"></div>
              <div className="text-xs">
                <div className="font-semibold text-slate-900">High Risk</div>
                <div className="text-slate-600">85-90%</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-red-600 mt-1"></div>
              <div className="text-xs">
                <div className="font-semibold text-slate-900">Critical</div>
                <div className="text-slate-600">&lt;85%</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Region Stats */}
      {regionStats && selectedRegion !== 'All' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-xl font-bold text-slate-900 mb-4">{regionStats.name} - Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-4 border border-slate-200">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">30-Min Access</div>
              <div className="text-3xl font-extrabold text-slate-900">{regionStats.coverage}%</div>
              <div className={`text-xs font-semibold mt-2 ${regionStats.coverage >= 95 ? 'text-green-600' : 'text-amber-600'}`}>
                {regionStats.coverage >= 95 ? '✓ Adequate' : '⚠ Needs Review'}
              </div>
            </div>

            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-4 border border-slate-200">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">Access Gaps</div>
              <div className="text-3xl font-extrabold text-red-600">{regionStats.accessGaps}%</div>
              <div className="text-xs text-red-600 font-semibold mt-2">Unserved area</div>
            </div>

            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-4 border border-slate-200">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">Providers</div>
              <div className="text-3xl font-extrabold text-blue-600">{regionStats.providers.toLocaleString()}</div>
              <div className="text-xs text-slate-600 font-semibold mt-2">In region</div>
            </div>

            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-4 border border-slate-200">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">Members at Risk</div>
              <div className="text-3xl font-extrabold text-orange-600">{regionStats.affectedAreas.toLocaleString()}</div>
              <div className="text-xs text-orange-600 font-semibold mt-2">In gap areas</div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
