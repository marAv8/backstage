import {randomUUID} from 'node:crypto';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
import {z} from 'zod';
import {scenarios,tickets} from './fixtures.mjs';
import {extractReplay,route,draft} from './engine.mjs';
export const ReplayInput=z.object({scenarioId:z.enum(scenarios.map(s=>s.id)).optional(),message:z.string().trim().min(10).max(3000).optional(),ticketId:z.string().regex(/^BK-\d{4}$/).optional()}).strict();
export async function executeReplay(data){
 const s=scenarios.find(s=>s.id===data.scenarioId);if(!s&&!data.message)throw new Error('Select a scenario or enter a message.');
 const start=Date.now(),run={id:randomUUID(),title:s?.title||'Custom support request',scenarioId:s&&(!data.message||data.message===s.message)?s.id:null,message:data.message??s.message,ticketId:data.ticketId??s?.ticketId??null,mode:'replay',orchestration:'vercel',status:'running',createdAt:new Date().toISOString(),steps:[]};
 const add=(step,note)=>run.steps.push({step,note,at:new Date().toISOString()});
 add('intake','Request accepted by Vercel replay. This execution does not use n8n.');
 run.extraction=extractReplay(run.message,run.ticketId);add('extract',`Rules identified ${run.extraction.intent.replaceAll('_',' ')}. No AI model request.`);
 const server=new McpServer({name:'backstage-fictional-bookings',version:'0.1.0'});
 server.registerTool('get_booking',{description:'Read one fictional booking. No live records or write actions.',inputSchema:{bookingId:z.string().regex(/^BK-\d{4}$/)}},async({bookingId})=>({content:[{type:'text',text:JSON.stringify({synthetic:true,record:tickets.find(t=>t.id===bookingId)??null})}]}));
 const client=new Client({name:'backstage-vercel-replay',version:'0.1.0'});
 try{
  if(run.extraction.ticketId){const [a,b]=InMemoryTransport.createLinkedPair();await server.connect(b);await client.connect(a);const result=await client.callTool({name:'get_booking',arguments:{bookingId:run.extraction.ticketId}});if(result.isError)throw new Error('MCP tool rejected request');const payload=JSON.parse(result.content.find(c=>c.type==='text').text);run.record=payload.record;run.mcp={called:true,tool:'get_booking',transport:'in-memory',synthetic:true};}
  else{run.record=null;run.mcp={called:false,tool:'get_booking',reason:'No booking reference supplied'}}
  add('lookup',run.record?`Real MCP get_booking call returned ${run.record.id}, a fictional record. Transport: in-memory client/server.`:'No matching fictional booking. No record was invented.');
  run.decision=route(run.extraction,run.record);add('route',run.decision.reason);
  run.draft=draft(run.extraction,run.record,run.decision);add('draft','Draft prepared. Human review is a browser-local simulation; nothing is sent externally.');
  run.status='awaiting_review';run.durationMs=Date.now()-start;run.updatedAt=new Date().toISOString();return run;
 }
 finally{await client.close();await server.close()}
}
