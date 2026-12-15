-- Run after supabase_stub.sql, the migration and seed.sql. Fails loudly on the first broken expectation.
\set ON_ERROR_STOP 1
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com', '{"display_name":"Ava"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.com', '{"full_name":"Cleo Google","picture":"https://example.com/c.png"}');

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;
grant execute on all functions in schema pg_temp to authenticated;

select pg_temp.check((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000a') = 'Ava', 'signup creates profile');

select pg_temp.check((select onboarded_at is null from profiles where id = '00000000-0000-0000-0000-00000000000a'), 'new account starts not onboarded');
select pg_temp.check(
  (select count(*) from ratings) + (select count(*) from ranked_entries) + (select count(*) from want_to_go)
  + (select count(*) from user_rubrics) + (select count(*) from follows) + (select count(*) from comparisons) = 0,
  'new accounts start blank: no ratings, list, want to go, rubric edits or follows');

select pg_temp.check((select display_name = 'Cleo Google' and avatar_url is not null from profiles where id = '00000000-0000-0000-0000-00000000000c'),
  'Google/Apple name and photo fill the profile');

-- Onboarding with nothing filled in keeps the provider's name and still finishes
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select complete_onboarding();
select pg_temp.check((select onboarded_at is not null and username is null and display_name = 'Cleo Google' from profiles where id = auth.uid()),
  'all onboarding answers are optional');
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000c';

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check(username_available('ava_eats'), 'username free');
select complete_onboarding('Ava_Eats', 'Ava', 'Chicago', array['italian','vietnamese']);
select pg_temp.check((select onboarded_at is not null and username = 'ava_eats' from profiles where id = auth.uid()), 'onboarding saved');
select pg_temp.check(not username_available('AVA_EATS'), 'username taken, any case');

-- Rubrics
select pg_temp.check(jsonb_array_length(my_rubric('vietnamese')) = 6, 'default pho rubric');
insert into user_rubrics (cuisine, criteria) values ('vietnamese',
  '[{"id":"broth","label":"Soup","hint":"","weight":3},{"id":"spice","label":"Heat","hint":"chili","weight":1}]');
select pg_temp.check((my_rubric('vietnamese') -> 0 ->> 'label') = 'Soup', 'edited rubric wins');
do $$ begin
  insert into user_rubrics (cuisine, criteria) values ('ramen', '[{"id":"x","label":"X","hint":"","weight":5}]');
  raise exception 'FAILED: weight 5 accepted';
exception when check_violation then raise notice 'ok: weight 5 rejected'; end $$;
delete from user_rubrics where cuisine = 'vietnamese';
select pg_temp.check(jsonb_array_length(my_rubric('vietnamese')) = 6, 'reset to default');

-- Ratings: weighted overall
insert into ratings (restaurant_id, criteria, scores)
  select id, my_rubric('vietnamese'), '{"broth":10,"aroma":8,"noodles":8,"meat":9,"herbs":9,"value":9}' from restaurants where slug = 'pho-777';
select pg_temp.check((select overall from ratings where user_id = auth.uid()) = 8.9, 'weighted overall (98 over 11 weights = 8.9)');
do $$ begin
  insert into ratings (restaurant_id, criteria, scores)
    select id, my_rubric('italian'), '{"sauce":11}' from restaurants where slug = 'monteverde';
  raise exception 'FAILED: score 11 accepted';
exception when invalid_parameter_value then raise notice 'ok: score 11 rejected'; end $$;
do $$ begin
  insert into ratings (user_id, restaurant_id, criteria, scores)
    select '00000000-0000-0000-0000-00000000000b', id, my_rubric('italian'), '{"sauce":5}' from restaurants where slug = 'monteverde';
  raise exception 'FAILED: rated as someone else';
exception when insufficient_privilege then raise notice 'ok: cannot rate as someone else'; end $$;

-- Ranked list
insert into want_to_go (restaurant_id) select id from restaurants where slug in ('monteverde','ramen-san');
select pg_temp.check((select rank from insert_ranked((select id from restaurants where slug='pho-777'), 0, 8.6)) = 1, 'first ranked at 1');
select pg_temp.check((select rank from insert_ranked((select id from restaurants where slug='monteverde'), 0, 9.4)) = 1, 'monteverde above pho');
select pg_temp.check((select score from insert_ranked((select id from restaurants where slug='carnitas-uruapan'), 1, 9.9)) = 9.4, 'score nudged under the place above');
select pg_temp.check((select array_agg(r.slug order by e.position) from ranked_entries e join restaurants r on r.id = e.restaurant_id where e.user_id = auth.uid())
  = array['monteverde','carnitas-uruapan','pho-777'], 'order monteverde, carnitas-uruapan, pho-777');
select insert_ranked((select id from restaurants where slug='monteverde'), 2, 8.0);
select pg_temp.check((select array_agg(r.slug order by e.position) from ranked_entries e join restaurants r on r.id = e.restaurant_id where e.user_id = auth.uid())
  = array['carnitas-uruapan','pho-777','monteverde'], 'moving keeps positions gapless');
select remove_ranked((select id from restaurants where slug='pho-777'));
select pg_temp.check((select array_agg(position order by position) from ranked_entries where user_id = auth.uid()) = array[1,2], 'remove closes gap');
select pg_temp.check((select count(*) from want_to_go) = 1, 'ranking monteverde took it off want to go');
do $$ begin
  insert into ranked_entries (user_id, restaurant_id, position, score) values (auth.uid(), (select id from restaurants where slug='ramen-san'), 9, 5);
  raise exception 'FAILED: wrote ranked_entries directly';
exception when insufficient_privilege then raise notice 'ok: ranked list only via functions'; end $$;

-- Profile columns are locked down
do $$ begin
  update profiles set onboarded_at = null where id = auth.uid();
  raise exception 'FAILED: edited onboarded_at directly';
exception when insufficient_privilege then raise notice 'ok: onboarded_at not directly editable'; end $$;
update profiles set display_name = 'Mallory' where id = '00000000-0000-0000-0000-00000000000b';
reset role;
select pg_temp.check((select display_name is null from profiles where id = '00000000-0000-0000-0000-00000000000b'), 'cannot edit someone else''s profile');

-- Second user: follow, feed, private data
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select complete_onboarding('ben', 'Ben', 'Chicago', '{}');
select pg_temp.check((select count(*) from feed()) = 0, 'empty feed before following');
insert into follows (followee_id) values ('00000000-0000-0000-0000-00000000000a');
select pg_temp.check((select count(*) from feed()) = 1, 'feed shows followed rating');
select pg_temp.check((select highlights -> 0 ->> 0 from feed()) = 'Broth depth', 'highlight uses the rater''s label');
select pg_temp.check((select count(*) from want_to_go) = 0, 'cannot see others'' want to go');
select pg_temp.check((select friends_rated from restaurant_cards(p_query := 'pho')) = 1, 'friend stats on cards');
select pg_temp.check((select avg_score from restaurant_criteria((select id from restaurants where slug='pho-777')) where criterion_id='broth') = 10, 'criterion average');
select pg_temp.check((select count(*) from restaurant_cards(p_query := '%')) = 0, 'query wildcards escaped');

-- Signed-out
reset role; set role anon; select pg_temp.as_user('');
do $$ begin perform * from restaurants; raise exception 'FAILED: anon read restaurants';
exception when insufficient_privilege then raise notice 'ok: signed-out sees nothing'; end $$;

-- Delete account cascades
reset role; set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select delete_account();
reset role;
select pg_temp.check((select count(*) from ratings) = 0 and (select count(*) from follows) = 0, 'delete account removes their data');
\echo ALL TESTS PASSED
