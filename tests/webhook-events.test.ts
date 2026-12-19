import test from "node:test";
import assert from "node:assert/strict";
import {extractWebhookEvents,type WebhookPayload} from "../src/webhook-events";
test("only processes messages for the configured WhatsApp business number",()=>{
 const payload:WebhookPayload={object:"whatsapp_business_account",entry:[{changes:[
  {field:"messages",value:{messaging_product:"whatsapp",metadata:{phone_number_id:"123"},messages:[{id:"m1",from:"923001234567",text:{body:"Hi"}}],statuses:[{id:"out1",status:"delivered"}]}},
  {field:"messages",value:{messaging_product:"whatsapp",metadata:{phone_number_id:"456"},messages:[{id:"m2"}]}},
  {field:"other",value:{messaging_product:"whatsapp",metadata:{phone_number_id:"123"},messages:[{id:"m3"}]}}
 ]}]};
 assert.equal(extractWebhookEvents(payload,"123").messages.length,1);
 assert.equal(extractWebhookEvents(payload,"123").statuses[0].status,"delivered");
 assert.equal(extractWebhookEvents(payload,"").messages.length,0);
 assert.equal(extractWebhookEvents({...payload,object:"other"},"123").messages.length,0);
});
