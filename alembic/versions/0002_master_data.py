"""KsheeraLink master data revision."""
from alembic import op
from pathlib import Path

revision = "0002_master_data"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    sql_path = Path(__file__).parents[2] / "database" / "sql" / "002_master_data.sql"
    op.execute(sql_path.read_text())


def downgrade() -> None:
    # Master-data rollback is intentionally reviewed per environment.
    pass
