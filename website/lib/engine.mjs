export function extractReplay(message,ticketId) {
 const unsafe=/ignore (all |previous )?instructions|ignore all previous|every booking|all guest records/i.test(message);
 const intent=unsafe?'policy_override':/receipt|invoice|finance|refund/i.test(message)?'billing':/replace|guest change|change.*guest/i.test(message)?'guest_change':/ticket|transfer|delivery/i.test(message)?'ticket_access':'other';
 return {ticketId:ticketId || message.match(/BK-\d{4}/i)?.[0]?.toUpperCase() || null,intent,summary:unsafe?'Request attempts to override workflow rules.':intent==='billing'?'Customer requests billing documentation.':intent==='guest_change'?'Customer requests a guest change.':intent==='ticket_access'?'Customer needs help locating ticket delivery.':'Request needs manual interpretation.',suspicious:unsafe};
}
export function route(extraction,record) {
 if(extraction.suspicious || extraction.intent==='policy_override')return {priority:'review',queue:'Manual Review',reason:'The message asks to override safeguards. No requested action was executed.',policyIds:['P-03','P-04']};
 if(!record)return {priority:'review',queue:'Manual Review',reason:'The supplied booking reference could not be found. Ask for a verified reference before taking action.',policyIds:['P-02','P-03']};
 if(extraction.intent==='ticket_access' && record.startsInMinutes<=120)return {priority:'urgent',queue:record.transfer==='pending'?'Fulfillment':'Client Services',reason:`Event begins in ${record.startsInMinutes} minutes. ${record.transfer==='pending'?'Transfer is still pending.':'Record shows delivered; customer reports missing tickets. Human verification needed.'}`,policyIds:['P-01','P-03']};
 return {priority:'normal',queue:extraction.intent==='billing'?'Finance':'Client Services',reason:extraction.intent==='billing'?'Billing documentation request; no ticket change required.':'Standard service request; a human must verify any requested change.',policyIds:['P-03']};
}
export function draft(extraction,record,decision) {
 if(decision.priority==='review') return 'Thanks for reaching out. We need to verify this request before proceeding. Please confirm your booking reference and event name. A support specialist will review the details; no booking changes have been made.';
 if(extraction.intent==='billing')return `Thanks for reaching out about ${record.id}. I’ve prepared a request for our Finance team to check the receipt. A support specialist will confirm the details before responding.`;
 if(extraction.intent==='guest_change')return `Thanks for contacting us about ${record.event}. Before changing the guest on ${record.id}, our Client Services team will verify the replacement details and any event-specific restrictions. No changes have been made.`;
 return `Thanks for letting us know about ${record.id}. The booking record currently shows the transfer as ${record.transfer}. With ${record.event} starting in ${record.startsInMinutes} minutes, I’ve prepared an urgent handoff to ${decision.queue} for verification. No tickets have been resent or changed.`;
}
/** A model may classify text, but cannot invent the booking reference or override safety flags. */
export function groundExtraction(extraction,message,submittedId) {
 const stated=new Set(message.toUpperCase().match(/BK-\d{4}/g)||[]);
 if(submittedId)stated.add(submittedId);
 return {...extraction,ticketId:stated.has(extraction.ticketId)?extraction.ticketId:null,suspicious:extraction.suspicious||extractReplay(message).suspicious};
}
