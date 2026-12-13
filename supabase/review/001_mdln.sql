-- Review against MidLine before promotion. No API grants.
begin;
create schema mdln;
revoke all on schema mdln from public;
create table mdln.profiles(id uuid primary key, created_at timestamptz not null default now());
create table mdln.wallets(owner_id uuid primary key references mdln.profiles, balance bigint not null default 0 check(balance>=0));
create table mdln.ledger(
 operation uuid primary key, owner_id uuid not null references mdln.wallets,
 delta bigint not null check(delta<>0), reason text not null check(length(reason)>0),
 actor text not null default session_user, created_at timestamptz not null default now()
);
create index ledger_history on mdln.ledger(owner_id,created_at desc);
create table mdln.rates(id bigint generated always as identity primary key, irr bigint not null check(irr>0), source text not null, created_at timestamptz default now());
create table mdln.quotes(id uuid primary key,owner_id uuid not null references mdln.wallets,product text not null,
 rate_id bigint not null references mdln.rates, price bigint not null check(price>0), expires timestamptz not null);
create table mdln.orders(quote_id uuid primary key references mdln.quotes, created_at timestamptz not null default now(),
 status text not null default 'pending' check(status in ('pending','confirmed','cancelled','refunded')));
create index quote_owner on mdln.quotes(owner_id,expires);
create function mdln.post(op uuid,account uuid,amount bigint,memo text) returns void language plpgsql security invoker set search_path='' as $$
begin
 insert into mdln.ledger(operation,owner_id,delta,reason) values(op,account,amount,memo) on conflict(operation) do nothing;
 if found then
 update mdln.wallets set balance=balance+amount where owner_id=account;
 elsif not exists(select from mdln.ledger where operation=op and owner_id=account and delta=amount and reason=memo) then
 raise exception 'operation mismatch';
 end if;
end $$;
create function mdln.reserve(q uuid,account uuid) returns void language plpgsql security invoker set search_path='' as $$
declare item mdln.quotes;
begin
 select * into strict item from mdln.quotes where id=q and owner_id=account for update;
 if exists(select from mdln.orders where quote_id=q) then return; end if;
 if item.expires<=clock_timestamp() then raise exception 'expired'; end if;
 perform mdln.post(q,account,-item.price,'reserve');
 insert into mdln.orders(quote_id) values(q);
end $$;
revoke execute on all functions in schema mdln from public;
alter table mdln.profiles enable row level security;
alter table mdln.wallets enable row level security;
alter table mdln.ledger enable row level security;
alter table mdln.rates enable row level security;
alter table mdln.quotes enable row level security;
alter table mdln.orders enable row level security;
commit;
