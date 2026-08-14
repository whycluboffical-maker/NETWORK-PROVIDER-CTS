// Single source of truth for the backend API base URL.
//
// Set VITE_API_BASE_URL at build time to point the deployed frontend at the
// real backend (e.g. https://api.example.com). Vite inlines env vars at build
// time, so this must be set in the build environment, not at runtime.
//
// Falls back to localhost for local development.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
