// Run from an ordinary local terminal: node scripts/verify-database.cjs
// Reads live data only. All posting/migration tests target a newly created DB.
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {execFileSync,spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const container=process.argv[2]||'wood-factory-erp-postgres';
const report={startedAt:new Date().toISOString(),status:'incomplete',live:{status:'not_run'},acceptance:{status:'not_run'}};
const reportDir=path.join(root,'verification-results');
function docker(args){
 try{return execFileSync('docker',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000}).trim();}
 catch(e){
  // Do not forward captured stdout: printenv can contain database credentials.
  const denied=/permission denied|access is denied/i.test(String(e.stderr||''));
  const error=new Error(denied?'Docker access denied':'Docker operation failed');
  error.code=denied?'DOCKER_ACCESS_DENIED':e.code||'DOCKER_OPERATION_FAILED';
  throw error;
 }
}
function safeError(e){return {code:e.code||'ERROR',message:'Verification stopped; see the terminal error code. Credentials are omitted from this report.'};}
async function main(){
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(container))throw new Error('Invalid container name');
 const build=spawnSync(process.platform==='win32'?'cmd.exe':'npm',process.platform==='win32'?['/d','/c','npm.cmd run build']:['run','build'],{cwd:path.join(root,'apps/api'),stdio:'inherit'});
 if(build.status!==0)throw new Error('API build failed');
 const {Pool}=require('../apps/api/node_modules/pg');
 const dotenv=require('../apps/api/node_modules/dotenv');
 const config={...dotenv.parse(fs.readFileSync(path.join(root,'.env'))),...process.env};
 if(!config.DATABASE_URL)throw new Error('DATABASE_URL is required');
 const {verifyConsistency}=require('./database-consistency.cjs');
 const pool=new Pool({connectionString:config.DATABASE_URL,connectionTimeoutMillis:5000,max:1});
 try{
  const client=await pool.connect();
  try{report.live=await verifyConsistency(client);}finally{client.release();}
 }catch(e){report.live={status:'failed',error:safeError(e)};console.error('Live consistency check failed:',e.code||'ERROR');}
 finally{await pool.end();}
 // Never accept an existing test URL: create our own unique database using Docker.
 const metadata=docker(['exec',container,'printenv','POSTGRES_USER','POSTGRES_PASSWORD']).split(/\r?\n/);
 if(metadata.length!==2||!metadata[0]||!metadata[1])throw new Error('Container credentials unavailable');
 const [user,password]=metadata;
 const ports=docker(['port',container,'5432/tcp']);
 const port=ports.split(/\r?\n/).map(s=>s.match(/:(\d+)$/)?.[1]).find(Boolean);
 if(!port)throw new Error('PostgreSQL has no published TCP port');
 const database='wood_erp_verify_'+randomUUID().replaceAll('-','');
 if(!/^wood_erp_verify_[a-f0-9]{32}$/.test(database))throw new Error('Invalid generated database name');
 docker(['exec',container,'createdb','-U',user,'--template=template0',database]);
 report.acceptance={status:'created',database};
 // Install extensions outside per-suite schemas so dropping a test schema cannot
 // remove an extension used by another suite.
 docker(['exec',container,'psql','-U',user,'-d',database,'-v','ON_ERROR_STOP=1','-c','CREATE EXTENSION IF NOT EXISTS pgcrypto;']);
 const url=new URL('postgresql://127.0.0.1');url.username=user;url.password=password;url.port=port;url.pathname='/'+database;
 const env={...process.env};
 for(const name of ['FINANCE','MANUFACTURING','MONTHLY_FINANCE','ORDER_STOCK','SELLING','ADMINISTRATION'])env[name+'_TEST_DATABASE_URL']=url.href;
 const files=fs.readdirSync(path.join(root,'tests')).filter(f=>f.endsWith('-postgres.test.cjs')).sort().map(f=>path.join(root,'tests',f));
 if(files.length!==6)throw new Error('Expected all six PostgreSQL acceptance suites');
 console.log('Running all connected acceptance suites in:',database);
 const tests=spawnSync(process.execPath,['--test','--test-concurrency=1',...files],{cwd:root,env,stdio:'inherit'});
 report.acceptance={status:tests.status===0?'passed':'failed',database,exitCode:tests.status,suites:files.length};
 report.status=report.live.status==='passed'&&report.acceptance.status==='passed'?'passed':'failed';
 console.log('Disposable test database retained for investigation:',database);
 console.log('Live database:',report.live.status,'; connected acceptance:',report.acceptance.status);
}
main().catch(e=>{report.status='failed';report.error=safeError(e);console.error('Database verification could not finish:',e.code||'ERROR');}).finally(()=>{
 report.finishedAt=new Date().toISOString();
 fs.mkdirSync(reportDir,{recursive:true});
 const file=path.join(reportDir,'database-'+report.startedAt.replace(/[:.]/g,'-')+'.json');
 fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
 console.log('Verification report:',file);
 if(report.status!=='passed')process.exitCode=1;
});
