export type FlowState="menu"|"artwork"|"artist"|"viewing"|"events"|"human"|"opted_out";
export const MENU="Assalamualaikum! Welcome to Studio Seraai.\n\nA Gallery Where Walls Breathe Art.\n\nHow may we assist you today?\n\n1️⃣ Explore Artworks\n2️⃣ Book a Private Viewing\n3️⃣ Exhibitions & Events\n4️⃣ Speak to Our Team\n\nPlease reply with 1, 2, 3 or 4.";
const SITE="https://studioseraai.com";
const LOCATION="Studio Seraai, 1st Floor, 40-C, Lane 4, Shahbaz Commercial, Phase 6 DHA, Karachi.\nhttps://www.google.com/maps/search/?api=1&query=Studio+Seraai+Karachi";
export type Result={reply:string;state:FlowState;request?:"private_viewing"|"human_handoff";details?:string;lookup?:"artwork"|"artist";handoff?:boolean};
export function respond(text:string,state:FlowState="menu"):Result{
 const x=text.trim().toLowerCase().slice(0,1000);
 if(["stop","unsubscribe","opt out"].includes(x))return{reply:"Automated messages stopped. Reply START to opt back in.",state:"opted_out",handoff:false};
 if(state==="opted_out"&&x!=="start")return{reply:"",state:"opted_out",handoff:false};
 if(["menu","hi","hello","salam","assalamualaikum","assalam o alaikum","start","0","cancel"].includes(x))return{reply:MENU,state:"menu",handoff:false};
 if(x==="1")return{reply:"Discover our curated art collection.\n\n"+SITE+"\n\nFound something you love? Please share the artwork's SS ID or a screenshot so we can assist with availability and pricing.",state:"artwork"};
 if(x==="2")return{reply:"We would be delighted to welcome you to Studio Seraai for a private viewing.\n\nPlease share your name, preferred date, preferred time and number of visitors.\n\nOur team will confirm your appointment.",state:"viewing"};
 if(x==="3")return{reply:"Discover exhibitions and events at Studio Seraai.\n\n"+SITE+"\n\nWhat would you like to know?\nA — Upcoming exhibitions\nB — Gallery visiting hours\nC — Exhibition location",state:"events"};
 if(x==="4"||x==="human"||x==="agent"||x==="[image received]")return{reply:"Certainly. Please share your name and a brief description of your inquiry.\n\nA member of the Studio Seraai team will assist you shortly.",state:"human",request:"human_handoff",handoff:true,details:text};
 if(state==="human")return{reply:"",state:"human",handoff:true};
 if(state==="viewing")return{reply:"Thank you! Your private viewing request has been received. Our gallery team will contact you to confirm availability.",state:"menu",request:"private_viewing",details:text.slice(0,1000)};
 if(state==="artwork"&&/^ss[ -]?\d+$/i.test(text.trim()))return{reply:"Thank you for your interest. Our gallery team will check the artwork's availability and share the details with you shortly.",state:"human",request:"human_handoff",handoff:true,details:text};
 if(state==="artwork"||state==="artist")return{reply:"Searching the Studio Seraai catalogue...",state,lookup:state};
 if(state==="events"){
  if(x==="a")return{reply:"Explore exhibitions at "+SITE+" . Reply with the exhibition name for further information, or MENU to return.",state:"events"};
  if(x==="b")return{reply:"Our gallery team can confirm current visiting hours. Please share your preferred day and time.",state:"human",request:"human_handoff",handoff:true,details:text};
  if(x==="c")return{reply:LOCATION+"\n\nReply MENU to return.",state:"events"};
  return{reply:"Thank you. Our gallery team will assist with your exhibition inquiry shortly.",state:"human",request:"human_handoff",handoff:true,details:text};
 }
 return{reply:MENU,state:"menu"};
}
