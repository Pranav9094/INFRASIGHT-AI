revoke insert on public.pilot_requests from public, anon, authenticated;
revoke all on public.public_rate_limits from public, anon, authenticated;
drop policy pilot_requests_public_insert on public.pilot_requests;

create or replace function public.submit_pilot_request(
  p_key_hash text,
  p_contact_name text,
  p_email text,
  p_organization_name text,
  p_organization_type text,
  p_estimated_road_km numeric,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_request_count integer;
  v_request_id uuid;
begin
  if p_key_hash is null or p_key_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid rate-limit key.'
      using errcode = '22023';
  end if;

  delete from public.public_rate_limits
  where window_started_at < now() - interval '2 days';

  insert into public.public_rate_limits (key_hash, window_started_at, request_count)
  values (p_key_hash, now(), 1)
  on conflict (key_hash) do update
  set window_started_at = case
        when public.public_rate_limits.window_started_at <= now() - interval '1 hour' then now()
        else public.public_rate_limits.window_started_at
      end,
      request_count = case
        when public.public_rate_limits.window_started_at <= now() - interval '1 hour' then 1
        else public.public_rate_limits.request_count + 1
      end
  returning request_count into v_request_count;

  if v_request_count > 5 then
    raise exception 'Rate limit exceeded. Try again later.'
      using errcode = 'P0001';
  end if;

  insert into public.pilot_requests (
    contact_name,
    email,
    organization_name,
    organization_type,
    estimated_road_km,
    message
  )
  values (
    p_contact_name,
    p_email,
    p_organization_name,
    p_organization_type,
    p_estimated_road_km,
    p_message
  )
  returning id into v_request_id;

  return v_request_id;
end
$$;

revoke all on function public.submit_pilot_request(text, text, text, text, text, numeric, text) from public;
grant execute on function public.submit_pilot_request(text, text, text, text, text, numeric, text) to anon, authenticated;
