import {NextResponse} from "next/server";
import {dbReady,checkDatabase,automationEnabled} from "../../../src/db";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(){
 let database_connected=false,automation_enabled=false;
 try{
  if(dbReady()){
   database_connected=await checkDatabase();
   automation_enabled=await automationEnabled();
  }
 }catch{database_connected=false;automation_enabled=false;}
 const meta_configured=Boolean(process.env.WHATSAPP_ACCESS_TOKEN&&process.env.WHATSAPP_APP_SECRET&&process.env.WHATSAPP_PHONE_NUMBER_ID&&process.env.WHATSAPP_WEBHOOK_VERIFICATION_TOKEN);
 const status=!database_connected?"database_unavailable":!meta_configured?"meta_configuration_incomplete":!automation_enabled?"automation_paused":"configured";
 return NextResponse.json({service:"Studio Seraai WhatsApp",status,database_configured:dbReady(),database_connected,meta_configured,automation_enabled},{status:database_connected?200:503,headers:{"Cache-Control":"no-store"}});
}
