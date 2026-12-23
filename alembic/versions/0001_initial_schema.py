"""Initial KsheeraLink 360 PostgreSQL schema.

The production backend can replace this SQL execution with SQLAlchemy operations
while preserving this revision boundary.
"""
from alembic import op
from pathlib import Path

revision = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    sql_path = Path(__file__).parents[2] / "database" / "sql" / "001_initial_schema.sql"
    op.execute(sql_path.read_text())


def downgrade() -> None:
    # Initial schema rollback is intentionally disabled; restore from a verified backup instead.
    pass
