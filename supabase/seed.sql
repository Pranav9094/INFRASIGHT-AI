-- Synthetic development fixtures only. Do not use as customer or production data.
insert into public.organizations (id, name, organization_type)
values ('00000000-0000-4000-8000-000000000001', 'Sample campus', 'campus')
on conflict (id) do nothing;

insert into public.assets (
  id, organization_id, asset_code, asset_type, name, zone, geometry, data_source
)
values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'RD-004', 'road', 'Campus loop · Segment 04', 'North zone', null, 'Sample data'),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001', 'DR-012', 'drainage', 'North drain · Reach 12', 'Zone B', null, 'Sample data'),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001', 'RD-009', 'road', 'East access road · Segment 09', 'East zone', null, 'Sample data'),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000001', 'DR-006', 'drainage', 'West outfall · Reach 06', 'West zone', null, 'Sample data'),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000001', 'RD-002', 'road', 'South service lane · Segment 02', 'South zone', null, 'Sample data')
on conflict (id) do nothing;
