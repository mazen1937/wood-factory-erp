const {test}=require('node:test'),assert=require('node:assert/strict');
const {checks,verifyConsistency}=require('../scripts/database-consistency.cjs');
test('consistency report retains exact counts and bounded samples in a read-only snapshot',async()=>{
 const calls=[];
 const client={async query(sql){calls.push(sql);return {rows:[{violations:'0',samples:[]}]};}};
 const report=await verifyConsistency(client);
 assert.equal(report.status,'passed');assert.equal(report.checks.length,checks.length);
 assert.equal(calls[0],'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 assert.equal(calls.at(-1),'COMMIT');
 assert.ok(calls.filter(s=>s.startsWith('SELECT COUNT')).every(s=>s.includes('sample_no<=20')));
 assert.equal(new Set(checks.map(c=>c[0])).size,checks.length);
});
test('any detected contradiction fails the consistency report',async()=>{
 const client={async query(){return {rows:[{violations:'9007199254740993',samples:['record-id']}]};}};
 const report=await verifyConsistency(client);
 assert.equal(report.status,'inconsistent');
 assert.equal(report.checks[0].violations,'9007199254740993');
});
test('missing migration or query failure rolls back and never produces a clean report',async()=>{
 const calls=[];const error=Object.assign(new Error('missing schema'),{code:'42703'});
 const client={async query(sql){calls.push(sql);if(sql.startsWith('SELECT session_version'))throw error;return {rows:[]};}};
 await assert.rejects(verifyConsistency(client),e=>e===error);
 assert.equal(calls.at(-1),'ROLLBACK');assert.ok(!calls.includes('COMMIT'));
});
