alter table users enable row level security;
alter table password_reset_tokens enable row level security;
alter table venues enable row level security;
alter table venue_photos enable row level security;
alter table venue_slots enable row level security;
alter table matches enable row level security;
alter table match_players enable row level security;
alter table payments enable row level security;
alter table escrow_ledger enable row level security;
alter table webhook_events enable row level security;
alter table player_ratings enable row level security;
alter table venue_reviews enable row level security;
alter table strikes enable row level security;
alter table match_highlights enable row level security;
alter table user_badges enable row level security;
alter table notifications enable row level security;

insert into storage.buckets (id, name, public)
values ('avatars','avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('venues','venues', true)
on conflict (id) do nothing;

create policy "leitura publica avatars" on storage.objects
for select using (bucket_id = 'avatars');

create policy "leitura publica venues" on storage.objects
for select using (bucket_id = 'venues');
