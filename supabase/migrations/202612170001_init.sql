create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  organization_type text not null check (
    organization_type in ('campus', 'township', 'industrial_estate', 'city_body', 'other')
  ),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  created_at timestamptz not null default now()
);

create table public.users_profile (
  user_id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  role text not null check (role in ('admin', 'engineer', 'field_staff')),
  display_name text not null check (length(trim(display_name)) between 1 and 120),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_code text not null check (length(trim(asset_code)) between 1 and 48),
  asset_type text not null check (asset_type in ('road', 'drainage')),
  name text not null check (length(trim(name)) between 1 and 160),
  zone text not null check (length(trim(zone)) between 1 and 120),
  geometry extensions.geometry(Geometry, 4326),
  installation_year smallint check (installation_year between 1800 and 2200),
  data_source text not null default 'Sample data',
  created_at timestamptz not null default now(),
  unique (organization_id, asset_code),
  unique (organization_id, id)
);

create table public.inspections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_id uuid not null,
  condition_score smallint check (condition_score between 0 and 100),
  inspected_at timestamptz not null,
  notes text check (length(notes) <= 4000),
  inspector_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (organization_id, asset_id)
    references public.assets(organization_id, id) on delete cascade,
  unique (organization_id, id)
);

create table public.issues (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_id uuid,
  issue_type text not null check (
    issue_type in ('pothole', 'surface_damage', 'blocked_drain', 'waterlogging', 'other')
  ),
  status text not null default 'new' check (
    status in ('new', 'under_review', 'linked', 'closed')
  ),
  location_note text not null check (length(trim(location_note)) between 2 and 500),
  description text not null check (length(trim(description)) between 2 and 4000),
  reported_by uuid references auth.users(id) on delete set null,
  reported_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (organization_id, asset_id)
    references public.assets(organization_id, id),
  unique (organization_id, id)
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  issue_id uuid,
  work_order_id uuid,
  object_path text not null check (length(trim(object_path)) between 1 and 512),
  purpose text not null default 'other' check (
    purpose in ('issue_report', 'work_before', 'work_after', 'other')
  ),
  check (split_part(object_path, '/', 1) = organization_id::text),
  mime_type text not null check (
    mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
  ),
  byte_size integer not null check (byte_size between 1 and 10485760),
  check (purpose <> 'work_after' or mime_type like 'image/%'),
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (issue_id is not null or work_order_id is not null),
  foreign key (organization_id, issue_id)
    references public.issues(organization_id, id) on delete cascade
);

create table public.risk_scores (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_id uuid not null,
  score smallint not null check (score between 0 and 100),
  confidence smallint not null check (confidence between 0 and 100),
  factors jsonb not null check (jsonb_typeof(factors) = 'object'),
  created_at timestamptz not null default now(),
  foreign key (organization_id, asset_id)
    references public.assets(organization_id, id) on delete cascade,
  unique (organization_id, id)
);

create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_id uuid not null,
  risk_score_id uuid not null,
  status text not null default 'pending' check (
    status in ('pending', 'approved', 'rejected')
  ),
  suggested_action text not null check (length(trim(suggested_action)) between 2 and 2000),
  reasons jsonb not null check (jsonb_typeof(reasons) = 'array'),
  decision_comment text check (length(decision_comment) <= 2000),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  check (
    status = 'pending'
    or (
      length(trim(coalesce(decision_comment, ''))) > 0
      and decided_by is not null
      and decided_at is not null
    )
  ),
  created_at timestamptz not null default now(),
  foreign key (organization_id, asset_id)
    references public.assets(organization_id, id) on delete cascade,
  foreign key (organization_id, risk_score_id)
    references public.risk_scores(organization_id, id) on delete restrict,
  unique (organization_id, id)
);

create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_id uuid not null,
  recommendation_id uuid not null,
  status text not null default 'approved' check (
    status in ('approved', 'assigned', 'in_progress', 'proof_submitted', 'closed')
  ),
  assigned_to uuid references auth.users(id) on delete set null,
  description text not null check (length(trim(description)) between 2 and 4000),
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (organization_id, asset_id)
    references public.assets(organization_id, id) on delete restrict,
  foreign key (organization_id, recommendation_id)
    references public.recommendations(organization_id, id) on delete restrict,
  unique (organization_id, id)
);

alter table public.attachments
  add constraint attachments_work_order_org_fk
  foreign key (organization_id, work_order_id)
  references public.work_orders(organization_id, id) on delete cascade;

create table public.work_order_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  work_order_id uuid not null,
  event_type text not null check (
    event_type in ('assigned', 'started', 'proof_submitted', 'verified', 'status_changed', 'commented')
  ),
  note text check (length(note) <= 2000),
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (organization_id, work_order_id)
    references public.work_orders(organization_id, id) on delete cascade,
  unique (organization_id, id)
);

create table public.maintenance_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_id uuid not null,
  work_order_id uuid,
  performed_at timestamptz not null,
  description text not null check (length(trim(description)) between 2 and 4000),
  cost_inr numeric(14, 2) check (cost_inr >= 0),
  created_at timestamptz not null default now(),
  foreign key (organization_id, asset_id)
    references public.assets(organization_id, id) on delete cascade,
  foreign key (organization_id, work_order_id)
    references public.work_orders(organization_id, id),
  unique (organization_id, id)
);

create table public.pilot_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  contact_name text not null check (length(trim(contact_name)) between 2 and 120),
  email text not null check (
    length(email) <= 254 and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  organization_name text not null check (length(trim(organization_name)) between 2 and 160),
  organization_type text not null check (
    organization_type in ('campus', 'township', 'industrial_estate', 'city_body', 'other')
  ),
  estimated_road_km numeric(8, 2) check (estimated_road_km between 0 and 100000),
  message text check (length(message) <= 2000),
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);

create table public.public_rate_limits (
  key_hash text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);

create or replace function public.current_user_organization_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select organization_id
  from public.users_profile
  where user_id = (select auth.uid()) and active
  limit 1
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role
  from public.users_profile
  where user_id = (select auth.uid()) and active
  limit 1
$$;

revoke all on function public.current_user_organization_id() from public;
revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_organization_id() to authenticated;
grant execute on function public.current_user_role() to authenticated;

alter table public.organizations enable row level security;
alter table public.users_profile enable row level security;
alter table public.assets enable row level security;
alter table public.inspections enable row level security;
alter table public.issues enable row level security;
alter table public.attachments enable row level security;
alter table public.risk_scores enable row level security;
alter table public.recommendations enable row level security;
alter table public.work_orders enable row level security;
alter table public.work_order_events enable row level security;
alter table public.maintenance_history enable row level security;
alter table public.pilot_requests enable row level security;
alter table public.audit_log enable row level security;
alter table public.public_rate_limits enable row level security;

grant select, update on public.organizations to authenticated;
grant select, insert, update, delete on public.users_profile to authenticated;
grant select, insert, update, delete on public.assets to authenticated;
grant select, insert, update on public.inspections to authenticated;
grant select, insert, update on public.issues to authenticated;
grant select, insert on public.attachments to authenticated;
grant select, insert, update, delete on public.risk_scores to authenticated;
grant select, insert, update on public.recommendations to authenticated;
grant select, insert, update on public.work_orders to authenticated;
grant select, insert on public.work_order_events to authenticated;
grant select, insert on public.maintenance_history to authenticated;
grant insert on public.pilot_requests to anon, authenticated;
grant select on public.pilot_requests to authenticated;
grant select on public.audit_log to authenticated;

create policy organizations_select_own
  on public.organizations for select to authenticated
  using (id = (select public.current_user_organization_id()));
create policy organizations_update_admin
  on public.organizations for update to authenticated
  using (
    id = (select public.current_user_organization_id())
    and (select public.current_user_role()) = 'admin'
  )
  with check (id = (select public.current_user_organization_id()));

create policy users_profile_select_org
  on public.users_profile for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy users_profile_admin_insert
  on public.users_profile for insert to authenticated
  with check (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) = 'admin'
  );
create policy users_profile_admin_update
  on public.users_profile for update to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) = 'admin'
  )
  with check (organization_id = (select public.current_user_organization_id()));
create policy users_profile_admin_delete
  on public.users_profile for delete to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) = 'admin'
  );

create policy assets_select_org
  on public.assets for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy assets_manage_engineer
  on public.assets for all to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  )
  with check (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  );

create policy inspections_select_org
  on public.inspections for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy inspections_insert_org
  on public.inspections for insert to authenticated
  with check (
    organization_id = (select public.current_user_organization_id())
    and inspector_id = (select auth.uid())
  );
create policy inspections_update_engineer
  on public.inspections for update to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  )
  with check (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  );
create policy inspections_update_own_field_staff
  on public.inspections for update to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and inspector_id = (select auth.uid())
    and (select public.current_user_role()) = 'field_staff'
  )
  with check (
    organization_id = (select public.current_user_organization_id())
    and inspector_id = (select auth.uid())
    and (select public.current_user_role()) = 'field_staff'
  );

create policy issues_select_org
  on public.issues for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy issues_insert_org
  on public.issues for insert to authenticated
  with check (
    organization_id = (select public.current_user_organization_id())
    and reported_by = (select auth.uid())
  );
create policy issues_update_engineer
  on public.issues for update to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  )
  with check (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  );
create policy issues_update_own_new
  on public.issues for update to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and reported_by = (select auth.uid())
    and status = 'new'
    and (select public.current_user_role()) = 'field_staff'
  )
  with check (
    organization_id = (select public.current_user_organization_id())
    and reported_by = (select auth.uid())
    and status = 'new'
    and (select public.current_user_role()) = 'field_staff'
  );

create policy attachments_select_org
  on public.attachments for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy attachments_insert_org
  on public.attachments for insert to authenticated
  with check (
    organization_id = (select public.current_user_organization_id())
    and uploaded_by = (select auth.uid())
  );

create policy risk_scores_select_org
  on public.risk_scores for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy risk_scores_manage_engineer
  on public.risk_scores for all to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  )
  with check (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  );

create policy recommendations_select_org
  on public.recommendations for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy recommendations_manage_engineer
  on public.recommendations for all to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  )
  with check (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  );

create policy work_orders_select_org
  on public.work_orders for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy work_orders_manage_engineer
  on public.work_orders for all to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  )
  with check (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  );

create policy work_order_events_select_org
  on public.work_order_events for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy work_order_events_insert_org
  on public.work_order_events for insert to authenticated
  with check (
    organization_id = (select public.current_user_organization_id())
    and actor_id = (select auth.uid())
    and (
      (select public.current_user_role()) in ('admin', 'engineer')
      or event_type in ('started', 'proof_submitted', 'commented')
    )
  );

create policy maintenance_history_select_org
  on public.maintenance_history for select to authenticated
  using (organization_id = (select public.current_user_organization_id()));
create policy maintenance_history_manage_engineer
  on public.maintenance_history for all to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  )
  with check (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) in ('admin', 'engineer')
  );

create policy pilot_requests_public_insert
  on public.pilot_requests for insert to anon, authenticated
  with check (organization_id is null);
create policy pilot_requests_org_admin_select
  on public.pilot_requests for select to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) = 'admin'
  );

create policy audit_log_admin_select
  on public.audit_log for select to authenticated
  using (
    organization_id = (select public.current_user_organization_id())
    and (select public.current_user_role()) = 'admin'
  );

create or replace function public.log_workflow_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  changed_field text := TG_ARGV[0];
begin
  if to_jsonb(old) -> changed_field is distinct from to_jsonb(new) -> changed_field then
    insert into public.audit_log (
      organization_id, actor_id, action, entity_type, entity_id, old_values, new_values
    )
    values (
      new.organization_id,
      (select auth.uid()),
      TG_TABLE_NAME || '.' || changed_field || '.changed',
      TG_TABLE_NAME,
      new.id,
      jsonb_build_object(changed_field, to_jsonb(old) -> changed_field),
      jsonb_build_object(changed_field, to_jsonb(new) -> changed_field)
    );
  end if;
  return new;
end
$$;

revoke all on function public.log_workflow_change() from public;

create trigger recommendations_status_audit
  after update of status on public.recommendations
  for each row execute function public.log_workflow_change('status');
create trigger work_orders_status_audit
  after update of status on public.work_orders
  for each row execute function public.log_workflow_change('status');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'infra-sight-attachments',
  'infra-sight-attachments',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy infra_sight_storage_read_org
  on storage.objects for select to authenticated
  using (
    bucket_id = 'infra-sight-attachments'
    and (storage.foldername(name))[1] = (select public.current_user_organization_id())::text
  );
create policy infra_sight_storage_upload_org
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'infra-sight-attachments'
    and (storage.foldername(name))[1] = (select public.current_user_organization_id())::text
  );
