import { Body, Controller, Get, HttpCode, HttpException, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { AuthService } from './auth.service';
import { LoginThrottleGuard } from './login-throttle.guard';

class LoginRequest { @IsString() @MinLength(1) @MaxLength(160) username!: string; @IsString() @MinLength(8) @MaxLength(1024) password!: string; }
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post('login') @UseGuards(LoginThrottleGuard) @HttpCode(200) login(@Body() body: LoginRequest) { return this.auth.login(body.username, body.password); }
  @Get('me') me(@Req() request: { headers: Record<string, string | undefined> }) {
    const token = request.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) throw new HttpException('Missing bearer token', HttpStatus.UNAUTHORIZED);
    return this.auth.me(token);
  }
}
