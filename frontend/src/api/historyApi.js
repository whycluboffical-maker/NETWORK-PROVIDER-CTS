import { api } from './apiClient';

export async function saveOptimizationRun(settings, label) {
  return api.post('/optimization/runs', { ...settings, label });
}

export async function getOptimizationRuns() {
  return api.get('/optimization/runs');
}

export async function getOptimizationRun(id) {
  return api.get(`/optimization/runs/${id}`);
}
