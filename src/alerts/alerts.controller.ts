import { Controller, Get, Patch, Param } from '@nestjs/common';
import { AlertsService } from './alerts.service';

@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  async getAlerts() {
    return this.alertsService.getAlerts();
  }

  @Patch(':id/resolve')
  async resolveAlert(@Param('id') id: string) {
    return this.alertsService.resolveAlert(id);
  }
}
