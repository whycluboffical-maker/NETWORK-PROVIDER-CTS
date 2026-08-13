import { api } from './apiClient';

export async function getDashboard() {
  return api.get('/dashboard');
}