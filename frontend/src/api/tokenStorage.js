export const TOKEN_STORAGE_KEY = 'provider-network-auth-token';

export function getToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
