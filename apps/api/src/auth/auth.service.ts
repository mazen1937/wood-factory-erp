import { HttpException, HttpStatus, Injectable, OnModuleInit } from '@nestjs/common';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { Pool } from 'pg';
import { authTokenSecret } from './runtime-security';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly pool = new Pool({ connectionString: process.env.DATABASE_URL ?? 'postgresql://erp_app:change-me-for-local-development@localhost:5432/wood_factory_erp' });
  private readonly secret = authTokenSecret();
  async onModuleInit(): Promise<void> { await this.bootstrapAdmin(); }
  private async bootstrapAdmin(): Promise<void> {
    const username=process.env.BOOTSTRAP_ADMIN_USERNAME; const password=process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!username || !password) return;
    const existing=await this.pool.query('select id from users where username=$1',[username]); if (existing.rowCount) return;
    const salt=randomBytes(16).toString('hex'); const hash=scryptSync(password,salt,64).toString('hex');
    const client=await this.pool.connect(); try { await client.query('begin'); const role=await client.query("insert into roles (code, name) values ('system_admin','System Administrator') on conflict (code) do update set code=excluded.code returning id"); const user=await client.query('insert into users (username,password_hash,display_name,active) values ($1,$2,$3,true) returning id',[username,`${salt}:${hash}`,username]); await client.query('insert into user_roles (user_id,role_id) values ($1,$2)',[user.rows[0].id,role.rows[0].id]); await client.query('commit'); } catch(e) { await client.query('rollback'); throw e; } finally { client.release(); }
  }
  async login(username:string,password:string) { const result=await this.pool.query('select u.id,u.username,u.display_name,u.password_hash,u.session_version,array_remove(array_agg(r.code),null) roles from users u left join user_roles ur on ur.user_id=u.id left join roles r on r.id=ur.role_id where u.username=$1 and u.active=true group by u.id',[username]); const user=result.rows[0]; if (!user || !this.matches(password,user.password_hash)) throw new HttpException('Invalid username or password',HttpStatus.UNAUTHORIZED); const payload=Buffer.from(JSON.stringify({sub:user.id,sv:user.session_version??0,username:user.username,roles:user.roles ?? [],exp:Math.floor(Date.now()/1000)+28800})).toString('base64url'); const signature=createHmac('sha256',this.secret).update(payload).digest('base64url'); return {accessToken:`${payload}.${signature}`,user:{id:user.id,username:user.username,displayName:user.display_name,roles:user.roles ?? []}}; }
  async me(token:string) {
    const parts=token.split('.');const [payload,signature]=parts;
    const expected=createHmac('sha256',this.secret).update(payload??'').digest('base64url');
    if(parts.length!==2||!payload||!signature||Buffer.byteLength(signature)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))
      throw new HttpException('Invalid token',HttpStatus.UNAUTHORIZED);
    let value:any;try{value=JSON.parse(Buffer.from(payload,'base64url').toString());}catch{throw new HttpException('Invalid token',HttpStatus.UNAUTHORIZED);}
    if(!value||typeof value.sub!=='string'||!/^[a-f0-9-]{36}$/i.test(value.sub)||!Number.isFinite(value.exp)||value.exp<=Math.floor(Date.now()/1000))
      throw new HttpException('Session expired or invalid',HttpStatus.UNAUTHORIZED);
    // Permissions are current database state, not the roles signed hours ago.
    const current=await this.pool.query(`SELECT u.id,u.username,u.session_version,array_remove(array_agg(r.code),null) AS roles FROM users u
      LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id WHERE u.id=$1 AND u.active GROUP BY u.id`,[value.sub]);
    if(!current.rowCount)throw new HttpException('User is inactive',HttpStatus.UNAUTHORIZED);
    if(!Number.isInteger(value.sv??0)||(value.sv??0)!==(current.rows[0].session_version??0))throw new HttpException('Session revoked; sign in again',HttpStatus.UNAUTHORIZED);
    return {...value,username:current.rows[0].username,roles:current.rows[0].roles};
  }
  private matches(password:string,stored:string) { const [salt,hash]=stored.split(':');if(!salt||!hash)return false;const actual=scryptSync(password,salt,64),saved=Buffer.from(hash,'hex');return saved.length===actual.length&&timingSafeEqual(actual,saved); }
}
