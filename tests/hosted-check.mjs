// Replay-only integration check. Never calls OpenAI.
import assert from 'node:assert/strict';
const base=process.env.BACKSTAGE_TEST_URL||'http://127.0.0.1:3030';
const initial=await fetch(base+'/api/state');assert.equal(initial.status,200);
const cookie=initial.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie,'Visitor cookie required');
const headers={Origin:base,Cookie:cookie,'Content-Type':'application/json'};
const state=await initial.json();assert.equal(state.health.n8n,true);assert.equal(state.health.liveAvailable,false);
const expected=[['arrival','urgent','Fulfillment'],['receipt','normal','Finance'],['guest','normal','Client Services'],['unknown','review','Manual Review'],['conflict','urgent','Client Services'],['inject','review','Manual Review']];
console.log('Available scenarios',state.scenarios.map(s=>s.id));
for(const s of state.scenarios){const response=await fetch(base+'/api/runs',{method:'POST',headers,body:JSON.stringify({scenarioId:s.id,mode:'replay'})});assert.equal(response.status,200);const {id}=await response.json();const own=await(await fetch(base+'/api/state',{headers:{Cookie:cookie}})).json();const run=own.runs.find(r=>r.id===id);assert.equal(run.status,'awaiting_review');assert.equal(run.mcp.called,true);assert.equal(run.orchestration,'n8n');const gold=expected.find(e=>e[0]===s.id);assert.deepEqual([run.decision.priority,run.decision.queue],gold.slice(1));console.log(s.id,run.decision.priority,run.decision.queue);}
const other=await(await fetch(base+'/api/state')).json();assert.equal(other.runs.length,0);
const live=await fetch(base+'/api/runs',{method:'POST',headers,body:JSON.stringify({scenarioId:state.scenarios[0].id,mode:'live'})});assert.equal(live.status,401);
const cross=await fetch(base+'/api/runs',{method:'POST',headers:{...headers,Origin:'https://example.invalid'},body:JSON.stringify({scenarioId:state.scenarios[0].id,mode:'replay'})});assert.equal(cross.status,403);
console.log('PASS: six real replay executions, anonymous live blocked, visitor isolation, origin guard');
