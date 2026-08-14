import { API_BASE_URL } from '../config';
import { authHeaders } from './tokenStorage';

export async function getCoverageMap() {
  const response = await fetch(
    `${API_BASE_URL}/network/coverage/map`,
    { headers: authHeaders() },
  );

  if (!response.ok) {
    throw new Error('Failed to fetch coverage map data');
  }

  const geojson = await response.json();

  // Transform GeoJSON FeatureCollection to frontend format
  const providers = geojson.features?.map((feature) => ({
    id: feature.properties?.name,
    name: feature.properties?.name || 'Unknown',
    latitude: feature.geometry?.coordinates?.[1] || 0,
    longitude: feature.geometry?.coordinates?.[0] || 0,
    accessMinutes: feature.properties?.coverage || 0,
    providers: feature.properties?.providers || 0,
    avgCost: feature.properties?.avgCost || 0,
    avgQuality: feature.properties?.avgQuality || 0,
    specialty: 'Healthcare',
    status: 'Active',
  })) || [];

  // No gaps in current implementation, but keep structure for compatibility
  const gaps = [];

  return { providers, gaps };
}