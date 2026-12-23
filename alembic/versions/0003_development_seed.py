"""Development seed data; never apply in production."""
from alembic import op
from pathlib import Path
import os

revision = "0003_development_seed"
down_revision = "0002_master_data"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if os.getenv('ENVIRONMENT', 'development').lower() != 'development':
        return
    sql_path = Path(__file__).parents[2] / "database" / "sql" / "003_development_seed.sql"
    op.execute(sql_path.read_text())


def downgrade() -> None:
    op.execute("DELETE FROM insurance_policies WHERE policy_number = 'POL-DEMO-001';")
    op.execute("DELETE FROM animals WHERE animal_id = 'KL-A-001';")
    op.execute("DELETE FROM milk_collections WHERE collection_number = 'MC-DEMO-001';")
    op.execute("DELETE FROM farmers WHERE farmer_id = 'KL-F-001';")
    op.execute("DELETE FROM users WHERE email = 'demo.farmer@ksheeralink.local';")
