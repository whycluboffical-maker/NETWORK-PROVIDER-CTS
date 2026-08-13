import { api } from './apiClient';

export async function getNetworkSummaryReport() {
  return api.get('/reports/network-summary');
}
