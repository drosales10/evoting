"""HUB voting types, contest mode and second convocation.

Revision ID: 0018_hub_voting_rules
Revises: 0017_member_documents
Create Date: 2026-12-26
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0018_hub_voting_rules"
down_revision: str | None = "0017_member_documents"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "organizations",
        sa.Column(
            "voting_member_types",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[\"Activo\", \"Asociado\"]'::jsonb"),
        ),
    )
    op.add_column(
        "elections",
        sa.Column(
            "contest_mode",
            sa.String(length=20),
            nullable=False,
            server_default="BOARD_SLATE",
        ),
    )
    op.add_column(
        "elections",
        sa.Column(
            "convocation_round",
            sa.Integer(),
            nullable=False,
            server_default="1",
        ),
    )
    op.add_column(
        "elections",
        sa.Column("parent_election_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "elections",
        sa.Column("deserted_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_elections_parent_election_id",
        "elections",
        "elections",
        ["parent_election_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index(
        "ix_elections_parent_election_id",
        "elections",
        ["parent_election_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_elections_parent_election_id", table_name="elections")
    op.drop_constraint("fk_elections_parent_election_id", "elections", type_="foreignkey")
    op.drop_column("elections", "deserted_at")
    op.drop_column("elections", "parent_election_id")
    op.drop_column("elections", "convocation_round")
    op.drop_column("elections", "contest_mode")
    op.drop_column("organizations", "voting_member_types")
