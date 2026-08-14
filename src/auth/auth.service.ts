import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { query } from '../database/db';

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

const JWT_SECRET = resolveJwtSecret();
const JWT_EXPIRES_IN = '7d';

export interface AuthUser {
  id: number;
  employeeId: string;
  name: string;
}

@Injectable()
export class AuthService {
  private async runQuery(sql: string, params: any[] = []): Promise<any[]> {
    return query(sql, params);
  }

  private signToken(user: AuthUser): string {
    return jwt.sign({ sub: user.id, employeeId: user.employeeId, name: user.name }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });
  }

  async register(employeeId: string, name: string, password: string) {
    if (!employeeId?.trim() || !name?.trim() || !password) {
      throw new UnauthorizedException('Employee ID, name, and password are required.');
    }
    if (password.length < 6) {
      throw new UnauthorizedException('Password must be at least 6 characters.');
    }

    const existing = await this.runQuery(`SELECT id FROM "User" WHERE "employeeId" = $1`, [employeeId.trim()]);
    if (existing.length > 0) {
      throw new ConflictException('An account with this employee ID already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const rows = await this.runQuery(
      `INSERT INTO "User" ("employeeId", name, "passwordHash") VALUES ($1, $2, $3) RETURNING id, "employeeId", name`,
      [employeeId.trim(), name.trim(), passwordHash],
    );

    const user = rows[0] as AuthUser;
    return { user, token: this.signToken(user) };
  }

  async login(employeeId: string, password: string) {
    if (!employeeId?.trim() || !password) {
      throw new UnauthorizedException('Employee ID and password are required.');
    }

    const rows = await this.runQuery(
      `SELECT id, "employeeId", name, "passwordHash" FROM "User" WHERE "employeeId" = $1`,
      [employeeId.trim()],
    );

    if (rows.length === 0) {
      throw new UnauthorizedException('Invalid employee ID or password.');
    }

    const record = rows[0];
    const valid = await bcrypt.compare(password, record.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid employee ID or password.');
    }

    const user: AuthUser = { id: record.id, employeeId: record.employeeId, name: record.name };
    return { user, token: this.signToken(user) };
  }

  async me(authHeader: string | undefined) {
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      throw new UnauthorizedException('No token provided.');
    }

    try {
      const payload = jwt.verify(token, JWT_SECRET) as unknown as { sub: number; employeeId: string; name: string };
      return { user: { id: payload.sub, employeeId: payload.employeeId, name: payload.name } };
    } catch {
      throw new UnauthorizedException('Invalid or expired session.');
    }
  }
}
