import {spawn} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
const port=process.env.PORT||'10000', dir=process.env.BACKSTAGE_DATA_DIR||'/tmp/backstage';
await mkdir(dir,{recursive:true});
const token=process.env.BACKSTAGE_TOKEN||randomBytes(32).toString('hex');
const env={...process.env,PORT:port,BACKSTAGE_HOSTED:'true',BACKSTAGE_DATA_DIR:dir,BACKSTAGE_TOKEN:token,
 N8N_USER_FOLDER:dir,N8N_LISTEN_ADDRESS:'127.0.0.1',N8N_PORT:'5678',N8N_PROTOCOL:'http',N8N_HOST:'localhost',
 N8N_SECURE_COOKIE:'false',N8N_DIAGNOSTICS_ENABLED:'false',N8N_VERSION_NOTIFICATIONS_ENABLED:'false',N8N_TEMPLATES_ENABLED:'false',
 N8N_RUNNERS_ENABLED:'false',N8N_PYTHON_ENABLED:'false',N8N_COMMUNITY_PACKAGES_ENABLED:'false',NODES_INCLUDE:JSON.stringify(['n8n-nodes-base.webhook','n8n-nodes-base.httpRequest']),EXECUTIONS_DATA_SAVE_ON_SUCCESS:'none',EXECUTIONS_DATA_PRUNE:'true',EXECUTIONS_DATA_MAX_AGE:'24',
 N8N_WEBHOOK_URL:'http://127.0.0.1:5678/webhook/backstage-triage',N8N_HEALTH_URL:'http://127.0.0.1:5678/healthz/readiness'};
const credentials=dir+'/credentials.json', workflow=dir+'/workflow.json';
await writeFile(credentials,JSON.stringify([{id:'backstageBridgeLocal',name:'Backstage local bridge',type:'httpHeaderAuth',data:{name:'x-backstage-token',value:token}}]),{mode:0o600});
const w=JSON.parse(await readFile('/app/workflows/support-triage.json','utf8'));
for(const n of w.nodes)if(n.parameters.url)n.parameters.url=n.parameters.url.replace('host.docker.internal:3020',`127.0.0.1:${port}`);
await writeFile(workflow,JSON.stringify(w));
async function cli(args){await new Promise((resolve,reject)=>{const p=spawn('n8n',args,{env,stdio:'inherit'});p.on('error',reject);p.on('exit',c=>c===0?resolve():reject(new Error('n8n setup failed')))});}
console.log('Starting Backstage interface; preparing private n8n workflow.');
const appProcess=spawn(process.execPath,['/app/src/server.mjs'],{env,stdio:'inherit'});
await cli(['import:credentials','--input='+credentials]);
await cli(['import:workflow','--input='+workflow]);
await cli(['publish:workflow','--id=backstageTriageLab']);
const children=[spawn('n8n',['start'],{env,stdio:'inherit'}),appProcess];
let stopping=false;function stop(){if(stopping)return;stopping=true;for(const c of children)c.kill('SIGTERM');setTimeout(()=>process.exit(0),3000).unref()}
for(const c of children){c.on('error',stop);c.on('exit',stop)}process.on('SIGTERM',stop);process.on('SIGINT',stop);
