"""Repair databases stamped at the legacy revision without backend tables."""
from alembic import op

revision = "0004_repair_schema"
down_revision = "0003_development_seed"
branch_labels = None
depends_on = None


def upgrade() -> None:
    from app.database.base import Base
    Base.metadata.create_all(bind=op.get_bind(), checkfirst=True)


def downgrade() -> None:
    pass
