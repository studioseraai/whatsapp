export type IncomingMessage={type?:string;id?:string;from?:string;text?:{body?:string};button?:{text?:string};interactive?:{button_reply?:{id?:string};list_reply?:{id?:string}}};
type ChangeValue={messaging_product?:string;metadata?:{phone_number_id?:string};messages?:IncomingMessage[];statuses?:Array<{id?:string;status?:string}>};
export type WebhookPayload={object?:string;entry?:Array<{changes?:Array<{field?:string;value?:ChangeValue}>}>};
export function extractWebhookEvents(payload:WebhookPayload,phoneId:string){
 const messages:IncomingMessage[]=[],statuses:Array<{id:string;status:string}>=[];
 if(!phoneId||payload?.object!=="whatsapp_business_account"||!Array.isArray(payload.entry))return {messages,statuses};
 for(const entry of payload.entry)for(const change of Array.isArray(entry?.changes)?entry.changes:[]){
  const value=change?.value;
  if(change?.field!=="messages"||value?.messaging_product!=="whatsapp"||value?.metadata?.phone_number_id!==phoneId)continue;
  if(Array.isArray(value.messages))messages.push(...value.messages);
  if(Array.isArray(value.statuses))for(const s of value.statuses)
   if(typeof s?.id==="string"&&typeof s?.status==="string")statuses.push({id:s.id,status:s.status});
 }
 return {messages,statuses};
}
