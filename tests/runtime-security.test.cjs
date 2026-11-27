const {test}=require('node:test');
const assert=require('node:assert/strict');
const {authTokenSecret,validateRuntimeSecurity}=require('../apps/api/dist/auth/runtime-security');
test('production fails closed for absent, short and documented example signing secrets',()=>{
 for(const secret of [undefined,'short','development-only-change-me','replace-with-a-long-random-local-secret'])
  assert.throws(()=>authTokenSecret({NODE_ENV:'production',AUTH_TOKEN_SECRET:secret}));
});
test('production requires explicit database and safe optional bootstrap credentials',()=>{
 const env={NODE_ENV:'production',AUTH_TOKEN_SECRET:'test-fixture-secret-01234567890123456789'};
 assert.throws(()=>validateRuntimeSecurity(env),/DATABASE_URL/);
 for(const password of ['short','change-this-before-running'])
  assert.throws(()=>validateRuntimeSecurity({...env,DATABASE_URL:'postgresql://test',BOOTSTRAP_ADMIN_PASSWORD:password}),/bootstrap/);
 assert.doesNotThrow(()=>validateRuntimeSecurity({...env,DATABASE_URL:'postgresql://test'}));
});
test('local development keeps its existing secret behavior',()=>{
 assert.equal(authTokenSecret({}),'development-only-change-me');
 assert.doesNotThrow(()=>validateRuntimeSecurity({NODE_ENV:'development'}));
});
