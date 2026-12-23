from alembic import op
import sqlalchemy as sa

revision = "20261029_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "kl_auth_users",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("identifier", sa.String(length=160), nullable=False),
        sa.Column("identifier_key", sa.String(length=160), nullable=False),
        sa.Column("full_name", sa.String(length=160), nullable=False),
        sa.Column("role", sa.String(length=40), nullable=False),
        sa.Column("password_hash", sa.Text(), nullable=True),
        sa.Column("mobile_number", sa.String(length=32), nullable=True),
        sa.Column("mobile_key", sa.String(length=32), nullable=True),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("preferred_language", sa.String(length=10), server_default="en", nullable=False),
        sa.Column("village", sa.String(length=160), nullable=True),
        sa.Column("address", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=20), server_default="active", nullable=False),
        sa.Column("failed_attempts", sa.Integer(), server_default="0", nullable=False),
        sa.Column("locked_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column("otp_hash", sa.String(length=64), nullable=True),
        sa.Column("otp_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("otp_attempts", sa.Integer(), server_default="0", nullable=False),
        sa.Column("otp_destination", sa.String(length=160), nullable=True),
        sa.Column("otp_purpose", sa.String(length=40), nullable=True),
        sa.Column("otp_consumed", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint("status IN ('active', 'pending', 'locked', 'disabled')", name="ck_kl_auth_users_status"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("identifier_key", name="uq_kl_auth_users_identifier_key"),
        sa.UniqueConstraint("mobile_key", name="uq_kl_auth_users_mobile_key"),
    )
    op.create_index("ix_kl_auth_users_role_status", "kl_auth_users", ["role", "status"], unique=False)

    op.create_table(
        "kl_auth_sessions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("refresh_token_hash", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["kl_auth_users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("refresh_token_hash", name="uq_kl_auth_sessions_refresh_hash"),
    )
    op.create_index("ix_kl_auth_sessions_user_expires", "kl_auth_sessions", ["user_id", "expires_at"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_kl_auth_sessions_user_expires", table_name="kl_auth_sessions")
    op.drop_table("kl_auth_sessions")
    op.drop_index("ix_kl_auth_users_role_status", table_name="kl_auth_users")
    op.drop_table("kl_auth_users")
