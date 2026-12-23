"""seed development admin demo accounts

Revision ID: 20261030_0002
Revises: 456776acbc8b
"""
from alembic import op
import sqlalchemy as sa

revision = "20261030_0002"
down_revision = "456776acbc8b"
branch_labels = None
depends_on = None


def upgrade() -> None:
    users = sa.table(
        "kl_auth_users",
        sa.column("id", sa.String()),
        sa.column("identifier", sa.String()),
        sa.column("identifier_key", sa.String()),
        sa.column("full_name", sa.String()),
        sa.column("role", sa.String()),
        sa.column("password_hash", sa.Text()),
        sa.column("email", sa.String()),
        sa.column("status", sa.String()),
    )
    accounts = [
        ("demo-super-admin", "superadmin@ksheeralink.local", "Demo Super Admin", "SUPER_ADMIN", "$argon2id$v=19$m=65536,t=3,p=4$iLrxGQM0E7KEMfb2iGXW6Q$t/ujS377GvhPOrWreH/bpToA/lQ3+jEXmrbWc3BRwAc"),
        ("demo-district-admin", "district.admin@ksheeralink.local", "Demo District Admin", "STATE_KMF_ADMIN", "$argon2id$v=19$m=65536,t=3,p=4$iLrxGQM0E7KEMfb2iGXW6Q$t/ujS377GvhPOrWreH/bpToA/lQ3+jEXmrbWc3BRwAc"),
        ("demo-society-admin", "society.admin@ksheeralink.local", "Demo Society Admin", "SOCIETY_ADMIN", "$argon2id$v=19$m=65536,t=3,p=4$iLrxGQM0E7KEMfb2iGXW6Q$t/ujS377GvhPOrWreH/bpToA/lQ3+jEXmrbWc3BRwAc"),
        ("demo-vet-doctor", "vet.doctor@ksheeralink.local", "Demo Veterinary Doctor", "AI_DOCTOR", "$argon2id$v=19$m=65536,t=3,p=4$c0DNsnTz4d2qHLztbHmByg$p4f0NQxap+iBqVayGH97wBzknHhuQLFuI7zX2JU8XK0"),
        ("demo-insurance-officer", "insurance.officer@ksheeralink.local", "Demo Insurance Officer", "INSURANCE_OFFICER", "$argon2id$v=19$m=65536,t=3,p=4$nCkJzgVYF1rE4axJWxbUlg$bEFtNTOG4xqH7BMXCU40dB6rTs/vwBlbpqoLkf0biY4"),
    ]
    bind = op.get_bind()
    for user_id, identifier, full_name, role, password_hash in accounts:
        exists = bind.execute(sa.text("SELECT 1 FROM kl_auth_users WHERE identifier_key = :identifier_key"), {"identifier_key": identifier.lower()}).first()
        if exists:
            continue
        bind.execute(sa.insert(users).values(
            id=user_id,
            identifier=identifier,
            identifier_key=identifier.lower(),
            full_name=full_name,
            role=role,
            password_hash=password_hash,
            email=identifier,
            status="active",
        ))


def downgrade() -> None:
    bind = op.get_bind()
    bind.execute(sa.text("DELETE FROM kl_auth_users WHERE identifier_key IN (:super_admin, :district_admin, :society_admin, :vet, :insurance)"), {
        "super_admin": "superadmin@ksheeralink.local",
        "district_admin": "district.admin@ksheeralink.local",
        "society_admin": "society.admin@ksheeralink.local",
        "vet": "vet.doctor@ksheeralink.local",
        "insurance": "insurance.officer@ksheeralink.local",
    })
