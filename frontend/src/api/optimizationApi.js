import { API_BASE_URL } from '../config';
import { authHeaders } from './tokenStorage';

export async function getOptimization(settings = {}) {
  const params = new URLSearchParams();

  if (settings.accessTarget !== undefined) {
    params.append('accessTarget', settings.accessTarget);
  }

  if (settings.maxTravelMinutes !== undefined) {
    params.append(
      'maxTravelMinutes',
      settings.maxTravelMinutes,
    );
  }

  if (settings.qualityThreshold !== undefined) {
    params.append(
      'qualityThreshold',
      settings.qualityThreshold,
    );
  }

  if (settings.lowUtilization !== undefined) {
    params.append(
      'lowUtilization',
      settings.lowUtilization,
    );
  }

  const queryString = params.toString();

  const url = queryString
    ? `${API_BASE_URL}/optimization?${queryString}`
    : `${API_BASE_URL}/optimization`;

  const response = await fetch(url, { headers: authHeaders() });

  if (!response.ok) {
    throw new Error(
      'Failed to fetch optimization data',
    );
  }

  return response.json();
}