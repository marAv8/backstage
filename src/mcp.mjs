import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { tickets } from './fixtures.mjs';
const server=new McpServer({name:'backstage-fixture-bookings',version:'0.1.0'});
server.registerTool('get_booking',{description:'Read one fictional booking. No live data or write actions exist.',inputSchema:{bookingId:z.string().regex(/^BK-\d{4}$/)}},async({bookingId})=>({content:[{type:'text',text:JSON.stringify({synthetic:true,record:tickets.find(t=>t.id===bookingId)??null})}]}));
await server.connect(new StdioServerTransport());
