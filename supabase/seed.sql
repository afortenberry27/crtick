-- Starter restaurant catalog (New York), so there are places to rate until real place search exists.
-- This is shared reference data only: it gives no account any ratings, lists or follows.
-- Slugs match the app's mock ids. Safe to run more than once.
insert into public.restaurants (slug, name, cuisine, cuisine_label, neighborhood, city, price, source, created_by) values
  ('lilia', 'Lilia', 'italian', null, 'Williamsburg', 'New York', '$$$', 'seed', null),
  ('via-carota', 'Via Carota', 'italian', null, 'West Village', 'New York', '$$$', 'seed', null),
  ('dhamaka', 'Dhamaka', 'indian', null, 'Lower East Side', 'New York', '$$$', 'seed', null),
  ('pho-grand', 'Pho Grand', 'vietnamese', null, 'Chinatown', 'New York', '$', 'seed', null),
  ('los-tacos', 'Los Tacos No. 1', 'mexican', null, 'Chelsea', 'New York', '$', 'seed', null),
  ('russ', 'Russ & Daughters', 'bakery', 'Deli', 'Lower East Side', 'New York', '$$', 'seed', null),
  ('ivan', 'Ivan Ramen', 'ramen', null, 'Lower East Side', 'New York', '$$', 'seed', null),
  ('nami-nori', 'Nami Nori', 'sushi', null, 'West Village', 'New York', '$$', 'seed', null),
  ('jg-burger', 'Smashed', 'burgers', null, 'Lower East Side', 'New York', '$', 'seed', null),
  ('nom-wah', 'Nom Wah Tea Parlor', 'chinese', null, 'Chinatown', 'New York', '$', 'seed', null),
  ('librae', 'Librae Bakery', 'bakery', null, 'East Village', 'New York', '$', 'seed', null),
  ('cafe-china', 'Cafe China', 'chinese', null, 'Midtown', 'New York', '$$', 'seed', null)
on conflict (slug) do nothing;
