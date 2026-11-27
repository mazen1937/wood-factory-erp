import {BadRequestException,ConflictException,ForbiddenException,Injectable,NotFoundException,ServiceUnavailableException,UnauthorizedException} from '@nestjs/common';
import {createHmac,randomUUID} from 'node:crypto';
import {Pool,PoolClient} from 'pg';
import {AdministrationCommandDto} from './administration.dto';
import {ADMINISTRATION_ROLES} from './roles';
import {hashPassword,verifyPassword} from '../auth/passwords';
import {authTokenSecret} from '../auth/runtime-security';
import {canonical} from '../finance/decimal';
import {plainToInstance} from 'class-transformer';
import {validate} from 'class-validator';

@Injectable()
export class AdministrationService {
 private readonly pool=new Pool({connectionString:process.env.DATABASE_URL});
 private async actor(c:PoolClient,id:string,admin=true,lock=false){
  const row=(await c.query(`SELECT u.id,u.username,u.display_name,u.active,u.session_version,u.admin_version,
   ARRAY(SELECT r.code FROM roles r JOIN user_roles ur ON ur.role_id=r.id WHERE ur.user_id=u.id ORDER BY r.code) AS roles
   FROM users u WHERE u.id=$1 AND u.active ${lock?'FOR SHARE OF u':''}`,[id])).rows[0];
  if(!row)throw new UnauthorizedException('الحساب غير نشط. سجل الدخول مرة أخرى.');
  if(admin&&!row.roles.includes('system_admin'))throw new ForbiddenException('هذه العملية لمدير النظام فقط.');
  return row;
 }
 private async read<T>(id:string,fn:(c:PoolClient)=>Promise<T>,admin=true):Promise<T>{
  const c=await this.pool.connect();try{await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');await this.actor(c,id,admin);const result=await fn(c);await c.query('COMMIT');return result;}
  catch(e){await c.query('ROLLBACK').catch(()=>undefined);this.fail(e);}finally{c.release();}
 }
 async settings(id:string){return this.read(id,async c=>(await c.query(`SELECT factory_name AS "factoryName",phone,address,version,updated_at AS "updatedAt" FROM program_settings WHERE singleton`)).rows[0],false);}
 async overview(id:string){return this.read(id,async c=>{
  const settings=(await c.query(`SELECT factory_name AS "factoryName",phone,address,version,updated_at AS "updatedAt" FROM program_settings WHERE singleton`)).rows[0];
  const summary=(await c.query(`SELECT current_database() AS database,transaction_timestamp() AS "serverTime",
   (SELECT COUNT(*)::int FROM users) AS "userCount",(SELECT COUNT(*)::int FROM users WHERE active) AS "activeUsers",
   (SELECT COUNT(*)::int FROM administration_audit) AS "auditCount",
   (SELECT COUNT(*)::int FROM accounting_periods WHERE status='closed') AS "closedPeriods"`)).rows[0];
  return {settings,summary,roles:ADMINISTRATION_ROLES,currency:'EGP',decimalPlaces:4,
   capabilities:['program_administration_v1','current_roles','versioned_sessions','administration_audit'],
   limits:{deviceBoundSessions:false,automatedBackup:false,periodCloseWorkflow:false}};
 });}
 private page(page:number,search:string){
  if(!Number.isInteger(page)||page<0||page>100000||typeof search!=='string'||search.length>160)throw new BadRequestException('صفحة أو نص بحث غير صالح.');
  return ['%'+search.trim().replace(/[\\%_]/g,'\\$&')+'%',page*25];
 }
 async users(id:string,search='',page=0){const [term,offset]=this.page(page,search);return this.read(id,async c=>{
  const where=`WHERE concat_ws(' ',u.username,u.display_name) ILIKE $1 ESCAPE '\\'`;
  const total=(await c.query(`SELECT COUNT(*)::int AS total FROM users u ${where}`,[term])).rows[0].total;
  const items=(await c.query(`SELECT u.id,u.username,u.display_name AS "displayName",u.active,u.admin_version AS version,u.created_at AS "createdAt",
   ARRAY(SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id ORDER BY r.code) AS roles
   FROM users u ${where} ORDER BY lower(u.username),u.id LIMIT 25 OFFSET $2`,[term,offset])).rows;
  return {items,total,page,pageSize:25};
 });}
 async audit(id:string,search='',page=0){const [term,offset]=this.page(page,search);return this.read(id,async c=>{
  const where=`WHERE concat_ws(' ',action,actor_name,target_name,reason) ILIKE $1 ESCAPE '\\'`;
  const total=(await c.query(`SELECT COUNT(*)::int AS total FROM administration_audit ${where}`,[term])).rows[0].total;
  const items=(await c.query(`SELECT id,operation_id AS "operationId",actor_name AS actor,action,target_name AS target,reason,before_state AS before,after_state AS after,created_at AS "createdAt"
   FROM administration_audit ${where} ORDER BY created_at DESC,id DESC LIMIT 25 OFFSET $2`,[term,offset])).rows;
  return {items,total,page,pageSize:25};
 });}
 async execute(b:AdministrationCommandDto,user:string){
  if((await validate(plainToInstance(AdministrationCommandDto,b),{whitelist:true,forbidNonWhitelisted:true})).length)
   throw new BadRequestException('بيانات عملية الإدارة غير صالحة. راجع الحقول المطلوبة.');
  const c=await this.pool.connect();try{
   await c.query('BEGIN');
   // Serialize administration changes, including last-admin checks and replay.
   await c.query("SELECT pg_advisory_xact_lock(hashtext('program-administration-v1'))");
   const actor=await this.actor(c,user,b.action!=='change_password',true);
   const hash=createHmac('sha256',authTokenSecret()).update(canonical({user,b})).digest('hex');
   const prior=(await c.query('SELECT actor_id,payload_hash,result FROM administration_operations WHERE operation_id=$1',[b.operationId])).rows[0];
   if(prior){if(prior.actor_id!==user||prior.payload_hash!==hash)throw new ConflictException('معرّف العملية مستخدم لبيانات أخرى.');await c.query('COMMIT');return {...prior.result,alreadyPosted:true};}
   if(!b.reason?.trim())throw new BadRequestException('اكتب سبب التغيير.');
   let targetId:string|null=b.userId??null,targetName='',before:any={},after:any={},version=0,revoke=false;
   if(b.action==='save_settings'){
    if(!b.factoryName?.trim()||b.expectedVersion===undefined)throw new BadRequestException('اسم المصنع ونسخة الإعدادات مطلوبان.');
    before=(await c.query('SELECT factory_name,phone,address,version FROM program_settings WHERE singleton FOR UPDATE')).rows[0];
    if(!before||before.version!==b.expectedVersion)throw new ConflictException('الإعدادات تغيرت؛ حدّث الصفحة أولاً.');
    after={factory_name:b.factoryName.trim(),phone:b.phone?.trim()??'',address:b.address?.trim()??''};
    version=(await c.query(`UPDATE program_settings SET factory_name=$1,phone=$2,address=$3,version=version+1,updated_at=now(),updated_by=$4 WHERE singleton RETURNING version`,[after.factory_name,after.phone,after.address,user])).rows[0].version;
    targetId=null;targetName=after.factory_name;
   }else if(b.action==='create_user'){
    if(!b.username?.trim()||!b.displayName?.trim()||!b.password||!Array.isArray(b.roles))throw new BadRequestException('أدخل اسم الدخول والاسم وكلمة المرور والأدوار.');
    await this.validateRoles(c,b.roles);
    targetId=randomUUID();targetName=b.username.trim();
    await c.query(`INSERT INTO users(id,username,password_hash,display_name,active) VALUES($1,$2,$3,$4,true)`,[targetId,targetName,await hashPassword(b.password),b.displayName.trim()]);
    await this.setRoles(c,targetId,b.roles);
    after={username:targetName,displayName:b.displayName.trim(),active:true,roles:b.roles};
   }else if(['update_user','reset_password','change_password'].includes(b.action)){
    if(b.action==='change_password')targetId=user;
    if(!targetId)throw new BadRequestException('اختر المستخدم.');
    const target=(await c.query(`SELECT id,username,display_name,active,password_hash,admin_version,
     ARRAY(SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=users.id ORDER BY r.code) AS roles FROM users WHERE id=$1 FOR UPDATE`,[targetId])).rows[0];
    if(!target)throw new NotFoundException('المستخدم غير موجود.');
    if(b.action!=='change_password'&&(b.expectedVersion===undefined||target.admin_version!==b.expectedVersion))throw new ConflictException('الحساب تغير؛ حدّث القائمة قبل الحفظ.');
    targetName=target.username;
    before={displayName:target.display_name,active:target.active,roles:target.roles};
    if(b.action==='update_user'){
     if(!b.displayName?.trim()||typeof b.active!=='boolean'||!Array.isArray(b.roles))throw new BadRequestException('أدخل الاسم وحالة الحساب والأدوار.');
     await this.validateRoles(c,b.roles);
     if(targetId===user&&(!b.active||!b.roles.includes('system_admin')))throw new ConflictException('لا يمكنك تعطيل حسابك أو إزالة دور مدير النظام من حسابك.');
     if(target.active&&target.roles.includes('system_admin')&&(!b.active||!b.roles.includes('system_admin'))){
      const count=(await c.query(`SELECT COUNT(*)::int AS count FROM users u WHERE u.active AND EXISTS(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id AND r.code='system_admin')`)).rows[0].count;
      if(count<=1)throw new ConflictException('يجب الاحتفاظ بمدير نظام نشط واحد على الأقل.');
     }
     await c.query(`UPDATE users SET display_name=$2,active=$3,session_version=session_version+1,admin_version=admin_version+1 WHERE id=$1`,[targetId,b.displayName.trim(),b.active]);
     await this.setRoles(c,targetId,b.roles);
     after={displayName:b.displayName.trim(),active:b.active,roles:b.roles};
    }else{
     if(!b.password||b.password.length<12||b.password.length>128)throw new BadRequestException('كلمة المرور الجديدة من 12 إلى 128 حرفاً.');
     if(b.action==='reset_password'&&targetId===user)throw new BadRequestException('استخدم تغيير كلمة مروري مع كلمة المرور الحالية لحسابك.');
     if(b.action==='change_password'&&(!b.currentPassword||!await verifyPassword(b.currentPassword,target.password_hash)))throw new BadRequestException('كلمة المرور الحالية غير صحيحة.');
     if(await verifyPassword(b.password,target.password_hash))throw new BadRequestException('اختر كلمة مرور مختلفة.');
     await c.query(`UPDATE users SET password_hash=$2,session_version=session_version+1,admin_version=admin_version+1 WHERE id=$1`,[targetId,await hashPassword(b.password)]);
     before={};after={passwordChanged:true};
    }
    version=target.admin_version+1;revoke=targetId===user;
   }else throw new BadRequestException('عملية إدارة غير مدعومة.');
   const result={operationId:b.operationId,id:targetId,version,sessionRevoked:revoke};
   await c.query(`INSERT INTO official_operation_namespaces(operation_id,namespace) VALUES($1,'administration')`,[b.operationId]);
   await c.query(`INSERT INTO administration_operations(operation_id,actor_id,payload_hash,result) VALUES($1,$2,$3,$4::jsonb)`,[b.operationId,user,hash,JSON.stringify(result)]);
   await c.query(`INSERT INTO administration_audit(operation_id,actor_id,actor_name,action,target_id,target_name,reason,before_state,after_state) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb)`,[b.operationId,user,actor.username,b.action,targetId,targetName,b.reason.trim(),JSON.stringify(before),JSON.stringify(after)]);
   await c.query('COMMIT');return {...result,alreadyPosted:false};
  }catch(e){await c.query('ROLLBACK').catch(()=>undefined);this.fail(e);}finally{c.release();}
 }
 private async validateRoles(c:PoolClient,roles:string[]){
  if(new Set(roles).size!==roles.length||roles.some(code=>!ADMINISTRATION_ROLES.some(r=>r.code===code)))throw new BadRequestException('اختر أدواراً معروفة دون تكرار.');
  const result=await c.query('SELECT code FROM roles WHERE code=ANY($1::text[])',[roles]);
  if(result.rowCount!==roles.length)throw new ConflictException('كتالوج الأدوار غير مكتمل؛ راجع ترحيلات قاعدة البيانات.');
 }
 private async setRoles(c:PoolClient,id:string,roles:string[]){
  await c.query('DELETE FROM user_roles WHERE user_id=$1',[id]);
  await c.query('INSERT INTO user_roles(user_id,role_id) SELECT $1,id FROM roles WHERE code=ANY($2::text[])',[id,roles]);
 }
 private fail(e:unknown):never{
  const error=e as any;if(error.getStatus)throw error;
  if(['42P01','42703'].includes(error.code))throw new ServiceUnavailableException('إدارة البرنامج تحتاج ترحيل قاعدة البيانات 018. طبّقه ثم أعد المحاولة.');
  if(error.code==='23505')throw new ConflictException('اسم الدخول أو معرّف العملية مستخدم بالفعل.');
  if(['23503','23514','22001'].includes(error.code))throw new BadRequestException('تعذر الحفظ بسبب بيانات غير صالحة أو مرجع غير موجود.');
  throw e;
 }
}
