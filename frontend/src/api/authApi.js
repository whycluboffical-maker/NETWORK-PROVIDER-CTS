const API_BASE_URL = 'http://localhost:3000';

async function authRequest(endpoint, body) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Authentication failed.');
  }
  return data;
}

export function register(employeeId, name, password) {
  return authRequest('/auth/register', { employeeId, name, password });
}

export function login(employeeId, password) {
  return authRequest('/auth/login', { employeeId, password });
}

export async function me(token) {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Session invalid.');
  }
  return data;
}
