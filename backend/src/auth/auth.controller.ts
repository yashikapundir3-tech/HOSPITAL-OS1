import { Controller, Post, Body, Get, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Authentication')
@Controller('api/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiResponse({ status: 200, description: 'JWT authentication token and user profile' })
  async login(@Body() body: { email: string; pass?: string; password?: string }) {
    const user = await this.authService.validateUser(body.email, body.pass || body.password || '');
    return this.authService.login(user);
  }

  @Post('register')
  @ApiOperation({ summary: 'Register a new patient account' })
  async register(@Body() body: any) {
    return this.authService.register(body);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user profile' })
  getProfile(@Request() req: any) {
    return req.user;
  }

  @Get('demo-accounts')
  @ApiOperation({ summary: 'Get synthetic test login credentials for all roles' })
  getDemoAccounts() {
    return {
      defaultPassword: 'HospitalOS@2026',
      accounts: this.authService.getDemoAccounts(),
    };
  }
}
