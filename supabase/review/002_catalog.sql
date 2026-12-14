-- Review candidate for an isolated evaluation after 001. Never auto-apply.
begin;
create table mdln.catalog_map (
  product_key text primary key,
  source text not null,
  external_ref text not null,
  service text not null,
  country text not null check (country ~ '^[A-Z]{2}$'),
  enabled boolean not null default false,
  unique (source, external_ref)
);
create table mdln.price_versions (
  id bigint generated always as identity primary key,
  product_key text not null references mdln.catalog_map,
  rate_id bigint not null references mdln.rates,
  cost_usd numeric(18,4) not null check (cost_usd > 0),
  sale_usd numeric(18,4) not null check (sale_usd > 0),
  irr bigint not null check (irr > 0),
  rule_key text not null,
  created_at timestamptz not null default now(),
  actor text not null default session_user
);
create index mdln_price_timeline on mdln.price_versions(product_key, created_at desc);
alter table mdln.catalog_map enable row level security;
alter table mdln.price_versions enable row level security;
revoke all on mdln.catalog_map, mdln.price_versions from public;
commit;
