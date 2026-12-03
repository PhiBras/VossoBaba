create extension if not exists "pgcrypto";

create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  cpf text,
  password_hash text,
  google_sub text,
  avatar_url text,
  preferred_position text check (preferred_position in ('Meia-Atacante','Goleiro','Zagueiro / Fixo','Atacante / Pivô')),
  skill_level text not null default 'Intermediário' check (skill_level in ('Iniciante','Intermediário','Avançado')),
  pix_key text,
  terms_accepted_at timestamptz,
  profile_complete boolean not null default false,
  email_verified boolean not null default false,
  phone_verified boolean not null default false,
  notifications_enabled boolean not null default true,
  fair_play_avg numeric(3,2) not null default 5.00,
  fair_play_count integer not null default 0,
  attendance_score numeric(3,2) not null default 5.00,
  engagement_points integer not null default 0,
  games_played integer not null default 0,
  games_confirmed integer not null default 0,
  strikes_total integer not null default 0,
  blocked_until timestamptz,
  delete_requested_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index users_email_uq on users (lower(email)) where deleted_at is null;
create unique index users_cpf_uq on users (cpf) where cpf is not null and deleted_at is null;
create unique index users_google_uq on users (google_sub) where google_sub is not null;
create unique index users_phone_uq on users (phone) where phone is not null and deleted_at is null;
create trigger trg_users_updated before update on users for each row execute function set_updated_at();

create table password_reset_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index prt_user_idx on password_reset_tokens(user_id);

create table venues (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references users(id) on delete set null,
  name text not null,
  neighborhood text not null,
  address text not null,
  city text not null default 'Salvador',
  phone text,
  floor_type text not null check (floor_type in ('sintético','parquet','areia')),
  category text not null check (category in ('pago','cedido')),
  description text,
  amenities text[] not null default '{}',
  maps_url text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  rating_avg numeric(3,2) not null default 0,
  rating_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index venues_search_idx on venues (neighborhood, floor_type, category);
create trigger trg_venues_updated before update on venues for each row execute function set_updated_at();

create table venue_photos (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references venues(id) on delete cascade,
  url text not null,
  sort_order integer not null default 0
);
create index venue_photos_venue_idx on venue_photos(venue_id);

create table venue_slots (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references venues(id) on delete cascade,
  label text not null,
  weekday smallint check (weekday between 0 and 6),
  start_time time,
  end_time time,
  price_cents integer not null default 0 check (price_cents >= 0),
  kind text not null default 'normal' check (kind in ('normal','pico','ocioso')),
  is_active boolean not null default true
);
create index venue_slots_venue_idx on venue_slots(venue_id);

create table matches (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references users(id),
  venue_id uuid references venues(id) on delete set null,
  slot_id uuid references venue_slots(id) on delete set null,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  level text not null default 'Intermediário' check (level in ('Iniciante','Intermediário','Avançado')),
  max_players integer not null default 12 check (max_players between 2 and 30),
  total_cost_cents integer not null default 0 check (total_cost_cents >= 0),
  price_cents integer not null default 0 check (price_cents >= 0),
  goalkeeper_free boolean not null default false,
  needed_positions jsonb not null default '{}',
  privacy text not null default 'aberto' check (privacy in ('aberto','nota_minima','misto_feminino')),
  min_fair_play numeric(3,2) not null default 4.50,
  is_recurring boolean not null default false,
  recurrence_group_id uuid,
  confirm_threshold_pct integer not null default 80,
  status text not null default 'aberto' check (status in ('aberto','confirmado','em_andamento','encerrado','cancelado')),
  cancelled_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index matches_starts_idx on matches (starts_at) where status in ('aberto','confirmado');
create index matches_org_idx on matches (organizer_id);
create trigger trg_matches_updated before update on matches for each row execute function set_updated_at();

create table match_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  user_id uuid not null references users(id),
  position text not null check (position in ('Meia-Atacante','Goleiro','Zagueiro / Fixo','Atacante / Pivô')),
  status text not null default 'pendente_pagamento' check (status in ('pendente_pagamento','confirmado','lista_espera','cancelado','presente','furo')),
  team text check (team in ('verde','preto')),
  checkin_token text unique,
  checked_in_at timestamptz,
  waitlisted_at timestamptz,
  promoted_at timestamptz,
  cancelled_at timestamptz,
  refund_pct integer check (refund_pct in (0,50,100)),
  created_at timestamptz not null default now(),
  unique (match_id, user_id)
);
create index mp_match_idx on match_players(match_id);
create index mp_user_idx on match_players(user_id);

create table payments (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id),
  match_player_id uuid not null references match_players(id) on delete cascade,
  payer_id uuid not null references users(id),
  amount_cents integer not null check (amount_cents >= 0),
  method text not null default 'pix' check (method in ('pix','card')),
  provider text not null default 'mercadopago',
  provider_payment_id text unique,
  external_reference text unique,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled','expired','refunded')),
  escrow_status text not null default 'none' check (escrow_status in ('none','held','released','refunded','partially_refunded')),
  pix_qr_code text,
  pix_qr_base64 text,
  pix_expires_at timestamptz,
  refunded_cents integer not null default 0,
  released_at timestamptz,
  raw_provider_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_match_idx on payments(match_id);
create index payments_payer_idx on payments(payer_id);
create trigger trg_payments_updated before update on payments for each row execute function set_updated_at();

create table escrow_ledger (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references payments(id) on delete cascade,
  match_id uuid not null references matches(id),
  entry_type text not null check (entry_type in ('hold','release','refund')),
  amount_cents integer not null,
  to_user_id uuid references users(id),
  note text,
  created_at timestamptz not null default now()
);
create index ledger_match_idx on escrow_ledger(match_id);

create table webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_key text not null,
  payload jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_key)
);

create table player_ratings (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  rater_id uuid not null references users(id),
  rated_user_id uuid not null references users(id),
  stars smallint not null check (stars between 1 and 5),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (match_id, rater_id, rated_user_id),
  check (rater_id <> rated_user_id)
);
create index ratings_rated_idx on player_ratings(rated_user_id);

create table venue_reviews (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  venue_id uuid not null references venues(id) on delete cascade,
  user_id uuid not null references users(id),
  condition text not null check (condition in ('perfeita','grama_desgastada','iluminacao_fraca')),
  created_at timestamptz not null default now(),
  unique (match_id, user_id)
);

create table strikes (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  user_id uuid not null references users(id),
  reported_by uuid references users(id),
  source text not null check (source in ('auto','organizador','jogador')),
  penalty numeric(2,1) not null default 1.0,
  created_at timestamptz not null default now(),
  unique (match_id, user_id)
);
create index strikes_user_idx on strikes(user_id, created_at);

create table match_highlights (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  voter_id uuid not null references users(id),
  nominee_id uuid not null references users(id),
  category text not null,
  created_at timestamptz not null default now(),
  unique (match_id, voter_id, category)
);

create table user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  code text not null,
  level integer not null default 1,
  earned_at timestamptz not null default now(),
  unique (user_id, code)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  message text not null,
  icon text not null default 'bell',
  data jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notif_user_idx on notifications(user_id, is_read, created_at desc);
