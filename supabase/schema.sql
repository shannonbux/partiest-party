-- Contacts + Events + SMS demo schema

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'rsvp_status') then
    create type rsvp_status as enum ('yes', 'no', 'maybe', 'next_time', 'not_responded');
  end if;
end$$;

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null default '',
  phone_e164 text not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists contacts_phone_e164_unique on contacts (phone_e164);
create index if not exists contacts_name_idx on contacts (lower(first_name), lower(last_name));

create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists groups_name_unique on groups (lower(name));

create table if not exists group_members (
  group_id uuid not null references groups(id) on delete cascade,
  contact_id uuid not null references contacts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, contact_id)
);

create index if not exists group_members_contact_idx on group_members (contact_id);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz not null,
  details text not null default '',
  message_template text not null default 'Hi {firstName}! You''re invited to {eventTitle} on {eventDate} at {eventTime}. {eventDetails}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists events_starts_at_idx on events (starts_at desc);

create table if not exists event_invites (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  contact_id uuid references contacts(id) on delete cascade,
  group_id uuid references groups(id) on delete cascade,
  source text not null check (source in ('contact','group')),
  created_at timestamptz not null default now(),
  -- Exactly one of contact_id or group_id must be set
  constraint event_invites_exactly_one_target check (
    (contact_id is not null and group_id is null and source = 'contact')
    or
    (contact_id is null and group_id is not null and source = 'group')
  )
);

create index if not exists event_invites_event_idx on event_invites (event_id);
create index if not exists event_invites_contact_idx on event_invites (contact_id);
create index if not exists event_invites_group_idx on event_invites (group_id);

create table if not exists event_rsvps (
  event_id uuid not null references events(id) on delete cascade,
  contact_id uuid not null references contacts(id) on delete cascade,
  status rsvp_status not null default 'not_responded',
  updated_at timestamptz not null default now(),
  primary key (event_id, contact_id)
);

create index if not exists event_rsvps_contact_idx on event_rsvps (contact_id);
create index if not exists event_rsvps_status_idx on event_rsvps (status);

-- RSVP counts per contact across all events (must run after contacts + event_rsvps exist)
create or replace view contact_rsvp_counts as
select
  c.id as contact_id,
  c.first_name,
  c.last_name,
  c.phone_e164,
  c.note,
  coalesce(sum(case when r.status = 'yes' then 1 else 0 end), 0)::int as yes_count,
  coalesce(sum(case when r.status = 'no' then 1 else 0 end), 0)::int as no_count,
  coalesce(sum(case when r.status = 'maybe' then 1 else 0 end), 0)::int as maybe_count,
  coalesce(sum(case when r.status = 'next_time' then 1 else 0 end), 0)::int as next_time_count,
  coalesce(sum(case when r.status = 'not_responded' then 1 else 0 end), 0)::int as not_responded_count
from contacts c
left join event_rsvps r on r.contact_id = c.id
group by c.id;

-- updated_at triggers
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'contacts_set_updated_at') then
    create trigger contacts_set_updated_at
    before update on contacts
    for each row execute function set_updated_at();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'groups_set_updated_at') then
    create trigger groups_set_updated_at
    before update on groups
    for each row execute function set_updated_at();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'events_set_updated_at') then
    create trigger events_set_updated_at
    before update on events
    for each row execute function set_updated_at();
  end if;
end$$;

