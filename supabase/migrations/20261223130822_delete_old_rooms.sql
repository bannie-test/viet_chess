-- Rooms are deleted two days after their last change, as the privacy policy says.
create extension if not exists pg_cron;
select cron.schedule('delete-old-rooms', '17 * * * *', $$delete from private.rooms where updated_at < now() - interval '2 days'$$);
