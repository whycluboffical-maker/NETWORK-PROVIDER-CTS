import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { pool } from './database/db';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  /** Liveness probe — the process is up. Does not touch the database. */
  @Get('health')
  health() {
    return { status: 'ok', uptime: process.uptime() };
  }

  /** Readiness probe — the app can actually serve traffic (DB reachable). */
  @Get('ready')
  async ready() {
    try {
      await pool.query('SELECT 1');
      return { status: 'ready', database: 'connected' };
    } catch (error: any) {
      return { status: 'not_ready', database: 'unreachable', error: error.message };
    }
  }
}
