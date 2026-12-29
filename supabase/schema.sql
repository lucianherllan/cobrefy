create extension if not exists pgcrypto;
create table if not exists public.empresas(
 id uuid primary key references auth.users(id) on delete cascade,
 nome text not null, responsavel text, celular_pix text not null, email text,
 criado_em timestamptz default now());
create table if not exists public.cobrancas(
 id uuid primary key default gen_random_uuid(),
 empresa_id uuid not null references public.empresas(id) on delete cascade,
 cliente_nome text not null, cliente_celular text, cliente_email text,
 descricao text, valor_centavos bigint not null, vencimento date not null,
 status text not null default 'pendente', canais jsonb default '{"email":true,"sms":true}',
 mp_preference_id text, mp_payment_id text, link_pagamento text,
 criado_em timestamptz default now(), pago_em timestamptz);
create table if not exists public.integracoes_mercadopago(
 empresa_id uuid primary key references public.empresas(id) on delete cascade,
 mp_user_id text, access_token text not null, refresh_token text,
 expira_em timestamptz, atualizado_em timestamptz default now());
create table if not exists public.envios(
 id uuid primary key default gen_random_uuid(),
 cobranca_id uuid references public.cobrancas(id) on delete cascade,
 canal text check(canal in ('email','sms')), destino text, mensagem text,
 status text, provedor_id text, erro text, criado_em timestamptz default now());
alter table public.empresas enable row level security;
alter table public.cobrancas enable row level security;
alter table public.integracoes_mercadopago enable row level security;
alter table public.envios enable row level security;
create policy "empresa propria" on public.empresas for all using(auth.uid()=id) with check(auth.uid()=id);
create policy "cobrancas da empresa" on public.cobrancas for all using(auth.uid()=empresa_id) with check(auth.uid()=empresa_id);
-- integracoes e envios: somente service_role (backend), sem policy publica
