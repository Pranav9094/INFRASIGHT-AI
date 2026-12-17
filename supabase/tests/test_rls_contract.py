import re
from pathlib import Path


MIGRATION = (
    Path(__file__).parents[1]
    / "migrations"
    / "202612170001_init.sql"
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
