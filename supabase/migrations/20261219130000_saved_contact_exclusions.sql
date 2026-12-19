create table public.seraai_whatsapp_automation_settings (
 singleton boolean primary key default true check (singleton),
 enabled boolean not null default false
);
insert into public.seraai_whatsapp_automation_settings(singleton,enabled) values (true,false);
create table public.seraai_whatsapp_exclusions (
 phone text primary key check (phone ~ '^[1-9][0-9]{7,14}$'),
 created_at timestamptz not null default now()
);
alter table public.seraai_whatsapp_automation_settings enable row level security;
alter table public.seraai_whatsapp_exclusions enable row level security;
revoke all on public.seraai_whatsapp_automation_settings, public.seraai_whatsapp_exclusions from public, anon, authenticated;
grant select,insert,update,delete on public.seraai_whatsapp_automation_settings, public.seraai_whatsapp_exclusions to service_role;
create function public.seraai_whatsapp_auto_allowed(p_phone text) returns boolean
language sql stable set search_path = '' as $$
 select coalesce((select enabled from public.seraai_whatsapp_automation_settings where singleton),false)
 and not exists(select 1 from public.seraai_whatsapp_exclusions where phone=p_phone)
$$;
revoke all on function public.seraai_whatsapp_auto_allowed(text) from public,anon,authenticated;
grant execute on function public.seraai_whatsapp_auto_allowed(text) to service_role;
CREATE OR REPLACE FUNCTION public.seraai_whatsapp_stage_inbound(p_phone text, p_provider_message_id text, p_body text, p_reply text, p_expected_state text, p_expected_handoff boolean, p_state text, p_handoff boolean, p_request_type text DEFAULT NULL::text, p_request_details text DEFAULT NULL::text)
 RETURNS TABLE(outbound_id uuid, status text)
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare c record; existing_id uuid; queued_id uuid; queued_status text;
begin
 if length(p_phone)<6 or length(p_phone)>32 or length(p_provider_message_id)<4 or length(p_provider_message_id)>256 then
  raise exception 'Invalid provider message metadata';
 end if;
 insert into public.seraai_whatsapp_conversations(phone,state) values(p_phone,'menu') on conflict(phone) do nothing;
 select id,state,human_handoff into c from public.seraai_whatsapp_conversations where phone=p_phone for update;
 select id into existing_id from public.seraai_whatsapp_messages
  where provider_message_id=p_provider_message_id and direction='inbound' limit 1;
 if existing_id is not null then
  select id,delivery_status into queued_id,queued_status from public.seraai_whatsapp_messages
   where in_reply_to_provider_id=p_provider_message_id limit 1;
  outbound_id:=queued_id; status:=coalesce(queued_status,'already_processed');return next;return;
 end if;
 if c.state is distinct from p_expected_state or c.human_handoff is distinct from p_expected_handoff then
  outbound_id:=null;status:='stale_state';return next;return;
 end if;
 if not public.seraai_whatsapp_auto_allowed(p_phone) then
  p_reply := ''; p_state := c.state; p_handoff := c.human_handoff;
  p_request_type := null; p_request_details := null;
 end if;
 insert into public.seraai_whatsapp_messages(conversation_id,direction,body,provider_message_id)
  values(c.id,'inbound',left(p_body,4000),p_provider_message_id);
 if p_request_type is not null then
  insert into public.seraai_whatsapp_requests(conversation_id,request_type,details)
   values(c.id,p_request_type,left(coalesce(p_request_details,''),1000));
 end if;
 update public.seraai_whatsapp_conversations
  set state=p_state,human_handoff=p_handoff,updated_at=now(),last_inbound_at=now()
  where id=c.id;
 if length(trim(coalesce(p_reply,'')))>0 then
  insert into public.seraai_whatsapp_messages(conversation_id,direction,body,in_reply_to_provider_id,delivery_status)
   values(c.id,'outbound',left(p_reply,4000),p_provider_message_id,'pending')
   returning id into queued_id;
  outbound_id:=queued_id;status:='pending';
 else
  outbound_id:=null;status:='suppressed';
 end if;
 return next;
end $function$
;
create or replace function public.seraai_whatsapp_claim_outbound(p_id uuid)
returns table(outbound_id uuid, recipient text, reply_body text, attempts integer)
language sql set search_path = '' as $$
 update public.seraai_whatsapp_messages as m
 set delivery_status='sending',delivery_attempts=m.delivery_attempts+1,
 delivery_claimed_at=now(),delivery_error=null
 from public.seraai_whatsapp_conversations as c
 where m.id=p_id and m.conversation_id=c.id and m.direction='outbound'
 and m.delivery_status in ('pending','retry') and m.delivery_attempts<3
 and public.seraai_whatsapp_auto_allowed(c.phone)
 returning m.id,c.phone,m.body,m.delivery_attempts
$$;
