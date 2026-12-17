import re
from pathlib import Path


MIGRATION = (
    Path(__file__).parents[1]
    / "migrations"
    / "202612170001_init.sql"
)
WORKFLOW_MIGRATION = (
    Path(__file__).parents[1]
    / "migrations"
    / "202612170002_workflow_functions.sql"
)


def test_every_public_table_in_the_initial_migration_enables_rls():
    sql = MIGRATION.read_text(encoding="utf-8")
    tables = set(re.findall(r"create table public\.(\w+)", sql, re.IGNORECASE))
    rls_tables = set(
        re.findall(
            r"alter table public\.(\w+) enable row level security",
            sql,
            re.IGNORECASE,
        )
    )
    assert tables
    assert tables == rls_tables


def test_operational_policies_scope_access_to_the_current_organization():
    sql = MIGRATION.read_text(encoding="utf-8").lower()
    tables = (
        "organizations",
        "users_profile",
        "assets",
        "inspections",
        "issues",
        "attachments",
        "risk_scores",
        "recommendations",
        "work_orders",
        "work_order_events",
        "maintenance_history",
        "audit_log",
    )
    for table in tables:
        assert f"on public.{table}" in sql
        assert f"public.current_user_organization_id()" in sql


def test_workflow_functions_enforce_roles_proof_and_audit_events():
    sql = WORKFLOW_MIGRATION.read_text(encoding="utf-8").lower()

    assert "public.decide_recommendation" in sql
    assert "issues_status_audit" in sql
    assert "public.current_user_role() <> 'engineer'" in sql
    assert "public.assign_work_order" in sql
    assert "up.role = 'field_staff'" in sql
    assert "public.start_work_order" in sql
    assert "assigned_to = auth.uid()" in sql
    assert "public.submit_work_order_proof" in sql
    assert "a.purpose = 'work_after'" in sql
    assert "public.verify_work_order" in sql
    assert "status = 'proof_submitted'" in sql
    assert "insert into public.maintenance_history" in sql
    assert "revoke insert, update on public.work_orders from public, anon, authenticated" in sql
    assert "revoke insert on public.work_order_events from public, anon, authenticated" in sql
