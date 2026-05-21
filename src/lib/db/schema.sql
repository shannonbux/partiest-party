-- Contacts + Events SQLite schema. Applied on first run by client.ts.

create table if not exists contacts (
  id text primary key,
  first_name text not null,
  last_name text not null default '',
  phone_e164 text not null,
  note text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

create unique index if not exists contacts_phone_e164_unique on contacts (phone_e164);
create index if not exists contacts_name_idx on contacts (lower(first_name), lower(last_name));

create table if not exists groups (
  id text primary key,
  name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

create unique index if not exists groups_name_unique on groups (lower(name));

create table if not exists group_members (
  group_id text not null references groups(id) on delete cascade,
  contact_id text not null references contacts(id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  primary key (group_id, contact_id)
);

create index if not exists group_members_contact_idx on group_members (contact_id);

create table if not exists events (
  id text primary key,
  title text not null,
  starts_at text not null,
  details text not null default '',
  message_template text not null default 'Hi {firstName}! You''re invited to {eventTitle} on {eventDate} at {eventTime}. {eventDetails}',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

create index if not exists events_starts_at_idx on events (starts_at desc);

create table if not exists event_invites (
  id text primary key,
  event_id text not null references events(id) on delete cascade,
  contact_id text references contacts(id) on delete cascade,
  group_id text references groups(id) on delete cascade,
  source text not null check (source in ('contact','group')),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  check (
    (contact_id is not null and group_id is null and source = 'contact')
    or
    (contact_id is null and group_id is not null and source = 'group')
  )
);

create index if not exists event_invites_event_idx on event_invites (event_id);
create index if not exists event_invites_contact_idx on event_invites (contact_id);
create index if not exists event_invites_group_idx on event_invites (group_id);

create table if not exists event_rsvps (
  event_id text not null references events(id) on delete cascade,
  contact_id text not null references contacts(id) on delete cascade,
  status text not null default 'not_responded'
    check (status in ('yes','no','maybe','next_time','not_responded')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  primary key (event_id, contact_id)
);

create index if not exists event_rsvps_contact_idx on event_rsvps (contact_id);
create index if not exists event_rsvps_status_idx on event_rsvps (status);

-- RSVP counts per contact across all events
create view if not exists contact_rsvp_counts as
select
  c.id as contact_id,
  c.first_name,
  c.last_name,
  c.phone_e164,
  c.note,
  coalesce(sum(case when r.status = 'yes' then 1 else 0 end), 0) as yes_count,
  coalesce(sum(case when r.status = 'no' then 1 else 0 end), 0) as no_count,
  coalesce(sum(case when r.status = 'maybe' then 1 else 0 end), 0) as maybe_count,
  coalesce(sum(case when r.status = 'next_time' then 1 else 0 end), 0) as next_time_count,
  coalesce(sum(case when r.status = 'not_responded' then 1 else 0 end), 0) as not_responded_count
from contacts c
left join event_rsvps r on r.contact_id = c.id
group by c.id;

-- updated_at triggers
create trigger if not exists contacts_set_updated_at
after update on contacts
for each row begin
  update contacts set updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = old.id;
end;

create trigger if not exists groups_set_updated_at
after update on groups
for each row begin
  update groups set updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = old.id;
end;

create trigger if not exists events_set_updated_at
after update on events
for each row begin
  update events set updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = old.id;
end;
