const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Readable,PassThrough}=require('node:stream');
require('../apps/api/node_modules/reflect-metadata');
const {plainToInstance}=require('../apps/api/node_modules/class-transformer');
const {validate}=require('../apps/api/node_modules/class-validator');
const {LoginThrottleGuard}=require('../apps/api/dist/auth/login-throttle.guard');
const {AuthController}=require('../apps/api/dist/auth/auth.controller');
const {MasterDataController}=require('../apps/api/dist/master-data/master-data.controller');
const {boundedUploadStorage}=require('../apps/api/dist/orders/bounded-upload-storage');
const context=ip=>({switchToHttp:()=>({getRequest:()=>({ip})})});

test('sign-in guard bounds work per address, resets its window and caps tracked addresses',()=>{
 const guard=new LoginThrottleGuard();
 for(let i=0;i<10;i++)assert.equal(guard.canActivate(context('a')),true);
 assert.throws(()=>guard.canActivate(context('a')),e=>e.getStatus()===429);
 assert.equal(guard.canActivate(context('b')),true);
 guard.windowStarted=Date.now()-60_001;
 assert.equal(guard.canActivate(context('a')),true);
 for(let i=0;i<10_000;i++)guard.attempts.set('fixture-'+i,1);
 assert.throws(()=>guard.canActivate(context('new-address')),e=>e.getStatus()===429);
});
test('credentials and master item identity reject malformed inputs before persistence',async()=>{
 const loginType=Reflect.getMetadata('design:paramtypes',AuthController.prototype,'login')[0];
 for(const value of [{username:'',password:'abcdefgh'},{username:'u',password:'x'.repeat(1025)}])
  assert.ok((await validate(plainToInstance(loginType,value))).length);
 const itemType=Reflect.getMetadata('design:paramtypes',MasterDataController.prototype,'item')[1];
 const body={code:'MDF',nameAr:'Wood',itemType:'raw_material',classification:'materials',stockTracked:true,baseUnitId:'not-a-uuid'};
 assert.ok((await validate(plainToInstance(itemType,body))).some(e=>e.property==='baseUnitId'));
 body.baseUnitId='11111111-1111-4111-8111-111111111111';
 assert.equal((await validate(plainToInstance(itemType,body))).length,0);
});
function upload(storage,req,chunks){return new Promise((resolve,reject)=>storage._handleFile(req,{stream:Readable.from(chunks)},(e,r)=>e?reject(e):resolve(r)));}
test('upload storage preserves bytes and bounds aggregate data across files in a request',async()=>{
 const storage=boundedUploadStorage(10),req={};
 const first=await upload(storage,req,[Buffer.from('abc'),Buffer.from('def')]);
 assert.equal(first.size,6);assert.equal(first.buffer.toString(),'abcdef');
 await assert.rejects(upload(storage,req,[Buffer.from('12345')]),e=>e.getStatus()===413);
 assert.equal((await upload(storage,{},[Buffer.from('1234567890')])).size,10,'Request budgets are independent');
 storage._removeFile(req,first,e=>assert.equal(e,null));assert.equal(first.buffer,undefined);
});
test('upload stream failure reports one error without returning a partial buffer',async()=>{
 const storage=boundedUploadStorage(10),stream=new PassThrough();let calls=0;
 const failed=new Promise(resolve=>storage._handleFile({}, {stream},(e,r)=>{calls++;assert.match(e.message,/interrupted/);assert.equal(r,undefined);resolve();}));
 stream.write('part');stream.destroy(new Error('interrupted'));
 await failed;assert.equal(calls,1);
});
