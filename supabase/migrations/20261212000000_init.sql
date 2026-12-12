-- Crtick: initial schema.
-- Accounts come from Supabase Auth (auth.users). Everything a person owns hangs off profiles.id
-- and is protected by row level security: you write only your own rows.

-- ---------------------------------------------------------------------------
-- Profiles and onboarding
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Chosen during onboarding, so it starts empty.
  username text,
  display_name text check (display_name is null or char_length(display_name) between 1 and 50),
  avatar_url text,
  home_city text check (home_city is null or char_length(home_city) <= 80),
  favorite_cuisines text[] not null default '{}',
  -- Null until the person finishes onboarding; the app routes on it.
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  constraint username_format check (username is null or username ~ '^[a-z0-9_]{3,20}$')
);
create unique index profiles_username_key on public.profiles (username);

-- Every new account gets a profile row straight away.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Food styles and their default rubrics (reference data, read-only to users)
-- ---------------------------------------------------------------------------

create table public.cuisines (
  key text primary key check (key ~ '^[a-z_]+$'),
  label text not null,
  tile text not null,
  sort smallint not null
);

create table public.default_criteria (
  cuisine text not null references public.cuisines (key) on delete cascade,
  criterion_id text not null check (criterion_id ~ '^[a-z0-9_-]{1,40}$'),
  label text not null,
  hint text not null default '',
  weight smallint not null default 1 check (weight between 1 and 3),
  position smallint not null,
  primary key (cuisine, criterion_id),
  unique (cuisine, position)
);

alter table public.profiles
  add constraint favorite_cuisines_size check (cardinality(favorite_cuisines) <= 9);

-- A rubric is a JSON array of {id, label, hint, weight}. Checked here so bad data can't get in.
create function public.valid_criteria(c jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(c) = 'array'
     and jsonb_array_length(c) between 1 and 15
     and not exists (
       select 1 from jsonb_array_elements(c) e
       where jsonb_typeof(e) <> 'object'
          or coalesce(e ->> 'id', '') !~ '^[a-z0-9_-]{1,40}$'
          or char_length(coalesce(e ->> 'label', '')) not between 1 and 40
          or char_length(coalesce(e ->> 'hint', '')) > 80
          or jsonb_typeof(e -> 'weight') <> 'number'
          or (e ->> 'weight') not in ('1', '2', '3')
     )
     and (select count(distinct e ->> 'id') from jsonb_array_elements(c) e) = jsonb_array_length(c);
$$;

-- A person's edited rubric for one food style. No row means "use the default";
-- "Reset to default" deletes the row.
create table public.user_rubrics (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  cuisine text not null references public.cuisines (key),
  criteria jsonb not null check (public.valid_criteria(criteria)),
  updated_at timestamptz not null default now(),
  primary key (user_id, cuisine)
);

-- ---------------------------------------------------------------------------
-- Restaurants
-- ---------------------------------------------------------------------------

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  -- Stable short id used by the app's routes, e.g. "lilia".
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  name text not null check (char_length(name) between 1 and 120),
  cuisine text not null references public.cuisines (key),
  -- Shown instead of the cuisine name, e.g. "Deli".
  cuisine_label text check (cuisine_label is null or char_length(cuisine_label) <= 40),
  neighborhood text,
  city text,
  address text,
  price text check (price in ('$', '$$', '$$$', '$$$$')),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  -- Where the place came from: seed data, a places provider, or added by a person.
  source text not null default 'user' check (source in ('seed', 'google', 'user')),
  source_place_id text,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (source, source_place_id)
);
create index restaurants_cuisine_idx on public.restaurants (cuisine);
create index restaurants_name_idx on public.restaurants (lower(name) text_pattern_ops);

-- ---------------------------------------------------------------------------
-- Ratings, the ranked list, head-to-head comparisons, want to go
-- ---------------------------------------------------------------------------

-- One rating per person per place; rating again replaces it.
-- `criteria` is a copy of the rubric used, so the score and the feed's labels
-- stay right after the person edits their rubric later.
create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  criteria jsonb not null check (public.valid_criteria(criteria)),
  -- {criterion_id: 1..10}
  scores jsonb not null check (jsonb_typeof(scores) = 'object'),
  -- Weighted average on 1–10, computed by the trigger below.
  overall numeric(3, 1),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, restaurant_id)
);
create index ratings_restaurant_idx on public.ratings (restaurant_id);
create index ratings_user_created_idx on public.ratings (user_id, created_at desc);

create function public.ratings_compute() returns trigger
language plpgsql set search_path = '' as $$
declare
  total numeric := 0;
  weights numeric := 0;
  cr jsonb;
  v jsonb;
begin
  -- Only scores for criteria in the rubric, each a whole number 1..10.
  if exists (
    select 1 from jsonb_each(new.scores) s
    where jsonb_typeof(s.value) <> 'number'
       or (s.value)::text::numeric not between 1 and 10
       or (s.value)::text::numeric <> round((s.value)::text::numeric)
       or not exists (select 1 from jsonb_array_elements(new.criteria) c where c ->> 'id' = s.key)
  ) then
    raise exception 'scores must be whole numbers 1-10 for criteria in the rubric'
      using errcode = '22023';
  end if;

  for cr in select * from jsonb_array_elements(new.criteria) loop
    v := new.scores -> (cr ->> 'id');
    if v is not null then
      total := total + (v::text::numeric) * (cr ->> 'weight')::numeric;
      weights := weights + (cr ->> 'weight')::numeric;
    end if;
  end loop;
  if weights = 0 then
    raise exception 'score at least one criterion' using errcode = '22023';
  end if;
  new.overall := round(total / weights, 1);
  new.updated_at := now();
  return new;
end;
$$;
create trigger ratings_compute before insert or update of criteria, scores on public.ratings
  for each row execute function public.ratings_compute();

-- Your personal ranked list, best first. position is 1-based and has no gaps.
-- Change it only through insert_ranked / remove_ranked so positions stay consistent.
create table public.ranked_entries (
  user_id uuid not null references public.profiles (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  position integer not null check (position >= 1),
  score numeric(3, 1) not null check (score between 0 and 10),
  created_at timestamptz not null default now(),
  primary key (user_id, restaurant_id),
  constraint ranked_entries_position_key unique (user_id, position) deferrable initially deferred
);
create index ranked_entries_restaurant_idx on public.ranked_entries (restaurant_id);

-- Each head-to-head answer, kept so rankings can be explained or rebuilt later.
create table public.comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  other_restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  preferred_restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (restaurant_id <> other_restaurant_id),
  check (preferred_restaurant_id in (restaurant_id, other_restaurant_id))
);
create index comparisons_user_idx on public.comparisons (user_id, created_at desc);

create table public.want_to_go (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

-- ---------------------------------------------------------------------------
-- Friends
-- ---------------------------------------------------------------------------

create table public.follows (
  follower_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee_idx on public.follows (followee_id);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.cuisines enable row level security;
alter table public.default_criteria enable row level security;
alter table public.user_rubrics enable row level security;
alter table public.restaurants enable row level security;
alter table public.ratings enable row level security;
alter table public.ranked_entries enable row level security;
alter table public.comparisons enable row level security;
alter table public.want_to_go enable row level security;
alter table public.follows enable row level security;

-- Signed-out visitors get nothing; the app needs an account.
revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;

-- Profiles: anyone signed in can see profiles; you edit only your own, and only these columns.
grant select on public.profiles to authenticated;
grant update (username, display_name, avatar_url, home_city, favorite_cuisines) on public.profiles to authenticated;
create policy "profiles are visible to members" on public.profiles for select to authenticated using (true);
create policy "edit your own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Reference data.
grant select on public.cuisines, public.default_criteria to authenticated;
create policy "read cuisines" on public.cuisines for select to authenticated using (true);
create policy "read default criteria" on public.default_criteria for select to authenticated using (true);

-- Your rubrics are yours alone.
grant select, insert, update, delete on public.user_rubrics to authenticated;
create policy "own rubrics" on public.user_rubrics for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Restaurants: everyone reads; anyone can add a place (it's credited to them); nobody edits through the API.
grant select on public.restaurants to authenticated;
grant insert (slug, name, cuisine, cuisine_label, neighborhood, city, address, price, lat, lng) on public.restaurants to authenticated;
create policy "read restaurants" on public.restaurants for select to authenticated using (true);
create policy "add restaurants" on public.restaurants for insert to authenticated
  with check (created_by = (select auth.uid()) and source = 'user');

-- Ratings are public to members (that's the feed); you write only your own.
grant select on public.ratings to authenticated;
grant insert (restaurant_id, criteria, scores, note) on public.ratings to authenticated;
grant update (criteria, scores, note) on public.ratings to authenticated;
grant delete on public.ratings to authenticated;
create policy "read ratings" on public.ratings for select to authenticated using (true);
create policy "add your rating" on public.ratings for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "edit your rating" on public.ratings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete your rating" on public.ratings for delete to authenticated
  using (user_id = (select auth.uid()));

-- Ranked lists are public to members; writes go through the functions below.
grant select on public.ranked_entries to authenticated;
create policy "read ranked lists" on public.ranked_entries for select to authenticated using (true);

-- Comparisons are private.
grant select, insert on public.comparisons to authenticated;
create policy "own comparisons" on public.comparisons for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Want to go is private.
grant select, insert, delete on public.want_to_go to authenticated;
create policy "own want to go" on public.want_to_go for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Who follows whom is visible to members; you follow and unfollow as yourself.
grant select, insert, delete on public.follows to authenticated;
create policy "read follows" on public.follows for select to authenticated using (true);
create policy "follow as yourself" on public.follows for insert to authenticated
  with check (follower_id = (select auth.uid()));
create policy "unfollow as yourself" on public.follows for delete to authenticated
  using (follower_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Functions the app calls (supabase.rpc)
-- ---------------------------------------------------------------------------

create function public.require_user() returns uuid
language plpgsql stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  return uid;
end;
$$;

-- Onboarding: is this username free? Lets the form check as the person types.
create function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = '' as $$
  select lower(p_username) ~ '^[a-z0-9_]{3,20}$'
     and not exists (select 1 from public.profiles where username = lower(p_username));
$$;

-- Onboarding: save the answers and mark the account as onboarded, in one step.
create function public.complete_onboarding(
  p_username text,
  p_display_name text,
  p_home_city text default null,
  p_favorite_cuisines text[] default '{}'
) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user();
  result public.profiles;
begin
  if exists (select 1 from unnest(p_favorite_cuisines) c where c not in (select key from public.cuisines)) then
    raise exception 'unknown cuisine' using errcode = '22023';
  end if;
  update public.profiles set
    username = lower(trim(p_username)),
    display_name = nullif(trim(p_display_name), ''),
    home_city = nullif(trim(p_home_city), ''),
    favorite_cuisines = coalesce(p_favorite_cuisines, '{}'),
    onboarded_at = coalesce(onboarded_at, now())
  where id = uid
  returning * into result;
  return result;
end;
$$;

-- Your rubric for a food style: your edits if you made any, otherwise the default.
create function public.my_rubric(p_cuisine text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(
    (select criteria from public.user_rubrics where user_id = auth.uid() and cuisine = p_cuisine),
    (select jsonb_agg(jsonb_build_object('id', criterion_id, 'label', label, 'hint', hint, 'weight', weight) order by position)
       from public.default_criteria where cuisine = p_cuisine)
  );
$$;

-- Put a place at p_index (0 = best) in your ranked list, moving it if it's already there.
-- The score is nudged so a place ranked higher never shows a lower score than one below it.
-- Also takes the place off your want-to-go list. Returns the 1-based rank it landed at.
create function public.insert_ranked(p_restaurant_id uuid, p_index integer, p_score numeric)
returns table (rank integer, score numeric)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user();
  n integer;
  pos integer;
  above numeric;
  below numeric;
  fitted numeric;
begin
  if p_score is null or p_score not between 0 and 10 then
    raise exception 'score must be between 0 and 10' using errcode = '22023';
  end if;
  if not exists (select 1 from public.restaurants where id = p_restaurant_id) then
    raise exception 'no such restaurant' using errcode = 'P0002';
  end if;

  -- One ranking change at a time per person.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));

  -- Take it out first, closing the gap.
  delete from public.ranked_entries e where e.user_id = uid and e.restaurant_id = p_restaurant_id
    returning e.position into pos;
  if pos is not null then
    update public.ranked_entries e set position = e.position - 1 where e.user_id = uid and e.position > pos;
  end if;

  select count(*) into n from public.ranked_entries e where e.user_id = uid;
  pos := greatest(0, least(coalesce(p_index, n), n)) + 1;

  select e.score into above from public.ranked_entries e where e.user_id = uid and e.position = pos - 1;
  select e.score into below from public.ranked_entries e where e.user_id = uid and e.position = pos;
  fitted := round(least(coalesce(above, 10), greatest(coalesce(below, 0), p_score)), 1);

  update public.ranked_entries e set position = e.position + 1 where e.user_id = uid and e.position >= pos;
  insert into public.ranked_entries (user_id, restaurant_id, position, score)
    values (uid, p_restaurant_id, pos, fitted);

  delete from public.want_to_go w where w.user_id = uid and w.restaurant_id = p_restaurant_id;

  return query select pos, fitted;
end;
$$;

create function public.remove_ranked(p_restaurant_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user();
  pos integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  delete from public.ranked_entries e where e.user_id = uid and e.restaurant_id = p_restaurant_id
    returning e.position into pos;
  if pos is not null then
    update public.ranked_entries e set position = e.position - 1 where e.user_id = uid and e.position > pos;
  end if;
end;
$$;

-- Restaurants with community and friend stats, for search, browse and detail screens.
-- Friends are the people you follow.
create function public.restaurant_cards(
  p_ids uuid[] default null,
  p_query text default null,
  p_cuisine text default null,
  p_limit integer default 50,
  p_offset integer default 0
) returns table (
  id uuid, slug text, name text, cuisine text, cuisine_label text, neighborhood text, city text,
  price text, lat double precision, lng double precision,
  score numeric, ratings bigint, friends_rated bigint, friends_avg numeric
)
language sql stable set search_path = '' as $$
  select r.id, r.slug, r.name, r.cuisine, r.cuisine_label, r.neighborhood, r.city, r.price, r.lat, r.lng,
    round(avg(t.overall), 1) as score,
    count(t.id) as ratings,
    count(t.id) filter (where f.followee_id is not null) as friends_rated,
    round(avg(t.overall) filter (where f.followee_id is not null), 1) as friends_avg
  from public.restaurants r
  left join public.ratings t on t.restaurant_id = r.id
  left join public.follows f on f.followee_id = t.user_id and f.follower_id = auth.uid()
  where (p_ids is null or r.id = any (p_ids))
    and (p_cuisine is null or r.cuisine = p_cuisine)
    and (p_query is null or r.name ilike '%' || replace(replace(replace(p_query, '\', '\\'), '%', '\%'), '_', '\_') || '%')
  group by r.id
  order by count(t.id) desc, r.name
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
$$;

-- Community average per criterion at one place, over everyone who scored that criterion.
create function public.restaurant_criteria(p_restaurant_id uuid)
returns table (criterion_id text, avg_score numeric, ratings bigint)
language sql stable set search_path = '' as $$
  select s.key, round(avg(s.value::text::numeric), 1), count(*)
  from public.ratings t, jsonb_each(t.scores) s
  where t.restaurant_id = p_restaurant_id
  group by s.key;
$$;

-- Feed: ratings from people you follow, newest first. Page with p_before (the last created_at you saw).
-- highlights are the rater's top three criteria, in their own words.
create function public.feed(p_limit integer default 30, p_before timestamptz default null)
returns table (
  rating_id uuid, created_at timestamptz,
  user_id uuid, username text, display_name text, avatar_url text,
  restaurant_id uuid, restaurant_slug text, restaurant_name text,
  overall numeric, rank integer, highlights jsonb
)
language sql stable set search_path = '' as $$
  select t.id, t.created_at, p.id, p.username, p.display_name, p.avatar_url,
    r.id, r.slug, r.name, t.overall, e.position,
    (select coalesce(jsonb_agg(jsonb_build_array(h.label, h.score) order by h.score desc, h.weight desc), '[]')
       from (select c ->> 'label' as label, (c ->> 'weight')::int as weight, (t.scores ->> (c ->> 'id'))::numeric as score
               from jsonb_array_elements(t.criteria) c
              where t.scores ? (c ->> 'id')
              order by 2 desc, 3 desc limit 3) h)
  from public.ratings t
  join public.follows f on f.followee_id = t.user_id and f.follower_id = auth.uid()
  join public.profiles p on p.id = t.user_id
  join public.restaurants r on r.id = t.restaurant_id
  left join public.ranked_entries e on e.user_id = t.user_id and e.restaurant_id = t.restaurant_id
  where p_before is null or t.created_at < p_before
  order by t.created_at desc
  limit least(greatest(p_limit, 1), 100);
$$;

-- Onboarding: people to follow, most active first, skipping you and people you already follow.
create function public.suggested_people(p_limit integer default 20)
returns table (id uuid, username text, display_name text, avatar_url text, home_city text, ratings bigint)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.display_name, p.avatar_url, p.home_city, count(t.id)
  from public.profiles p
  left join public.ratings t on t.user_id = p.id
  where p.id <> auth.uid() and p.onboarded_at is not null
    and not exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followee_id = p.id)
  group by p.id
  order by (p.home_city is not distinct from (select home_city from public.profiles where id = auth.uid())) desc,
           count(t.id) desc, p.created_at
  limit least(greatest(p_limit, 1), 50);
$$;

-- Account deletion (the App Store requires it). Removes the login and, by cascade, all their data.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = public.require_user();
end;
$$;

-- Functions are callable only when signed in.
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.username_available(text),
  public.complete_onboarding(text, text, text, text[]),
  public.my_rubric(text),
  public.insert_ranked(uuid, integer, numeric),
  public.remove_ranked(uuid),
  public.restaurant_cards(uuid[], text, text, integer, integer),
  public.restaurant_criteria(uuid),
  public.feed(integer, timestamptz),
  public.suggested_people(integer),
  public.delete_account()
to authenticated;
-- Used inside CHECK constraints and triggers.
grant execute on function public.valid_criteria(jsonb), public.require_user() to authenticated;

-- ---------------------------------------------------------------------------
-- Reference data: the nine food styles and their default rubrics
-- ---------------------------------------------------------------------------

insert into public.cuisines (key, label, tile, sort) values
  ('italian', 'Italian', 'red', 1),
  ('vietnamese', 'Pho', 'ink', 2),
  ('mexican', 'Mexican', 'mustard', 3),
  ('bakery', 'Bakery', 'pink', 4),
  ('ramen', 'Ramen', 'teal', 5),
  ('burgers', 'Burgers', 'stone', 6),
  ('sushi', 'Sushi', 'red', 7),
  ('indian', 'Indian', 'mustard', 8),
  ('chinese', 'Chinese', 'ink', 9);

insert into public.default_criteria (cuisine, position, criterion_id, label, hint, weight) values
  ('italian', 1, 'sauce', 'Sauce', 'Bright, balanced, clings', 2),
  ('italian', 2, 'pasta', 'Pasta & crust', 'Al dente bite, good char', 2),
  ('italian', 3, 'ingredients', 'Ingredients', 'Fresh, well-sourced', 1),
  ('italian', 4, 'service', 'Service', 'Pace, care, knowledge', 1),
  ('italian', 5, 'value', 'Value', 'Worth what you paid', 1),
  ('ramen', 1, 'broth', 'Broth', 'Rich, layered, seasoned', 3),
  ('ramen', 2, 'noodles', 'Noodles', 'Springy, holds up', 2),
  ('ramen', 3, 'toppings', 'Toppings', 'Chashu, egg, garnish', 2),
  ('ramen', 4, 'balance', 'Balance', 'Nothing overpowers', 1),
  ('ramen', 5, 'value', 'Value', 'Worth what you paid', 1),
  ('mexican', 1, 'protein', 'Protein', 'Seasoned, tender, the star', 3),
  ('mexican', 2, 'tortilla', 'Tortilla', 'Fresh, warm, pliable', 2),
  ('mexican', 3, 'salsa', 'Salsa', 'Real heat and acidity', 2),
  ('mexican', 4, 'freshness', 'Freshness', 'Crisp onion, cilantro', 1),
  ('mexican', 5, 'value', 'Value', 'Worth what you paid', 1),
  ('bakery', 1, 'flavour', 'Flavour', 'Butter, sweetness, depth', 2),
  ('bakery', 2, 'texture', 'Texture', 'Flake, crumb, crunch', 2),
  ('bakery', 3, 'freshness', 'Freshness', 'Baked today, not tired', 2),
  ('bakery', 4, 'value', 'Value', 'Worth what you paid', 1),
  ('burgers', 1, 'patty', 'Patty', 'Sear, seasoning, doneness', 3),
  ('burgers', 2, 'bun', 'Bun', 'Soft, sturdy, toasted', 2),
  ('burgers', 3, 'toppings', 'Toppings & sauce', 'Complements the patty', 2),
  ('burgers', 4, 'juiciness', 'Juiciness', 'Rich, not greasy', 1),
  ('burgers', 5, 'value', 'Value', 'Worth what you paid', 1),
  ('sushi', 1, 'fish', 'Fish', 'Fresh, clean, well cut', 3),
  ('sushi', 2, 'rice', 'Rice', 'Seasoned, body temperature', 3),
  ('sushi', 3, 'variety', 'Variety', 'Range of the selection', 1),
  ('sushi', 4, 'presentation', 'Presentation', 'Care in assembly', 1),
  ('sushi', 5, 'value', 'Value', 'Worth what you paid', 1),
  ('indian', 1, 'spice', 'Spice & depth', 'Layered, not just hot', 3),
  ('indian', 2, 'bread', 'Bread & rice', 'Naan, dosa, biryani', 2),
  ('indian', 3, 'texture', 'Texture', 'Crunch, tenderness', 1),
  ('indian', 4, 'service', 'Service', 'Pace, care, knowledge', 1),
  ('indian', 5, 'value', 'Value', 'Worth what you paid', 1),
  ('chinese', 1, 'flavour', 'Flavour', 'Seasoning, wok hei', 3),
  ('chinese', 2, 'texture', 'Texture', 'Dumpling skins, crisp', 2),
  ('chinese', 3, 'temperature', 'Temperature', 'Served as intended', 1),
  ('chinese', 4, 'service', 'Service', 'Pace, care, knowledge', 1),
  ('chinese', 5, 'value', 'Value', 'Worth what you paid', 1),
  ('vietnamese', 1, 'broth', 'Broth depth', 'Savory, long-simmered', 3),
  ('vietnamese', 2, 'aroma', 'Broth aroma', 'Anise, charred onion, clear', 2),
  ('vietnamese', 3, 'noodles', 'Noodles', 'Tender, not clumped', 2),
  ('vietnamese', 4, 'meat', 'Meat', 'Rare steak, brisket, tendon', 2),
  ('vietnamese', 5, 'herbs', 'Herbs & garnish', 'Basil, sprouts, lime', 1),
  ('vietnamese', 6, 'value', 'Value', 'Worth what you paid', 1);
