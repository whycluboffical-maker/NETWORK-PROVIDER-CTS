import { API_BASE_URL } from '../config';
import { authHeaders } from './tokenStorage';

export async function getProviders({
  specialty,
  minQuality,
} = {}) {
  const params = new URLSearchParams();

  // Request all 210K providers (backend cap is 1000, but we request max)
  params.append('limit', '500000');
  params.append('offset', '0');

  if (specialty && specialty !== 'All') {
    params.append('specialty', specialty);
  }

  if (minQuality && minQuality !== 'All') {
    params.append('minQuality', minQuality);
  }

  const query = params.toString();

  const response = await fetch(
    `${API_BASE_URL}/providers${query ? `?${query}` : ''}`,
    { headers: authHeaders() },
  );

  if (!response.ok) {
    throw new Error(`Failed to load providers: ${response.status}`);
  }

  return response.json();
}

export async function getProvider(id) {
  const response = await fetch(
    `${API_BASE_URL}/providers/${id}`,
    { headers: authHeaders() },
  );

  if (!response.ok) {
    throw new Error(`Failed to load provider ${id}`);
  }

  return response.json();
}