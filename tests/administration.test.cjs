const {test}=require('node:test'),assert=require('node:assert/strict'),{randomUUID,createHmac}=require('node:crypto');
require('../apps/api/node_modules/reflect-metadata');
const {AdministrationService}=require('../apps/api/dist/administration/administration.service');
const {AdministrationController}=require('../apps/api/dist/administration/administration.controller');
const {AuthService}=require('../apps/api/dist/auth/auth.service');
const {canonical}=require('../apps/api/dist/finance/decimal');
const {authTokenSecret}=require('../apps/api/dist/auth/runtime-security');
const {hashPassword,verifyPassword}=require('../apps/api/dist/auth/passwords');
const {ADMINISTRATION_ROLES}=require('../apps/api/dist/administration/roles');
const actor=randomUUID(),target=randomUUID();const rows=(...items)=>({rows:items,rowCount:items.length});
const command=(action='update_user',extra={})=>({operationId:randomUUID(),action,userId:target,expectedVersion:0,displayName:'Factory user',active:true,roles:['production_operator'],reason:'Approved factory access',...extra});
function harness(o={}){
 const service=new AdministrationService(),calls=[];let released=false;
 const client={async query(sql,values=[]){calls.push({sql,values});
  if(o.missingSchema&&sql.includes('FROM users u'))throw Object.assign(new Error('column absent'),{code:'42703'});
  if(sql.includes('FROM users u WHERE u.id='))return o.inactive?rows():rows({id:actor,username:'admin',active:true,roles:o.actorRoles??['system_admin']});
  if(sql.includes('SELECT actor_id,payload_hash,result'))return o.prior?rows(o.prior):rows();
  if(sql.includes('SELECT code FROM roles'))return {rows:values[0].map(code=>({code})),rowCount:values[0].length};
  if(sql.includes('password_hash,admin_version'))return o.noTarget?rows():rows({id:target,username:'operator',display_name:'Old name',active:true,admin_version:o.version??0,roles:o.targetRoles??['production_operator'],password_hash:o.passwordHash??'not-a-real-hash'});
  if(sql.includes('COUNT(*)::int AS count'))return rows({count:o.adminCount??2});
  if(sql.includes('SELECT factory_name,phone,address,version'))return rows({factory_name:'Old factory',phone:'',address:'',version:o.settingsVersion??0});
  if(sql.includes('UPDATE program_settings'))return rows({version:1});
  if(sql.includes('INSERT INTO administration_audit')&&o.failAudit)throw new Error('Audit disk failure');
  if(sql.includes('SELECT COUNT(*)::int AS total'))return rows({total:0});
  if(sql.includes('FROM program_settings WHERE singleton'))return rows({factoryName:'Factory',phone:'',address:'',version:0});
  if(sql.includes('current_database()'))return rows({database:'test',userCount:1,activeUsers:1,auditCount:0,closedPeriods:0});
  return rows();
 },release(){released=true;}};
 service.pool={connect:async()=>client};return {service,calls,released:()=>released};
}
function rolledBack(h){assert.equal(h.calls.at(-1).sql,'ROLLBACK');assert.ok(!h.calls.some(c=>c.sql==='COMMIT'));assert.ok(h.released());}

test('all supported admin roles describe existing server capabilities',()=>{assert.equal(ADMINISTRATION_ROLES.length,6);assert.equal(new Set(ADMINISTRATION_ROLES.map(r=>r.code)).size,6);});
test('administration password hashes work with real login and versioned session verification',async()=>{
 const auth=new AuthService();const hash=await hashPassword('Real-login-fixture-2026');
 auth.pool={query:async()=>rows({id:target,username:'worker.01',display_name:'Worker',password_hash:hash,session_version:3,roles:['production_operator']})};
 const session=await auth.login('worker.01','Real-login-fixture-2026');assert.equal((await auth.me(session.accessToken)).sv,3);
 await assert.rejects(auth.login('worker.01','wrong-password'),e=>e.getStatus()===401);
});
test('user change is atomic, versioned, audited and invalidates old sessions',async()=>{
 const h=harness();const r=await h.service.execute(command(),actor);assert.equal(r.version,1);assert.equal(r.sessionRevoked,false);
 assert.ok(h.calls.some(c=>c.sql.includes('session_version=session_version+1')));assert.equal(h.calls.filter(c=>c.sql.includes('INSERT INTO administration_audit')).length,1);assert.equal(h.calls.at(-1).sql,'COMMIT');
});
for(const roles of [[],['finance_viewer'],['production_manager']])test('admin mutation rejects role '+JSON.stringify(roles),async()=>{const h=harness({actorRoles:roles});await assert.rejects(h.service.execute(command(),actor),e=>e.getStatus()===403);rolledBack(h);});
test('disabled actor cannot change accounts',async()=>{const h=harness({inactive:true});await assert.rejects(h.service.execute(command(),actor),e=>e.getStatus()===401);rolledBack(h);});
test('a stale edit rejects before replacing roles or user values',async()=>{const h=harness({version:1});await assert.rejects(h.service.execute(command(),actor),e=>e.getStatus()===409);rolledBack(h);assert.ok(!h.calls.some(c=>c.sql.startsWith('UPDATE users')||c.sql.startsWith('DELETE FROM user_roles')));});
for(const extra of [{active:false},{roles:['finance_viewer']}])test('administrator cannot lock out own account '+JSON.stringify(extra),async()=>{const h=harness();await assert.rejects(h.service.execute(command('update_user',{userId:actor,...extra}),actor),e=>e.getStatus()===409);rolledBack(h);});
test('last active administrator cannot be removed',async()=>{const h=harness({targetRoles:['system_admin'],adminCount:1});await assert.rejects(h.service.execute(command(),actor),e=>e.getStatus()===409);rolledBack(h);});
test('unknown roles reject rather than granting arbitrary capabilities',async()=>{const h=harness();await assert.rejects(h.service.execute(command('update_user',{roles:['made_up_admin']}),actor),e=>e.getStatus()===400);rolledBack(h);});
test('audit failure rolls back user and role changes',async()=>{const h=harness({failAudit:true});await assert.rejects(h.service.execute(command(),actor));rolledBack(h);});
test('creating a user hashes passwords and never includes them in stored operations/audit',async()=>{
 const h=harness(),password='Unique-test-password-2026';const r=await h.service.execute(command('create_user',{username:'worker.01',password}),actor);
 assert.ok(r.id);assert.ok(!JSON.stringify(h.calls).includes(password));
 const insert=h.calls.find(c=>c.sql.includes('INSERT INTO users'));assert.ok(await verifyPassword(password,insert.values[2]));assert.equal(await verifyPassword('wrong',insert.values[2]),false);
});
test('matching replay returns its committed result without applying a second change',async()=>{
 const b=command();const hash=createHmac('sha256',authTokenSecret()).update(canonical({user:actor,b})).digest('hex');
 const h=harness({prior:{actor_id:actor,payload_hash:hash,result:{id:target,version:1}}});assert.equal((await h.service.execute(b,actor)).alreadyPosted,true);assert.ok(!h.calls.some(c=>c.sql.startsWith('UPDATE users')));
});
test('operation identity cannot be reused with changed payload or another actor',async()=>{const h=harness({prior:{actor_id:actor,payload_hash:'different',result:{}}});await assert.rejects(h.service.execute(command(),actor),e=>e.getStatus()===409);rolledBack(h);});
test('settings edit requires an expected version and changes presentation only',async()=>{
 const h=harness();await h.service.execute(command('save_settings',{factoryName:'New factory',phone:'123',address:'Address'}),actor);
 assert.ok(h.calls.some(c=>c.sql.includes('UPDATE program_settings')));assert.ok(!h.calls.some(c=>/INSERT INTO finance_|UPDATE inventory_/.test(c.sql)));
 const stale=harness({settingsVersion:2});await assert.rejects(stale.service.execute(command('save_settings',{factoryName:'New'}),actor),e=>e.getStatus()===409);rolledBack(stale);
});
test('own password change requires the current password and revokes all old sessions',async()=>{
 const hash=await hashPassword('Original-pass-2026');const h=harness({actorRoles:[],passwordHash:hash});
 const r=await h.service.execute(command('change_password',{currentPassword:'Original-pass-2026',password:'Replacement-pass-2026'}),actor);
 assert.equal(r.sessionRevoked,true);const audit=h.calls.find(c=>c.sql.includes('INSERT INTO administration_audit'));assert.equal(audit.values[4],actor);assert.ok(!JSON.stringify(h.calls).includes('Original-pass-2026'));
 const bad=harness({passwordHash:hash});await assert.rejects(bad.service.execute(command('change_password',{currentPassword:'wrong',password:'Replacement-pass-2026'}),actor),e=>e.getStatus()===400);rolledBack(bad);
});
test('admin password reset cannot bypass self-service current-password check',async()=>{const h=harness();await assert.rejects(h.service.execute(command('reset_password',{userId:actor,password:'Replacement-pass-2026'}),actor),e=>e.getStatus()===400);rolledBack(h);});
test('invalid DTO rejects before opening a transaction and does not echo secrets',async()=>{const h=harness();await assert.rejects(h.service.execute(command('create_user',{username:'worker',password:'short'}),actor),e=>e.getStatus()===400&&!JSON.stringify(e.getResponse()).includes('short'));assert.equal(h.calls.length,0);});
test('read snapshots have no row-lock statements and user searches escape wildcard input',async()=>{const h=harness();await h.service.users(actor,'x%_',0);assert.ok(!h.calls.some(c=>/FOR SHARE|FOR UPDATE/.test(c.sql)));assert.equal(h.calls.find(c=>c.sql.includes('COUNT(*)::int AS total')).values[0],'%x\\%\\_%');});
test('missing migration produces a useful unavailable error',async()=>{const h=harness({missingSchema:true});await assert.rejects(h.service.overview(actor),e=>e.getStatus()===503&&JSON.stringify(e.getResponse()).includes('018'));});
test('controller never invokes administration without a bearer session',async()=>{let count=0;const controller=new AdministrationController({}, {overview(){count++;}});await assert.rejects(controller.overview(''),e=>e.getStatus()===401);assert.equal(count,0);});
