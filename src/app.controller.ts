import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { pool } from './database/db';
import { Public } from './auth/public.decorator';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  /** Liveness probe — the process is up. Does not touch the database. */
  @Public()
  @Get('health')
  health() {
    return { status: 'ok', uptime: process.uptime() };
  }

  /** Readiness probe — the app can actually serve traffic (DB reachable). */
  @Public()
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
