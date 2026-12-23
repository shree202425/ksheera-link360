"""Bridge the legacy stamped development revision into the backend chain."""
from alembic import op

revision = "0003_development_seed"
down_revision = "20261030_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
