-- Fubrio admin upgrade: Gmail inbox, threads, attachments, newsletter, alerts, audit log.
-- Run after supabase/schema.sql on a fresh project.

create extension if not exists pgcrypto;
create extension if not exists pg_net;
create extension if not exists pg_cron;

-- 1. Email inbox columns
alter table public.emails add column if not exists labels jsonb not null default '[]'::jsonb;
alter table public.emails add column if not exists archived boolean not null default false;
alter table public.emails add column if not exists thread_id text;
create index if not exists emails_thread_id_idx on public.emails(thread_id);
create index if not exists emails_provider_id_idx on public.emails(provider_id);

-- 2. Inquiry reply tracking
alter table public.inquiries add column if not exists replied_at timestamptz;

-- 3. Newsletter subscribers
alter table public.subscribers add column if not exists unsubscribe_token uuid not null default gen_random_uuid();
alter table public.subscribers add column if not exists unsubscribed_at timestamptz;
create index if not exists subscribers_token_idx on public.subscribers(unsubscribe_token);

-- 4. Newsletters
create table if not exists public.newsletters (
  id uuid primary key default gen_random_uuid(),
  subject text not null default '',
  preview_text text not null default '',
  content text not null default '',
  status text not null default 'draft' check (status in ('draft', 'sent')),
  recipients_count integer not null default 0,
  failed_count integer not null default 0,
  sent_at timestamptz,
  created_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.newsletters enable row level security;
grant select, insert, update, delete on public.newsletters to authenticated;

drop policy if exists "admin_all_newsletters" on public.newsletters;
create policy "admin_all_newsletters" on public.newsletters for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists "staff_read_newsletters" on public.newsletters;
create policy "staff_read_newsletters" on public.newsletters for select to authenticated using (staff_can('newsletters', 'view') or staff_can('newsletters', 'send'));
drop policy if exists "staff_insert_newsletters" on public.newsletters;
create policy "staff_insert_newsletters" on public.newsletters for insert to authenticated with check (staff_can('newsletters', 'create'));
drop policy if exists "staff_update_newsletters" on public.newsletters;
create policy "staff_update_newsletters" on public.newsletters for update to authenticated using (staff_can('newsletters', 'edit')) with check (staff_can('newsletters', 'edit'));
drop policy if exists "staff_delete_newsletters" on public.newsletters;
create policy "staff_delete_newsletters" on public.newsletters for delete to authenticated using (staff_can('newsletters', 'delete'));

-- 5. Audit log
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor_email text not null default 'system',
  action text not null,
  table_name text not null,
  row_id text not null default '',
  summary text not null default '',
  details jsonb not null default '{}'::jsonb
);
create index if not exists audit_log_created_idx on public.audit_log(created_at desc);
alter table public.audit_log enable row level security;
grant select on public.audit_log to authenticated;
drop policy if exists "read_audit_log" on public.audit_log;
create policy "read_audit_log" on public.audit_log for select to authenticated using (is_admin() or staff_can('audit', 'view'));

-- 6. Attachment storage bucket (private; the API serves files with the service key)
insert into storage.buckets (id, name, public) values ('attachments', 'attachments', false) on conflict (id) do nothing;

-- 7. Audit trigger
create or replace function public.audit_row_change() returns trigger
language plpgsql security definer set search_path = public as $fn$
declare
  actor text;
  rid text;
  changed text[];
  summary text;
  payload jsonb;
begin
  actor := lower(coalesce(
    nullif(auth.jwt() ->> 'email', ''),
    nullif(current_setting('request.headers', true)::jsonb ->> 'x-actor-email', ''),
    'system'
  ));
  if tg_op = 'DELETE' then payload := to_jsonb(old); else payload := to_jsonb(new); end if;
  rid := coalesce(payload->>'id', payload->>'key', '');
  if tg_op = 'UPDATE' then
    select array_agg(n.key order by n.key) into changed
    from jsonb_each(to_jsonb(new)) n
    where n.value is distinct from (to_jsonb(old) -> n.key);
    if tg_table_name = 'emails' then
      if changed is null or changed <@ array['read', 'starred', 'labels', 'archived', 'folder'] then
        return new;
      end if;
      payload := jsonb_build_object('subject', payload->>'subject', 'from_email', payload->>'from_email', 'to_emails', payload->'to_emails', 'direction', payload->>'direction', 'folder', payload->>'folder');
    elsif tg_table_name = 'subscribers' then
      payload := jsonb_build_object('email', payload->>'email', 'unsubscribed_at', payload->'unsubscribed_at');
    end if;
    if changed is null or cardinality(changed) = 0 then return new; end if;
    summary := 'Updated ' || tg_table_name || ' ' || rid || ': ' || array_to_string(changed, ', ');
  elsif tg_op = 'INSERT' then
    if tg_table_name = 'emails' then
      payload := jsonb_build_object('subject', payload->>'subject', 'from_email', payload->>'from_email', 'to_emails', payload->'to_emails', 'direction', payload->>'direction');
    elsif tg_table_name = 'subscribers' then
      payload := jsonb_build_object('email', payload->>'email');
    end if;
    summary := 'Created ' || tg_table_name || ' ' || rid;
  else
    if tg_table_name = 'emails' then
      payload := jsonb_build_object('subject', payload->>'subject', 'from_email', payload->>'from_email', 'to_emails', payload->'to_emails', 'direction', payload->>'direction');
    elsif tg_table_name = 'subscribers' then
      payload := jsonb_build_object('email', payload->>'email');
    end if;
    summary := 'Deleted ' || tg_table_name || ' ' || rid;
  end if;
  insert into public.audit_log(actor_email, action, table_name, row_id, summary, details)
  values (actor, lower(tg_op), tg_table_name, left(rid, 200), left(summary, 500), jsonb_build_object('row', payload));
  return coalesce(new, old);
exception when others then
  return coalesce(new, old);
end;
$fn$;

drop trigger if exists audit_posts on public.posts;
create trigger audit_posts after insert or update or delete on public.posts for each row execute function public.audit_row_change();
drop trigger if exists audit_products on public.products;
create trigger audit_products after insert or update or delete on public.products for each row execute function public.audit_row_change();
drop trigger if exists audit_services on public.services;
create trigger audit_services after insert or update or delete on public.services for each row execute function public.audit_row_change();
drop trigger if exists audit_team on public.team_members;
create trigger audit_team after insert or update or delete on public.team_members for each row execute function public.audit_row_change();
drop trigger if exists audit_inquiries on public.inquiries;
create trigger audit_inquiries after insert or update or delete on public.inquiries for each row execute function public.audit_row_change();
drop trigger if exists audit_subscribers on public.subscribers;
create trigger audit_subscribers after insert or update or delete on public.subscribers for each row execute function public.audit_row_change();
drop trigger if exists audit_emails on public.emails;
create trigger audit_emails after insert or update or delete on public.emails for each row execute function public.audit_row_change();
drop trigger if exists audit_staff on public.staff;
create trigger audit_staff after insert or update or delete on public.staff for each row execute function public.audit_row_change();
drop trigger if exists audit_newsletters on public.newsletters;
create trigger audit_newsletters after insert or update or delete on public.newsletters for each row execute function public.audit_row_change();

-- 8. Alert trigger: posts new inquiries, subscribers and received mail to /api/notify
create or replace function public.notify_row_change() returns trigger
language plpgsql security definer set search_path = public, net as $fn$
declare secret text;
begin
  if tg_table_name = 'emails' and coalesce(to_jsonb(new)->>'direction', '') <> 'in' then
    return new;
  end if;
  select value into secret from public.internal_config where key = 'webhook_secret';
  perform net.http_post(
    url := 'https://fubrio.in/api/notify',
    body := jsonb_build_object('type', tg_table_name, 'data', to_jsonb(new)),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-internal-secret', coalesce(secret, '')),
    timeout_milliseconds := 10000
  );
  return new;
exception when others then
  return new;
end;
$fn$;

drop trigger if exists notify_inquiries on public.inquiries;
create trigger notify_inquiries after insert on public.inquiries for each row execute function public.notify_row_change();
drop trigger if exists notify_subscribers on public.subscribers;
create trigger notify_subscribers after insert on public.subscribers for each row execute function public.notify_row_change();
drop trigger if exists notify_emails on public.emails;
create trigger notify_emails after insert on public.emails for each row execute function public.notify_row_change();

-- 9. Check the Gmail inbox every 2 minutes (the API skips this when Gmail is not connected)
select cron.schedule('fubrio-gmail-sync', '*/2 * * * *', $job$
  select net.http_post(
    url := 'https://fubrio.in/api/gmail/sync',
    body := '{}'::jsonb,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-internal-secret', coalesce((select value from public.internal_config where key = 'webhook_secret'), '')
    ),
    timeout_milliseconds := 20000
  )
$job$);

-- 10. Internal trigger function for automatic order confirmation (same as before)
create or replace function public.send_inquiry_confirmation() returns trigger
language plpgsql security definer set search_path = public, net as $fn$
declare secret text;
begin
  select value into secret from public.internal_config where key = 'webhook_secret';
  perform net.http_post(
    url := 'https://fubrio.in/api/email/confirm',
    body := jsonb_build_object('ref', NEW.ref, 'id', NEW.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-internal-secret', coalesce(secret, '')),
    timeout_milliseconds := 10000
  );
  return NEW;
exception when others then
  return NEW;
end;
$fn$;

drop trigger if exists inquiries_send_confirmation on public.inquiries;
create trigger inquiries_send_confirmation after insert on public.inquiries for each row execute function public.send_inquiry_confirmation();

-- 11. Subscriber insert grant stays the same; unsubscribe is handled by the API with the service key.
notify pgrst, 'reload schema';
