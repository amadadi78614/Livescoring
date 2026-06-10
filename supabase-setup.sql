-- =====================================================================
-- OPTION A: ALREADY RAN THE ORIGINAL SCRIPT? Run only this migration.
-- =====================================================================

alter table public.matches add column if not exists start_time text not null default '18:00';

-- Match result fields (winner + manually-entered league points)
alter table public.matches add column if not exists winner text; -- 'team1' | 'team2' | null
alter table public.matches add column if not exists league_points1 int not null default 0;
alter table public.matches add column if not exists league_points2 int not null default 0;
alter table public.matches add column if not exists status text not null default 'live'; -- 'live' | 'completed'

update public.matches set start_time = '18:00';

insert into public.matches (venue, matchup, division, court, team1, team2, start_time) values
-- Play 360: 19:15
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P1', 1, 'Jojo / Joseph', 'Pax / Barderhorst', '19:15'),
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P3', 2, 'Tahir / Stefan', 'Warren / Aadil', '19:15'),
-- Play 360: 20:30
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P1', 1, 'Ahmed / Adil', 'Justin / Suhayl', '20:30'),
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P2', 2, 'Diego / Duran', 'Adil / Soyab', '20:30'),
-- Padel 24: 19:15
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P1', 1, 'Donovan / Ryan', 'Ahmed / Faheem', '19:15'),
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P3', 2, 'Anas / Kobus', 'Jacque / Reino', '19:15'),
-- Padel 24: 20:30
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P1', 1, 'Patrick / Hoffies', 'Uwaiz / Yusuf', '20:30'),
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P2', 2, 'Ettiene / Frik', 'Warno / Morne', '20:30');

-- =====================================================================
-- OPTION B: FRESH PROJECT (haven't run anything yet)? Run this instead.
-- =====================================================================
/*
create table public.matches (
  id bigint generated always as identity primary key,
  venue text not null,
  matchup text not null,
  division text not null,
  court int not null,
  start_time text not null default '18:00',
  team1 text not null,
  team2 text not null,
  sets1 int not null default 0,
  sets2 int not null default 0,
  games1 int not null default 0,
  games2 int not null default 0,
  points1 text not null default '0',
  points2 text not null default '0',
  updated_at timestamptz not null default now()
);

alter table public.matches replica identity full;
alter publication supabase_realtime add table public.matches;

alter table public.matches enable row level security;
create policy "public read" on public.matches for select using (true);
create policy "public update" on public.matches for update using (true) with check (true);

insert into public.matches (venue, matchup, division, court, team1, team2, start_time) values
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P2', 1, 'Momo / Bevan', 'Naeem / Alfaiz', '18:00'),
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P3', 2, 'Shaffique / Suhail', 'Imtiaz / Majid', '18:00'),
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P1', 1, 'Jojo / Joseph', 'Pax / Barderhorst', '19:15'),
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P3', 2, 'Tahir / Stefan', 'Warren / Aadil', '19:15'),
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P1', 1, 'Ahmed / Adil', 'Justin / Suhayl', '20:30'),
('Play 360', 'Globo Boomerangs vs Sahara Lions', 'P2', 2, 'Diego / Duran', 'Adil / Soyab', '20:30'),
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P2', 1, 'Felix / Luqman', 'Rayaan / Boms', '18:00'),
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P3', 2, 'Gerco / Prashil', 'Mangera / Jude', '18:00'),
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P1', 1, 'Donovan / Ryan', 'Ahmed / Faheem', '19:15'),
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P3', 2, 'Anas / Kobus', 'Jacque / Reino', '19:15'),
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P1', 1, 'Patrick / Hoffies', 'Uwaiz / Yusuf', '20:30'),
('Padel 24', 'Avalanche Aces vs Desert Falcons', 'P2', 2, 'Ettiene / Frik', 'Warno / Morne', '20:30');
*/
