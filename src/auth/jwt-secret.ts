// Anyone who can read the source could forge tokens if the fallback secret
// were used in a deployed environment, so fail fast instead of starting up
// insecurely. Local development still works without any configuration.
function resolveJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured) return configured;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'JWT_SECRET must be set in production. Generate one with: openssl rand -base64 48',
    );
  }

  return 'dev-secret-change-in-production';
}

export const JWT_SECRET = resolveJwtSecret();
