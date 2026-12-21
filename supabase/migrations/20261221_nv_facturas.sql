-- Navas Visual | Facturas. Ejecutar una sola vez en el proyecto Supabase existente.
-- No contiene datos privados. Todo el acceso se hace desde la API autenticada de Navas Visual.
begin;

create table if not exists public.nv_invoice_settings (
  id smallint primary key check (id = 1),
  next_number integer not null check (next_number >= 86) default 86,
  issuer jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.nv_invoice_settings(id) values(1) on conflict (id) do nothing;

create table if not exists public.nv_invoices (
  number integer primary key check (number > 0),
  request_id uuid not null unique,
  created_at timestamptz not null default now(),
  issued_on date not null,
  currency text not null check(currency in ('EUR','USD','VES')),
  client_name text not null,
  title text not null,
  payload jsonb not null,
  subtotal_cents bigint not null check(subtotal_cents > 0),
  tax_cents bigint not null default 0 check(tax_cents >= 0),
  total_cents bigint generated always as (subtotal_cents + tax_cents) stored,
  paid_cents bigint not null default 0 check(paid_cents >= 0 and paid_cents <= subtotal_cents + tax_cents),
  pdf_original text check (pdf_original is null or length(pdf_original) <= 2800000),
  legacy boolean not null default false,
  void_at timestamptz,
  void_reason text,
  check((legacy and number <= 85) or (not legacy and number >= 86))
);
create index if not exists nv_invoices_date on public.nv_invoices(issued_on desc);
create table if not exists public.nv_invoice_payments (
  id uuid primary key,
  invoice_number integer not null references public.nv_invoices(number),
  amount_cents bigint not null check(amount_cents > 0),
  paid_on date not null,
  method text not null,
  reference text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists nv_invoice_payments_number on public.nv_invoice_payments(invoice_number);
create table if not exists public.nv_invoice_emails (
  id uuid primary key,
  invoice_number integer not null references public.nv_invoices(number),
  recipient text not null,
  status text not null check(status in ('sending','sent','failed')),
  provider_id text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists nv_invoice_emails_number on public.nv_invoice_emails(invoice_number,created_at desc);

alter table public.nv_invoice_settings enable row level security;
alter table public.nv_invoices enable row level security;
alter table public.nv_invoice_payments enable row level security;
alter table public.nv_invoice_emails enable row level security;
revoke all on public.nv_invoice_settings, public.nv_invoices, public.nv_invoice_payments, public.nv_invoice_emails from public, anon, authenticated;
grant select, insert, update on public.nv_invoice_settings, public.nv_invoices, public.nv_invoice_payments, public.nv_invoice_emails to service_role;

-- La asignación y el registro ocurren en una única transacción. No se reutilizan números.
create or replace function public.nv_invoice_issue(
  p_request uuid, p_payload jsonb, p_legacy_number integer default null, p_pdf_original text default null
) returns public.nv_invoices
language plpgsql set search_path = '' as $$
declare n integer; r public.nv_invoices; cfg public.nv_invoice_settings;
begin
  select * into cfg from public.nv_invoice_settings where id=1 for update;
  select * into r from public.nv_invoices where request_id=p_request;
  if found then
    if r.payload <> p_payload or r.legacy <> (p_legacy_number is not null) or (p_legacy_number is not null and r.number <> p_legacy_number) then
      raise exception 'idempotency_mismatch' using errcode='22023';
    end if;
    return r;
  end if;
  if p_legacy_number is not null then
    if p_legacy_number < 1 or p_legacy_number > 85 or p_pdf_original is null then
      raise exception 'invalid_legacy' using errcode='22023';
    end if;
    n := p_legacy_number;
  else
    n := cfg.next_number;
    if p_pdf_original is not null then raise exception 'invalid_pdf' using errcode='22023'; end if;
    update public.nv_invoice_settings set next_number=n+1,updated_at=now() where id=1;
  end if;
  insert into public.nv_invoices(number,request_id,issued_on,currency,client_name,title,payload,subtotal_cents,tax_cents,pdf_original,legacy)
  values(n,p_request,(p_payload->>'issued_on')::date,p_payload->>'currency',
    p_payload->'client'->>'name',p_payload->'items'->0->>'name',p_payload,
    (p_payload->>'subtotal_cents')::bigint,(p_payload->>'tax_cents')::bigint,p_pdf_original,p_legacy_number is not null)
  returning * into r;
  return r;
end; $$;

create or replace function public.nv_invoice_add_payment(
  p_id uuid, p_number integer, p_amount bigint, p_date date, p_method text, p_reference text
) returns public.nv_invoices
language plpgsql set search_path = '' as $$
declare r public.nv_invoices; prior public.nv_invoice_payments;
begin
  select * into r from public.nv_invoices where number=p_number for update;
  if not found then raise exception 'not_found' using errcode='22023'; end if;
  select * into prior from public.nv_invoice_payments where id=p_id;
  if found then
    if prior.invoice_number<>p_number or prior.amount_cents<>p_amount or prior.paid_on<>p_date or prior.method<>p_method or prior.reference<>p_reference then
      raise exception 'idempotency_mismatch' using errcode='22023';
    end if;
    return r;
  end if;
  if r.void_at is not null or p_amount<=0 or p_amount>r.total_cents-r.paid_cents then
    raise exception 'invalid_payment' using errcode='22023';
  end if;
  insert into public.nv_invoice_payments(id,invoice_number,amount_cents,paid_on,method,reference)
    values(p_id,p_number,p_amount,p_date,p_method,p_reference);
  update public.nv_invoices set paid_cents=paid_cents+p_amount where number=p_number returning * into r;
  return r;
end; $$;

create or replace function public.nv_invoice_void(p_number integer,p_reason text)
returns public.nv_invoices language plpgsql set search_path = '' as $$
declare r public.nv_invoices;
begin
  select * into r from public.nv_invoices where number=p_number for update;
  if not found then raise exception 'not_found' using errcode='22023'; end if;
  if r.void_at is not null then return r; end if;
  if r.paid_cents>0 or length(trim(p_reason))<3 then raise exception 'cannot_void' using errcode='22023'; end if;
  update public.nv_invoices set void_at=now(),void_reason=p_reason where number=p_number returning * into r;
  return r;
end; $$;

create or replace function public.nv_invoice_list(p_search text default '',p_status text default 'all',p_offset integer default 0)
returns jsonb language sql stable set search_path = '' as $$
  with matched as (
    select number,created_at,issued_on,currency,client_name,title,subtotal_cents,tax_cents,total_cents,paid_cents,void_at,legacy
    from public.nv_invoices
    where (p_search='' or number::text like '%'||p_search||'%' or client_name ilike '%'||p_search||'%' or title ilike '%'||p_search||'%')
      and (p_status='all' or (p_status='void' and void_at is not null)
      or (void_at is null and ((p_status='pending' and paid_cents=0) or (p_status='partial' and paid_cents>0 and paid_cents<total_cents) or (p_status='paid' and paid_cents=total_cents))))
  )
  select jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(r) order by r.number desc) from (select * from matched order by number desc limit 25 offset greatest(0,p_offset)) r),'[]'::jsonb),
    'count',(select count(*) from matched));
$$;

create or replace function public.nv_invoice_summary()
returns jsonb language sql stable set search_path = '' as $$
 select coalesce(jsonb_agg(to_jsonb(s) order by s.currency),'[]'::jsonb) from (
   select currency,count(*) as count,sum(total_cents) as total_cents,sum(paid_cents) as paid_cents,sum(total_cents-paid_cents) as pending_cents
   from public.nv_invoices where void_at is null group by currency
 ) s;
$$;

create or replace function public.nv_invoice_clients()
returns jsonb language sql stable set search_path = '' as $$
 select coalesce(jsonb_agg(c.client),'[]'::jsonb) from (
    select distinct on (lower(client_name)) payload->'client' as client
    from public.nv_invoices order by lower(client_name), number desc limit 200
 ) c;
$$;

-- Registro previo y bloqueo por factura para que no se duplique un envío ante un doble clic.
create or replace function public.nv_invoice_claim_email(p_id uuid,p_number integer,p_recipient text)
returns jsonb language plpgsql set search_path = '' as $$
declare r public.nv_invoices; e public.nv_invoice_emails;
begin
 select * into r from public.nv_invoices where number=p_number for update;
 if not found then raise exception 'not_found' using errcode='22023'; end if;
 if r.void_at is not null then raise exception 'cannot_send' using errcode='22023'; end if;
 select * into e from public.nv_invoice_emails where id=p_id;
 if found then
   if e.invoice_number<>p_number or e.recipient<>p_recipient then raise exception 'idempotency_mismatch' using errcode='22023'; end if;
   return jsonb_build_object('claimed',false,'status',e.status);
 end if;
 if (select count(*) from public.nv_invoice_emails where invoice_number=p_number and created_at>now()-interval '1 hour')>=8 then
   raise exception 'email_limit' using errcode='22023';
 end if;
 insert into public.nv_invoice_emails(id,invoice_number,recipient,status) values(p_id,p_number,p_recipient,'sending');
 return jsonb_build_object('claimed',true,'status','sending');
end; $$;

revoke all on function public.nv_invoice_issue(uuid,jsonb,integer,text),
 public.nv_invoice_add_payment(uuid,integer,bigint,date,text,text), public.nv_invoice_void(integer,text),
 public.nv_invoice_list(text,text,integer),public.nv_invoice_summary(),public.nv_invoice_clients(),
 public.nv_invoice_claim_email(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.nv_invoice_issue(uuid,jsonb,integer,text),
 public.nv_invoice_add_payment(uuid,integer,bigint,date,text,text),public.nv_invoice_void(integer,text),
 public.nv_invoice_list(text,text,integer),public.nv_invoice_summary(),public.nv_invoice_clients(),
 public.nv_invoice_claim_email(uuid,integer,text) to service_role;

commit;
notify pgrst,'reload schema';
