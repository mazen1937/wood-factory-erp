import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';

/** Bounded single-process protection. Multi-instance deployments need a shared edge limiter. */
@Injectable()
export class LoginThrottleGuard implements CanActivate {
  private readonly attempts=new Map<string,number>();
  private windowStarted=Date.now();
  canActivate(context:ExecutionContext):boolean {
    const now=Date.now();
    if(now-this.windowStarted>=60_000){this.attempts.clear();this.windowStarted=now;}
    const req=context.switchToHttp().getRequest();
    // Express trust proxy remains off: callers cannot bypass this using X-Forwarded-For.
    const address=req.ip??req.socket?.remoteAddress??'unknown';
    const count=this.attempts.get(address)??0;
    if(count>=10 || (count===0 && this.attempts.size>=10_000))
      throw new HttpException('Too many sign-in attempts. Try again in one minute.',HttpStatus.TOO_MANY_REQUESTS);
    this.attempts.set(address,count+1);
    return true;
  }
}
