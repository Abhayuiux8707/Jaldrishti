"""Authority accounts, audit log, incident assignments and notes."""
import sqlalchemy as sa
from alembic import op

revision = "0002_authority_accounts"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def _ts(name, nullable=False):
    return sa.Column(name, sa.DateTime(timezone=True), nullable=nullable)


def upgrade():
    existing = set(sa.inspect(op.get_bind()).get_table_names())
    if "users" not in existing:
        op.create_table("users", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("email", sa.String(200), nullable=False, unique=True),
                        sa.Column("display_name", sa.String(120), nullable=False), sa.Column("password_hash", sa.String(300), nullable=False),
                        sa.Column("role", sa.String(24), nullable=False), sa.Column("organisation", sa.String(160), nullable=False, server_default=""),
                        sa.Column("active", sa.Boolean(), nullable=False, server_default=sa.true()), _ts("created_at"), _ts("last_login_at", True))
        op.create_index("ix_users_email", "users", ["email"])
    if "audit_log" not in existing:
        op.create_table("audit_log", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("actor_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=True),
                        sa.Column("actor_name", sa.String(120), nullable=False), sa.Column("actor_role", sa.String(24), nullable=False), sa.Column("action", sa.String(60), nullable=False),
                        sa.Column("entity_type", sa.String(40), nullable=False), sa.Column("entity_id", sa.String(64)), sa.Column("details", sa.JSON(), nullable=False), _ts("created_at"))
        op.create_index("ix_audit_entity", "audit_log", ["entity_type", "entity_id"])
        op.create_index("ix_audit_created", "audit_log", ["created_at"])
    if "incident_assignments" not in existing:
        op.create_table("incident_assignments", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("report_id", sa.Uuid(), sa.ForeignKey("reports.id", ondelete="CASCADE"), nullable=False),
                        sa.Column("team", sa.String(160), nullable=False), sa.Column("note", sa.Text(), nullable=False), sa.Column("assigned_by", sa.String(120), nullable=False),
                        sa.Column("active", sa.Boolean(), nullable=False), _ts("created_at"))
        op.create_index("ix_incident_assignments_report_id", "incident_assignments", ["report_id"])
    if "incident_notes" not in existing:
        op.create_table("incident_notes", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("report_id", sa.Uuid(), sa.ForeignKey("reports.id", ondelete="CASCADE"), nullable=False),
                        sa.Column("author", sa.String(120), nullable=False), sa.Column("body", sa.Text(), nullable=False), _ts("created_at"))
        op.create_index("ix_incident_notes_report_id", "incident_notes", ["report_id"])


def downgrade():
    for table in ("incident_notes", "incident_assignments", "audit_log", "users"):
        op.drop_table(table)
