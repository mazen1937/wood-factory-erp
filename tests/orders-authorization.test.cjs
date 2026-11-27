const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../apps/api/node_modules/reflect-metadata');
const {METHOD_METADATA}=require('../apps/api/node_modules/@nestjs/common/constants');
const {RequestMethod}=require('../apps/api/node_modules/@nestjs/common');
const {OrdersController}=require('../apps/api/dist/orders/orders.controller');
const {OrdersUploadGuard}=require('../apps/api/dist/orders/orders-upload.guard');
const {GUARDS_METADATA}=require('../apps/api/node_modules/@nestjs/common/constants');
const prototype=OrdersController.prototype;
const writes=Object.getOwnPropertyNames(prototype).filter(name=>
 [RequestMethod.POST,RequestMethod.PUT,RequestMethod.DELETE].includes(Reflect.getMetadata(METHOD_METADATA,prototype[name])));

test('every decorated order mutation rejects missing, read-only and unrelated roles before persistence',async()=>{
 assert.equal(writes.length,11,'New mutation routes must be reviewed for authorization coverage');
 for(const roles of [[],['finance_viewer'],['finance_manager'],['production_operator']]) {
  let calls=0;
  const controller=new OrdersController({me:async()=>({sub:'user',roles})},new Proxy({},{get:()=>async()=>{calls++;}}));
  for(const name of writes)await assert.rejects(controller[name]('Bearer test'),e=>e.getStatus()===403,name);
  assert.equal(calls,0);
 }
});
test('approved order writers pass the shared role check; readers remain authenticated',async()=>{
 for(const roles of [['system_admin'],['production_manager']]) {
  const controller=new OrdersController({me:async()=>({sub:'user',roles})},{});
  assert.equal((await controller.user('Bearer test',true)).sub,'user');
 }
 let reads=0;
 const controller=new OrdersController({me:async()=>({sub:'reader',roles:['finance_viewer']})},{listOrders:async()=>{reads++;return [];}});
 assert.deepEqual(await controller.listOrders('Bearer test'),[]);
 assert.equal(reads,1);
 await assert.rejects(controller.listOrders(),e=>e.getStatus()===401);
});

test('multipart endpoints authorize before buffering uploaded files',async()=>{
 for(const handler of ['confirmOrder','uploadFile'])
  assert.ok(Reflect.getMetadata(GUARDS_METADATA,prototype[handler]).includes(OrdersUploadGuard));
 const context=header=>({switchToHttp:()=>({getRequest:()=>({headers:{authorization:header}})})});
 for(const roles of [[],['finance_viewer']]) {
  const guard=new OrdersUploadGuard({me:async()=>({roles})});
  await assert.rejects(guard.canActivate(context('Bearer test')),e=>e.getStatus()===403);
 }
 const guard=new OrdersUploadGuard({me:async()=>({roles:['production_manager']})});
 await assert.rejects(guard.canActivate(context()),e=>e.getStatus()===401);
 assert.equal(await guard.canActivate(context('Bearer test')),true);
});
