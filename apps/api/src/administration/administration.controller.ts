import {Body,Controller,Get,Headers,Post,Query,UnauthorizedException} from '@nestjs/common';
import {AuthService} from '../auth/auth.service';
import {AdministrationService} from './administration.service';
import {AdministrationCommandDto} from './administration.dto';

@Controller('administration')
export class AdministrationController {
 constructor(private readonly auth:AuthService,private readonly service:AdministrationService){}
 private async actor(header:string){if(typeof header!=='string'||!header.trim())throw new UnauthorizedException();return (await this.auth.me(header.replace(/^Bearer\s+/i,''))).sub as string;}
 @Get() overview(@Headers('authorization') header:string){return this.actor(header).then(id=>this.service.overview(id));}
 @Get('settings') settings(@Headers('authorization') header:string){return this.actor(header).then(id=>this.service.settings(id));}
 @Get('users') users(@Headers('authorization') header:string,@Query('search') search='',@Query('page') page='0'){return this.actor(header).then(id=>this.service.users(id,search,Number(page)));}
 @Get('audit') audit(@Headers('authorization') header:string,@Query('search') search='',@Query('page') page='0'){return this.actor(header).then(id=>this.service.audit(id,search,Number(page)));}
 @Post('commands') post(@Headers('authorization') header:string,@Body() body:AdministrationCommandDto){return this.actor(header).then(id=>this.service.execute(body,id));}
}
