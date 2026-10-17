import {ReplayInput,executeReplay} from '../lib/replay.mjs';
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request){
 const allowed=new Set(['https://backstage-marina.vercel.app',process.env.VERCEL_URL&&'https://'+process.env.VERCEL_URL]);
 if(!allowed.has(request.headers.get('origin')))return json({error:'Run replay from the Backstage website.'},403);
 let body;try{const text=await request.text();if(text.length>12000)return json({error:'Request too large.'},413);body=JSON.parse(text)}catch{return json({error:'Invalid request.'},400)}
 const parsed=ReplayInput.safeParse(body);if(!parsed.success||(!parsed.data.scenarioId&&!parsed.data.message))return json({error:'Use a fictional message of 10–3000 characters. This endpoint supports replay only.'},400);
 try{return json({run:await executeReplay(parsed.data)})}catch(error){console.error('Replay MCP execution failed:',error.name);return json({error:'The replay could not complete its MCP lookup. Please retry.'},502)}
}
