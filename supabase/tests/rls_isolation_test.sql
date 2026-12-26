set client_min_messages = warning;
insert into auth.users (id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','a@x.com','{"display_name":"Asha"}'),
 ('22222222-2222-2222-2222-222222222222','b@x.com',null);
\echo '== signup trigger (expect 2 profiles, 20 categories)'
select (select count(*) from profiles) profiles, (select count(*) from categories) cats;
select id as a_food from categories where user_id='11111111-1111-1111-1111-111111111111' and name='Food' \gset

set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false) \gset
insert into transactions (user_id,category_id,type,amount,description) values (auth.uid(), :'a_food','expense',250,'Lunch');
insert into savings_goals (user_id,title,target_amount) values (auth.uid(),'Laptop',50000);
insert into savings_contributions (user_id,goal_id,amount) select auth.uid(), id, 1500 from savings_goals;
\echo '== A sees own data (expect txns 1, cats 10, goal 1500.00)'
select (select count(*) from transactions) txns, (select count(*) from categories) cats, (select current_amount from savings_goals) goal;
\echo '== A withdraws more than saved (expect error: cannot go below zero)'
insert into savings_contributions (user_id,goal_id,amount) select auth.uid(), id, -9999 from savings_goals;
\echo '== A bad data: negative amount (expect check violation)'
insert into transactions (user_id,type,amount,description) values (auth.uid(),'expense',-5,'bad');

select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false) \gset
\echo '== B sees none of As data (expect 0,0,0 and 1 profile)'
select (select count(*) from transactions) txns, (select count(*) from savings_goals) goals, (select count(*) from savings_contributions) contribs, (select count(*) from profiles) profiles;
\echo '== B inserts a row owned by A (expect RLS violation)'
insert into transactions (user_id,type,amount,description) values ('11111111-1111-1111-1111-111111111111','expense',1,'hack');
\echo '== B update/delete As rows (expect UPDATE 0, DELETE 0, UPDATE 0)'
update transactions set amount=1; delete from transactions; update profiles set display_name='pwned' where id='11111111-1111-1111-1111-111111111111';
\echo '== B uses As category id on own txn (expect error: Category does not belong)'
insert into transactions (user_id,category_id,type,amount,description) values (auth.uid(), :'a_food','expense',5,'x');
\echo '== B calls helper that seeds categories for another user (expect permission denied)'
select public.seed_categories_for('11111111-1111-1111-1111-111111111111');
reset role;
\echo '== anon role has no table access (expect permission denied)'
set role anon; select count(*) from transactions;
reset role;
\echo '== A data intact (expect 250.00 and Asha)'
select (select amount from transactions) amt, (select display_name from profiles where id='11111111-1111-1111-1111-111111111111') name;
