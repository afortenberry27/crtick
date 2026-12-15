-- Starter restaurants are in Chicago. Removes the New York starter places (only ones nobody has
-- rated, ranked or saved) and adds Chicago ones, a couple for each food style. Safe to run again.
delete from public.restaurants r
where r.source = 'seed' and r.city = 'New York'
  and not exists (select 1 from public.ratings t where t.restaurant_id = r.id)
  and not exists (select 1 from public.ranked_entries e where e.restaurant_id = r.id)
  and not exists (select 1 from public.want_to_go w where w.restaurant_id = r.id);

insert into public.restaurants (slug, name, cuisine, cuisine_label, neighborhood, city, price, source, created_by) values
  ('monteverde', 'Monteverde', 'italian', null, 'West Loop', 'Chicago', '$$$', 'seed', null),
  ('osteria-langhe', 'Osteria Langhe', 'italian', null, 'Logan Square', 'Chicago', '$$$', 'seed', null),
  ('pho-777', 'Pho 777', 'vietnamese', null, 'Uptown', 'Chicago', '$', 'seed', null),
  ('carnitas-uruapan', 'Carnitas Uruapan', 'mexican', null, 'Pilsen', 'Chicago', '$', 'seed', null),
  ('taqueria-chingon', 'Taqueria Chingón', 'mexican', null, 'Bucktown', 'Chicago', '$', 'seed', null),
  ('frontera-grill', 'Frontera Grill', 'mexican', null, 'River North', 'Chicago', '$$$', 'seed', null),
  ('loaf-lounge', 'Loaf Lounge', 'bakery', null, 'Avondale', 'Chicago', '$', 'seed', null),
  ('hendrickx', 'Hendrickx Belgian Bread Crafter', 'bakery', null, 'Streeterville', 'Chicago', '$', 'seed', null),
  ('ramen-san', 'Ramen-san', 'ramen', null, 'River North', 'Chicago', '$$', 'seed', null),
  ('strings-ramen', 'Strings Ramen', 'ramen', null, 'Chinatown', 'Chicago', '$$', 'seed', null),
  ('au-cheval', 'Au Cheval', 'burgers', null, 'West Loop', 'Chicago', '$$', 'seed', null),
  ('small-cheval', 'Small Cheval', 'burgers', null, 'Wicker Park', 'Chicago', '$', 'seed', null),
  ('kyoten', 'Kyōten', 'sushi', null, 'Logan Square', 'Chicago', '$$$$', 'seed', null),
  ('sushi-san', 'Sushi-san', 'sushi', null, 'River North', 'Chicago', '$$$', 'seed', null),
  ('superkhana', 'Superkhana International', 'indian', null, 'Logan Square', 'Chicago', '$$', 'seed', null),
  ('ghareeb-nawaz', 'Ghareeb Nawaz', 'indian', 'Indian & Pakistani', 'West Ridge', 'Chicago', '$', 'seed', null),
  ('qing-xiang-yuan', 'Qing Xiang Yuan Dumplings', 'chinese', null, 'Chinatown', 'Chicago', '$', 'seed', null),
  ('minghin', 'MingHin Cuisine', 'chinese', null, 'Chinatown', 'Chicago', '$$', 'seed', null)
on conflict (slug) do nothing;
