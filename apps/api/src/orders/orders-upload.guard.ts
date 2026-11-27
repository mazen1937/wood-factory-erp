import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';

/** Nest guards run before Multer interceptors allocate uploaded file buffers. */
@Injectable()
export class OrdersUploadGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const header=context.switchToHttp().getRequest().headers.authorization;
    if(typeof header!=='string' || !header.trim())throw new UnauthorizedException();
    const session=await this.auth.me(header.replace(/^Bearer\s+/i,''));
    if(!session.roles?.some((role:string)=>['system_admin','production_manager'].includes(role)))throw new ForbiddenException();
    return true;
  }
}
