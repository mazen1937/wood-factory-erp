// Opt-in isolated schema in an explicitly disposable database. Never reads .env.
const {test}=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
require('../apps/api/node_modules/reflect-metadata');
const {Pool}=require('../apps/api/node_modules/pg');
const {AdministrationService}=require('../apps/api/dist/administration/administration.service');
const {AuthService}=require('../apps/api/dist/auth/auth.service');
const {hashPassword}=require('../apps/api/dist/auth/passwords');

test('PostgreSQL administration: users, roles, immutable audit, settings, replay and session revocation', {skip:!process.env.ADMINISTRATION_TEST_DATABASE_URL,timeout:120000},async()=>{
 const schema='administration_test_'+randomUUID().replaceAll('-','');assert.match(schema,/^administration_test_[a-f0-9]{32}$/);
 const admin=new Pool({connectionString:process.env.ADMINISTRATION_TEST_DATABASE_URL,connectionTimeoutMillis:5000});let pool;
 try{
  await admin.query('CREATE SCHEMA '+schema);
  pool=new Pool({connectionString:process.env.ADMINISTRATION_TEST_DATABASE_URL,options:'-c search_path='+schema+',public',connectionTimeoutMillis:5000,max:6});
  const c=await pool.connect();try{for(const file of fs.readdirSync(path.join(__dirname,'../database/postgres/migrations')).filter(f=>/^\d+.*\.sql$/.test(f)).sort())await c.query(fs.readFileSync(path.join(__dirname,'../database/postgres/migrations',file),'utf8'));}finally{c.release();}
  const actor=randomUUID();await pool.query("INSERT INTO users(id,username,password_hash,display_name) VALUES($1,'admin-test',$2,'مدير الاختبار')",[actor,await hashPassword('Initial-admin-test-2026')]);
  await pool.query("INSERT INTO roles(code,name) VALUES('system_admin','System Administrator') ON CONFLICT DO NOTHING");
  await pool.query("INSERT INTO user_roles(user_id,role_id) SELECT $1,id FROM roles WHERE code='system_admin'",[actor]);
  const service=new AdministrationService();service.pool=pool;const auth=new AuthService();auth.pool=pool;
  assert.equal((await service.overview(actor)).summary.activeUsers,1);
  const command=(action,extra={})=>({operationId:randomUUID(),action,reason:'Synthetic administration acceptance',...extra});
  const create=command('create_user',{username:'worker.01',displayName:'عامل الاختبار',password:'Initial-worker-test-2026',roles:['finance_viewer']});
  const both=await Promise.all([service.execute(create,actor),service.execute(create,actor)]);assert.equal(both[0].id,both[1].id);assert.equal(both.filter(r=>r.alreadyPosted).length,1);
  const id=both[0].id;let profile=(await service.users(actor,'worker.01',0)).items[0];assert.equal(profile.version,0);assert.deepEqual(profile.roles,['finance_viewer']);
  const session=await auth.login('worker.01','Initial-worker-test-2026');assert.equal((await auth.me(session.accessToken)).sub,id);
  await assert.rejects(service.overview(id),e=>e.getStatus()===403);
  await service.execute(command('reset_password',{userId:id,expectedVersion:0,password:'Reset-worker-test-2026'}),actor);
  await assert.rejects(auth.me(session.accessToken),e=>e.getStatus()===401);
  await assert.rejects(auth.login('worker.01','Initial-worker-test-2026'),e=>e.getStatus()===401);
  const resetSession=await auth.login('worker.01','Reset-worker-test-2026');
  await service.execute(command('change_password',{currentPassword:'Reset-worker-test-2026',password:'Own-worker-test-2026'}),id);
  await assert.rejects(auth.me(resetSession.accessToken),e=>e.getStatus()===401);
  const fresh=await auth.login('worker.01','Own-worker-test-2026');
  const edit=command('update_user',{userId:id,expectedVersion:2,displayName:'عامل محدث',active:true,roles:['production_operator']});
  await service.execute(edit,actor);await assert.rejects(auth.me(fresh.accessToken),e=>e.getStatus()===401);
  await assert.rejects(service.execute({...edit,operationId:randomUUID()},actor),e=>e.getStatus()===409);
  const roleSession=await auth.login('worker.01','Own-worker-test-2026');assert.deepEqual(roleSession.user.roles,['production_operator']);
  await service.execute(command('update_user',{userId:id,expectedVersion:3,displayName:'عامل محدث',active:false,roles:[]}),actor);
  await assert.rejects(auth.me(roleSession.accessToken),e=>e.getStatus()===401);
  await service.execute(command('update_user',{userId:id,expectedVersion:4,displayName:'عامل محدث',active:true,roles:['finance_viewer']}),actor);
  await assert.rejects(auth.me(roleSession.accessToken),e=>e.getStatus()===401);
  await assert.rejects(service.execute(command('update_user',{userId:actor,expectedVersion:0,displayName:'Admin',active:false,roles:[]}),actor),e=>e.getStatus()===409);
  const settings=command('save_settings',{expectedVersion:0,factoryName:'مصنع القبول',phone:'123',address:'عنوان الاختبار'});
  await service.execute(settings,actor);assert.equal((await service.execute(settings,actor)).alreadyPosted,true);
  assert.equal((await service.settings(id)).factoryName,'مصنع القبول');
  await assert.rejects(service.execute({...settings,operationId:randomUUID()},actor),e=>e.getStatus()===409);
  const audit=await service.audit(actor);assert.equal(audit.total,7);assert.ok(!JSON.stringify(audit).includes('worker-test-2026'));
  await assert.rejects(pool.query("UPDATE administration_audit SET reason='changed'"),e=>e.code==='23514');
  await assert.rejects(pool.query('DELETE FROM administration_operations'),e=>e.code==='23514');
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM finance_documents')).rows[0].count,0);
 }finally{
  if(pool)await pool.end();await admin.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');await admin.end();
 }
});
