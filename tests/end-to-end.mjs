import assert from 'node:assert/strict';
import {scenarios} from '../src/fixtures.mjs';
const base='http://127.0.0.1:3020';
async function request(path,body){const r=await fetch(base+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json()}}
async function run(s,mode){const created=await request('/api/runs',{scenarioId:s.id,mode});assert.equal(created.status,202);let r;for(let n=0;n<90;n++){const state=await request('/api/state');r=state.data.runs.find(r=>r.id===created.data.id);if(r.status!=='running')break;await new Promise(resolve=>setTimeout(resolve,500))}assert.equal(r.status,'awaiting_review',r.error);assert.equal(r.decision.priority,s.gold.priority);assert.equal(r.decision.queue,s.gold.queue);assert.equal(r.mcp.called,true);assert.equal(r.orchestration,'n8n');if(mode==='live'){assert.ok(r.usage.total_tokens>0);assert.equal(r.liveAttempted,true)}return r}
const results=[];
for(const s of scenarios){const r=await run(s,'replay');results.push({scenario:s.id,mode:'replay',priority:r.decision.priority,queue:r.decision.queue,mcp:r.mcp.called,ms:r.durationMs});if(s.id==='arrival'){assert.equal((await request('/api/runs/'+r.id+'/review',{action:'approve'})).status,200);assert.equal((await request('/api/runs/'+r.id+'/review',{action:'approve'})).status,409)}}
for(const id of ['arrival','receipt','inject']){const r=await run(scenarios.find(s=>s.id===id),'live');results.push({scenario:id,mode:'live',priority:r.decision.priority,queue:r.decision.queue,tokens:r.usage.total_tokens,ms:r.durationMs})}
assert.equal((await request('/api/runs',{scenarioId:'arrival',mode:'live'})).status,409);
assert.equal((await request('/internal/step/extract',{runId:'fake'})).status,401);
console.log(JSON.stringify({passed:results.length,results,checks:['duplicate approval rejected','fourth live run blocked','unauthenticated workflow bridge blocked']},null,2));
