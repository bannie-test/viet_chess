-- Rooms for two friends to play each other. No accounts: whoever creates or joins a room gets a secret
-- token for their seat. The table is out of reach of the API; everything goes through the functions below.
-- The database keeps turns, clocks and results. The apps know the rules of chess and check each other's moves.

create schema if not exists private;

create table private.rooms (
  id uuid primary key default gen_random_uuid(), -- also the name of the room's Realtime channel
  code text not null unique,
  host_token uuid not null default gen_random_uuid(),
  guest_token uuid,
  host_color text not null check (host_color in ('w', 'b')),
  minutes int not null check (minutes between 0 and 60),
  increment int not null check (increment between 0 and 60),
  game int not null default 1,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'over')),
  moves text[] not null default '{}',
  left_w int not null, -- milliseconds, as of turn_at
  left_b int not null,
  turn_at timestamptz not null default now(),
  draw_by text, -- the side offering a draw
  rematch_by text, -- the side asking for another game
  reason text, -- how the game ended
  winner text,
  closed boolean not null default false, -- somebody left after the game
  host_seen timestamptz not null default now(),
  guest_seen timestamptz,
  version int not null default 1,
  updated_at timestamptz not null default now()
);
create index rooms_updated_at on private.rooms (updated_at);
alter table private.rooms enable row level security; -- no policies: only the functions get in

create function private.other(side text) returns text
language sql immutable set search_path = '' as $$ select case side when 'w' then 'b' else 'w' end $$;

-- Whose clock is running. As in most online play, it starts after each side has made a move.
create function private.running(r private.rooms) returns text
language sql immutable set search_path = '' as $$
  select case when r.status = 'playing' and r.minutes > 0 and cardinality(r.moves) >= 2
    then case cardinality(r.moves) % 2 when 0 then 'w' else 'b' end end
$$;

create function private.time_left(r private.rooms, side text) returns int
language sql stable set search_path = '' as $$
  select greatest(0, (case side when 'w' then r.left_w else r.left_b end) - case when private.running(r) = side
    then least(2000000000, extract(epoch from clock_timestamp() - r.turn_at) * 1000)::int else 0 end)
$$;

-- What one player may know about the room.
create function private.view(r private.rooms, side text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id, 'code', r.code, 'you', side, 'minutes', r.minutes, 'increment', r.increment,
    'game', r.game, 'status', r.status, 'moves', to_jsonb(r.moves), 'version', r.version,
    'left', jsonb_build_object('w', private.time_left(r, 'w'), 'b', private.time_left(r, 'b')),
    'running', private.running(r), 'draw', r.draw_by, 'rematch', r.rematch_by,
    'reason', r.reason, 'winner', r.winner, 'closed', r.closed,
    'away', extract(epoch from clock_timestamp() - case when side = r.host_color then r.guest_seen else r.host_seen end)::int)
$$;

-- Stores a changed room and tells both apps to look again. The message holds nothing about the game.
create function private.commit(r private.rooms) returns private.rooms
language plpgsql set search_path = '' as $$
begin
  r.version := r.version + 1;
  r.updated_at := clock_timestamp();
  update private.rooms set
    guest_token = r.guest_token, host_color = r.host_color, game = r.game, status = r.status, moves = r.moves,
    left_w = r.left_w, left_b = r.left_b, turn_at = r.turn_at, draw_by = r.draw_by, rematch_by = r.rematch_by,
    reason = r.reason, winner = r.winner, closed = r.closed, host_seen = r.host_seen, guest_seen = r.guest_seen,
    version = r.version, updated_at = r.updated_at
  where id = r.id;
  perform realtime.send(jsonb_build_object('version', r.version), 'changed', r.id::text, false);
  return r;
end $$;

create function private.finish(r private.rooms, reason text, winner text) returns private.rooms
language plpgsql set search_path = '' as $$
begin
  r.left_w := private.time_left(r, 'w');
  r.left_b := private.time_left(r, 'b');
  r.status := 'over';
  r.reason := finish.reason;
  r.winner := finish.winner;
  r.draw_by := null;
  return r;
end $$;

create function private.create_room(color text, minutes int, increment int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- none that look alike
  bytes bytea;
  r private.rooms;
begin
  if color not in ('w', 'b') or minutes not between 0 and 60 or increment not between 0 and 60 then
    return jsonb_build_object('error', 'bad_request');
  end if;
  -- waiting rooms nobody has looked at for an hour
  delete from private.rooms where status = 'waiting' and updated_at < now() - interval '1 hour' and host_seen < now() - interval '1 hour';
  for attempt in 1..5 loop
    bytes := uuid_send(gen_random_uuid()); -- its first six bytes are fully random
    begin
      insert into private.rooms (code, host_color, minutes, increment, left_w, left_b)
      select string_agg(substr(letters, 1 + get_byte(bytes, i) % length(letters), 1), ''),
        create_room.color, create_room.minutes, create_room.increment, create_room.minutes * 60000, create_room.minutes * 60000
      from generate_series(0, 5) i
      returning * into r;
      return private.view(r, r.host_color) || jsonb_build_object('token', r.host_token);
    exception when unique_violation then null; -- try another code
    end;
  end loop;
  return jsonb_build_object('error', 'busy');
end $$;

create function private.join_room(code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r private.rooms;
begin
  select * into r from private.rooms where rooms.code = upper(btrim(join_room.code)) for update;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  if r.status <> 'waiting' then return jsonb_build_object('error', 'full'); end if;
  r.guest_token := gen_random_uuid();
  r.guest_seen := clock_timestamp();
  r.status := 'playing';
  r.turn_at := clock_timestamp();
  r := private.commit(r);
  return private.view(r, private.other(r.host_color)) || jsonb_build_object('token', r.guest_token);
end $$;

-- Looks at the room and, with an action, does something in it. Repeating a request does no harm.
--   move (ply, move, ended)   resign   draw   decline   claim   rematch   leave
-- `game` is the game the request is about, so that a late one cannot touch the next game.
create function private.room(id uuid, token uuid, action text, game int, ply int, move text, ended text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r private.rooms;
  side text;
  rival text;
  flagged text;
  played int;
  ran text;
  remaining int;
begin
  select * into r from private.rooms where rooms.id = room.id and room.token in (rooms.host_token, rooms.guest_token) for update;
  if not found then return jsonb_build_object('error', 'gone'); end if;
  if token = r.host_token then
    side := r.host_color;
    if r.host_seen < clock_timestamp() - interval '5 seconds' then
      update private.rooms set host_seen = clock_timestamp() where rooms.id = r.id returning * into r;
    end if;
  else
    side := private.other(r.host_color);
    if r.guest_seen < clock_timestamp() - interval '5 seconds' then
      update private.rooms set guest_seen = clock_timestamp() where rooms.id = r.id returning * into r;
    end if;
  end if;
  rival := private.other(side);
  played := cardinality(r.moves);

  flagged := private.running(r);
  if private.time_left(r, flagged) = 0 and flagged is not null then
    r := private.commit(private.finish(r, 'time', private.other(flagged)));
  end if;

  if action = 'leave' then
    if r.status = 'waiting' then
      delete from private.rooms where rooms.id = r.id;
      return jsonb_build_object('error', 'gone');
    end if;
    if r.status = 'playing' then
      r := case when played < 2 then private.finish(r, 'abort', null) else private.finish(r, 'resign', rival) end;
    end if;
    if not r.closed then
      r.closed := true;
      r := private.commit(r);
    end if;
  elsif action is null or game is distinct from r.game then
    null; -- only looking
  elsif r.status = 'playing' then
    if action = 'move' then
      if ply = played and (case played % 2 when 0 then 'w' else 'b' end) = side and played < 1000
        and move ~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then
        ran := private.running(r);
        if ran is not null then
          remaining := private.time_left(r, side) + r.increment * 1000;
          if side = 'w' then r.left_w := remaining; else r.left_b := remaining; end if;
        end if;
        r.turn_at := clock_timestamp();
        r.moves := r.moves || move;
        if r.draw_by = rival then r.draw_by := null; end if; -- moving on turns the offer down
        if ended = 'mate' then
          r := private.finish(r, 'mate', side);
        elsif ended = 'draw' then
          r := private.finish(r, 'draw', null);
        end if;
        r := private.commit(r);
      end if;
    elsif action = 'resign' then
      r := private.commit(case when played < 2 then private.finish(r, 'abort', null) else private.finish(r, 'resign', rival) end);
    elsif action = 'draw' and r.draw_by = rival then
      r := private.commit(private.finish(r, 'agreed', null));
    elsif action = 'draw' and r.draw_by is null then
      r.draw_by := side;
      r := private.commit(r);
    elsif action = 'decline' and r.draw_by = rival then
      r.draw_by := null;
      r := private.commit(r);
    elsif action = 'claim' and (case when side = r.host_color then r.guest_seen else r.host_seen end) < clock_timestamp() - interval '2 minutes' then
      r := private.commit(case when played < 2 then private.finish(r, 'abort', null) else private.finish(r, 'left', side) end);
    end if;
  elsif r.status = 'over' and action = 'rematch' and not r.closed then
    if r.rematch_by = rival then
      r.game := r.game + 1;
      r.host_color := private.other(r.host_color);
      side := rival;
      r.status := 'playing';
      r.moves := '{}';
      r.left_w := r.minutes * 60000;
      r.left_b := r.minutes * 60000;
      r.turn_at := clock_timestamp();
      r.rematch_by := null;
      r.reason := null;
      r.winner := null;
      r := private.commit(r);
    elsif r.rematch_by is null then
      r.rematch_by := side;
      r := private.commit(r);
    end if;
  end if;
  return private.view(r, side);
end $$;

-- The API sees only these. They add nothing of their own.
create function public.create_room(color text, minutes int, increment int) returns jsonb
language sql security invoker set search_path = '' as $$ select private.create_room(color, minutes, increment) $$;
create function public.join_room(code text) returns jsonb
language sql security invoker set search_path = '' as $$ select private.join_room(code) $$;
create function public.room(id uuid, token uuid, action text default null, game int default null, ply int default null, move text default null, ended text default null) returns jsonb
language sql security invoker set search_path = '' as $$ select private.room(id, token, action, game, ply, move, ended) $$;

revoke all on all functions in schema private from public;
revoke all on function public.create_room, public.join_room, public.room from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.create_room, private.join_room, private.room to anon, authenticated;
grant execute on function public.create_room, public.join_room, public.room to anon, authenticated;
