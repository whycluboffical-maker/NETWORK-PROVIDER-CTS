import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: { employeeId: string; name: string; password: string }) {
    return this.authService.register(body.employeeId, body.name, body.password);
  }

  @Post('login')
  async login(@Body() body: { employeeId: string; password: string }) {
    return this.authService.login(body.employeeId, body.password);
  }

  @Get('me')
  async me(@Headers('authorization') authHeader?: string) {
    return this.authService.me(authHeader);
  }
}
