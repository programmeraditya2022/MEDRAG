"""Phase 9 reviewed profiles and encrypted originals."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB


revision = "9a0bf119cde1"
down_revision = "43cbd9f838c7"
branch_labels = None
depends_on = None


def pk():
    return sa.Column(
        "id",
        sa.Integer,
        primary_key=True,
    )


def fk(name, target, nullable=False, unique=False):
    return sa.Column(
        name,
        sa.Integer,
        sa.ForeignKey(target + ".id"),
        nullable=nullable,
        unique=unique,
    )


def col(name, kind):
    return sa.Column(name, kind, nullable=False)


def created():
    return sa.Column(
        "created_at",
        sa.DateTime(timezone=True),
        server_default=sa.func.now(),
        nullable=False,
    )


def upgrade():
    op.create_table(
        "original_images",
        pk(),
        fk("patient_id", "patients"),
        fk("prescription_id", "prescriptions", True, True),
        fk("scan_id", "packaging_scans", True, True),
        col("digest", sa.String(64)),
        col("wrapped_key", sa.LargeBinary),
        col("nonce", sa.LargeBinary),
        col("ciphertext", sa.LargeBinary),
        created(),
        sa.CheckConstraint(
            "num_nonnulls(prescription_id, scan_id) = 1",
            name="ck_original_one_source",
        ),
        sa.CheckConstraint(
            "octet_length(nonce) = 12",
            name="ck_original_nonce",
        ),
    )

    op.create_index(
        "ix_original_images_patient_id",
        "original_images",
        ["patient_id"],
    )

    op.create_table(
        "medication_profiles",
        pk(),
        fk("patient_id", "patients"),
        fk("item_id", "prescription_items", unique=True),
        fk("verification_id", "medicine_verifications", True),
        col("state", sa.String(16)),
        col("version", sa.Integer),
        col("shared", sa.Boolean),
        col("details", JSONB),
        col("evidence", JSONB),
        created(),
        sa.CheckConstraint(
            "state IN ('draft','confirmed','rejected','discontinued')",
            name="ck_profile_state",
        ),
        sa.CheckConstraint(
            "version > 0",
            name="ck_profile_version",
        ),
        sa.CheckConstraint(
            "NOT shared OR state = 'confirmed'",
            name="ck_profile_share",
        ),
    )

    op.create_index(
        "ix_medication_profiles_patient_id",
        "medication_profiles",
        ["patient_id"],
    )

    op.create_table(
        "medication_profile_revisions",
        pk(),
        fk("profile_id", "medication_profiles"),
        fk("actor_id", "users"),
        col("version", sa.Integer),
        col("action", sa.String(24)),
        col("reason", sa.String(500)),
        col("snapshot", JSONB),
        created(),
        sa.UniqueConstraint(
            "profile_id",
            "version",
            name="uq_profile_revision",
        ),
    )

    op.execute("""
        CREATE FUNCTION medrag_reject_revision_edit()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
            RAISE EXCEPTION 'Profile history is append-only';
        END;
        $$
    """)

    op.execute("""
        CREATE TRIGGER protect_profile_history
        BEFORE UPDATE OR DELETE
        ON medication_profile_revisions
        FOR EACH ROW
        EXECUTE FUNCTION medrag_reject_revision_edit()
    """)


def downgrade():
    connection = op.get_bind()

    for table in (
        "medication_profile_revisions",
        "medication_profiles",
        "original_images",
    ):
        exists = connection.execute(
            sa.text(
                "SELECT EXISTS (SELECT 1 FROM " + table + ")"
            )
        ).scalar()

        if exists:
            raise RuntimeError(
                "Phase 9 contains data. Downgrade blocked."
            )

    op.drop_table("medication_profile_revisions")
    op.execute("DROP FUNCTION medrag_reject_revision_edit()")
    op.drop_table("medication_profiles")
    op.drop_table("original_images")