revoke update on public.recommendations from public, anon, authenticated;
revoke insert, update on public.work_orders from public, anon, authenticated;
revoke insert on public.work_order_events from public, anon, authenticated;

drop policy attachments_insert_org on public.attachments;
create policy attachments_insert_org
  on public.attachments for insert to authenticated
  with check (
    organization_id = (select public.current_user_organization_id())
    and uploaded_by = (select auth.uid())
    and (
      (
        purpose = 'work_after'
        and (select public.current_user_role()) = 'field_staff'
        and exists (
          select 1
          from public.work_orders wo
          where wo.id = work_order_id
            and wo.organization_id = attachments.organization_id
            and wo.assigned_to = (select auth.uid())
            and wo.status = 'in_progress'
        )
      )
      or purpose <> 'work_after'
    )
  );

create trigger issues_status_audit
  after update of status on public.issues
  for each row execute function public.log_workflow_change('status');

create or replace function public.decide_recommendation(
  p_recommendation_id uuid,
  p_decision text,
  p_comment text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_organization_id uuid := public.current_user_organization_id();
  v_recommendation public.recommendations%rowtype;
  v_work_order_id uuid;
begin
  if v_organization_id is null
    or public.current_user_role() <> 'engineer'
  then
    raise exception 'Only an active organization engineer can decide recommendations.'
      using errcode = '42501';
  end if;

  if p_decision is null or p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected.'
      using errcode = '22023';
  end if;
  if p_comment is null or length(trim(p_comment)) not between 1 and 2000 then
    raise exception 'A decision comment of 1 to 2000 characters is required.'
      using errcode = '22023';
  end if;

  update public.recommendations
  set status = p_decision,
      decision_comment = trim(p_comment),
      decided_by = auth.uid(),
      decided_at = now()
  where id = p_recommendation_id
    and organization_id = v_organization_id
    and status = 'pending'
  returning * into v_recommendation;

  if not found then
    raise exception 'Recommendation not found or already decided.'
      using errcode = 'P0002';
  end if;

  if p_decision = 'approved' then
    insert into public.work_orders (
      organization_id,
      asset_id,
      recommendation_id,
      description
    )
    values (
      v_organization_id,
      v_recommendation.asset_id,
      v_recommendation.id,
      v_recommendation.suggested_action
    )
    returning id into v_work_order_id;

    insert into public.work_order_events (
      organization_id,
      work_order_id,
      event_type,
      note,
      actor_id
    )
    values (
      v_organization_id,
      v_work_order_id,
      'status_changed',
      'Created after engineer approval.',
      auth.uid()
    );
    return v_work_order_id;
  end if;

  return null;
end
$$;

create or replace function public.assign_work_order(
  p_work_order_id uuid,
  p_assigned_to uuid,
  p_comment text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_organization_id uuid := public.current_user_organization_id();
  v_work_order public.work_orders%rowtype;
begin
  if v_organization_id is null
    or public.current_user_role() <> 'engineer'
  then
    raise exception 'Only an active organization engineer can assign work.'
      using errcode = '42501';
  end if;
  if not exists (
    select 1
    from public.users_profile up
    where up.user_id = p_assigned_to
      and up.organization_id = v_organization_id
      and up.role = 'field_staff'
      and up.active
  ) then
    raise exception 'Choose an active field staff member from this organization.'
      using errcode = '22023';
  end if;
  if p_comment is not null and length(p_comment) > 2000 then
    raise exception 'Assignment comment cannot exceed 2000 characters.'
      using errcode = '22023';
  end if;

  update public.work_orders
  set status = 'assigned',
      assigned_to = p_assigned_to
  where id = p_work_order_id
    and organization_id = v_organization_id
    and status = 'approved'
  returning * into v_work_order;

  if not found then
    raise exception 'Approved work order not found.'
      using errcode = 'P0002';
  end if;

  insert into public.work_order_events (
    organization_id,
    work_order_id,
    event_type,
    note,
    actor_id
  )
  values (
    v_organization_id,
    v_work_order.id,
    'assigned',
    nullif(trim(p_comment), ''),
    auth.uid()
  );
  return v_work_order.id;
end
$$;

create or replace function public.start_work_order(
  p_work_order_id uuid,
  p_comment text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_organization_id uuid := public.current_user_organization_id();
  v_work_order public.work_orders%rowtype;
begin
  if v_organization_id is null
    or public.current_user_role() <> 'field_staff'
  then
    raise exception 'Only active field staff can start assigned work.'
      using errcode = '42501';
  end if;
  if p_comment is not null and length(p_comment) > 2000 then
    raise exception 'Work note cannot exceed 2000 characters.'
      using errcode = '22023';
  end if;

  update public.work_orders
  set status = 'in_progress'
  where id = p_work_order_id
    and organization_id = v_organization_id
    and assigned_to = auth.uid()
    and status = 'assigned'
  returning * into v_work_order;

  if not found then
    raise exception 'Assigned work order not found or not ready to start.'
      using errcode = 'P0002';
  end if;

  insert into public.work_order_events (
    organization_id,
    work_order_id,
    event_type,
    note,
    actor_id
  )
  values (
    v_organization_id,
    v_work_order.id,
    'started',
    nullif(trim(p_comment), ''),
    auth.uid()
  );
  return v_work_order.id;
end
$$;

create or replace function public.submit_work_order_proof(
  p_work_order_id uuid,
  p_attachment_id uuid,
  p_comment text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_organization_id uuid := public.current_user_organization_id();
  v_work_order public.work_orders%rowtype;
begin
  if v_organization_id is null
    or public.current_user_role() <> 'field_staff'
  then
    raise exception 'Only active field staff can submit work proof.'
      using errcode = '42501';
  end if;
  if p_comment is null or length(trim(p_comment)) not between 1 and 2000 then
    raise exception 'A work note of 1 to 2000 characters is required.'
      using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.attachments a
    where a.id = p_attachment_id
      and a.organization_id = v_organization_id
      and a.work_order_id = p_work_order_id
      and a.purpose = 'work_after'
      and a.uploaded_by = auth.uid()
      and a.mime_type in ('image/jpeg', 'image/png', 'image/webp')
  ) then
    raise exception 'A valid after photo attached to this work order is required.'
      using errcode = '22023';
  end if;

  update public.work_orders
  set status = 'proof_submitted'
  where id = p_work_order_id
    and organization_id = v_organization_id
    and assigned_to = auth.uid()
    and status = 'in_progress'
  returning * into v_work_order;

  if not found then
    raise exception 'Assigned work order not found or not ready for proof.'
      using errcode = 'P0002';
  end if;

  insert into public.work_order_events (
    organization_id,
    work_order_id,
    event_type,
    note,
    actor_id
  )
  values (
    v_organization_id,
    v_work_order.id,
    'proof_submitted',
    trim(p_comment),
    auth.uid()
  );
  return v_work_order.id;
end
$$;

create or replace function public.verify_work_order(
  p_work_order_id uuid,
  p_comment text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_organization_id uuid := public.current_user_organization_id();
  v_work_order public.work_orders%rowtype;
begin
  if v_organization_id is null
    or public.current_user_role() <> 'engineer'
  then
    raise exception 'Only an active organization engineer can verify work.'
      using errcode = '42501';
  end if;
  if p_comment is null or length(trim(p_comment)) not between 1 and 2000 then
    raise exception 'A verification comment of 1 to 2000 characters is required.'
      using errcode = '22023';
  end if;

  update public.work_orders wo
  set status = 'closed',
      closed_at = now(),
      verified_by = auth.uid()
  where wo.id = p_work_order_id
    and wo.organization_id = v_organization_id
    and wo.status = 'proof_submitted'
    and exists (
      select 1
      from public.attachments a
      where a.organization_id = wo.organization_id
        and a.work_order_id = wo.id
        and a.purpose = 'work_after'
        and a.mime_type in ('image/jpeg', 'image/png', 'image/webp')
    )
  returning wo.* into v_work_order;

  if not found then
    raise exception 'Work order must have submitted proof before verification.'
      using errcode = 'P0002';
  end if;

  insert into public.work_order_events (
    organization_id,
    work_order_id,
    event_type,
    note,
    actor_id
  )
  values (
    v_organization_id,
    v_work_order.id,
    'verified',
    trim(p_comment),
    auth.uid()
  );

  insert into public.maintenance_history (
    organization_id,
    asset_id,
    work_order_id,
    performed_at,
    description
  )
  values (
    v_organization_id,
    v_work_order.asset_id,
    v_work_order.id,
    now(),
    trim(p_comment)
  );
  return v_work_order.id;
end
$$;

revoke all on function public.decide_recommendation(uuid, text, text) from public;
revoke all on function public.assign_work_order(uuid, uuid, text) from public;
revoke all on function public.start_work_order(uuid, text) from public;
revoke all on function public.submit_work_order_proof(uuid, uuid, text) from public;
revoke all on function public.verify_work_order(uuid, text) from public;

grant execute on function public.decide_recommendation(uuid, text, text) to authenticated;
grant execute on function public.assign_work_order(uuid, uuid, text) to authenticated;
grant execute on function public.start_work_order(uuid, text) to authenticated;
grant execute on function public.submit_work_order_proof(uuid, uuid, text) to authenticated;
grant execute on function public.verify_work_order(uuid, text) to authenticated;
