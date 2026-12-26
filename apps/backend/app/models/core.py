from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import (
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    LargeBinary,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class CreatedAtMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )


class Organization(CreatedAtMixin, Base):
    __tablename__ = "organizations"

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    slug: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    geojson: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    voting_member_types: Mapped[list[Any]] = mapped_column(
        JSONB,
        nullable=False,
        server_default=text("'[\"Activo\", \"Asociado\"]'::jsonb"),
    )


class Member(CreatedAtMixin, Base):
    __tablename__ = "members"
    __table_args__ = (
        UniqueConstraint("organization_id", "email", name="uq_members_organization_email"),
        UniqueConstraint("organization_id", "dni", name="uq_members_organization_dni"),
        UniqueConstraint(
            "organization_id", "registry_code", name="uq_members_organization_registry_code"
        ),
        Index("ix_members_organization_status", "organization_id", "status"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    dni: Mapped[str] = mapped_column(String(50), nullable=False)
    registry_code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="ACTIVE")
    member_type: Mapped[str | None] = mapped_column(String(50), nullable=True)
    membership_months: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    decade: Mapped[int | None] = mapped_column(Integer, nullable=True)
    graduation_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    semester: Mapped[str | None] = mapped_column(String(10), nullable=True)
    sex: Mapped[str | None] = mapped_column(String(10), nullable=True)
    alive: Mapped[bool | None] = mapped_column(nullable=True)
    section: Mapped[str | None] = mapped_column(String(100), nullable=True)
    location: Mapped[str | None] = mapped_column(String(50), nullable=True)
    region: Mapped[str | None] = mapped_column(String(100), nullable=True)
    region_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("electoral_regions.id", ondelete="SET NULL"),
        nullable=True,
    )
    state_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("electoral_states.id", ondelete="SET NULL"),
        nullable=True,
    )
    municipality_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("electoral_municipalities.id", ondelete="SET NULL"),
        nullable=True,
    )
    polling_place_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("electoral_polling_places.id", ondelete="SET NULL"),
        nullable=True,
    )
    title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    university: Mapped[str | None] = mapped_column(String(255), nullable=True)
    mention: Mapped[str | None] = mapped_column(Text, nullable=True)
    graduation_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    photo_data: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    photo_content_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    photo_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    photo_sha256: Mapped[str | None] = mapped_column(String(64), nullable=True)
    photo_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    biography: Mapped[str | None] = mapped_column(Text, nullable=True)


class MemberDocument(CreatedAtMixin, Base):
    __tablename__ = "member_documents"
    __table_args__ = (Index("ix_member_documents_member", "organization_id", "member_id"),)

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    member_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("members.id", ondelete="CASCADE"),
        nullable=False,
    )
    kind: Mapped[str] = mapped_column(String(32), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    content_type: Mapped[str] = mapped_column(String(100), nullable=False)
    data: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)


class Election(CreatedAtMixin, Base):
    __tablename__ = "elections"
    __table_args__ = (Index("ix_elections_organization_status", "organization_id", "status"),)

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    voting_type: Mapped[str] = mapped_column(String(50), nullable=False, default="SLATE_PLURALITY")
    start_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    quorum_threshold_pct: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, default=Decimal("30.00")
    )
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="DRAFT")
    scope_level: Mapped[str] = mapped_column(String(20), nullable=False, default="NATIONAL")
    region_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("electoral_regions.id", ondelete="SET NULL"),
        nullable=True,
    )
    state_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("electoral_states.id", ondelete="SET NULL"),
        nullable=True,
    )
    public_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    signing_public_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    frozen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    activated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    contest_mode: Mapped[str] = mapped_column(String(20), nullable=False, default="BOARD_SLATE")
    convocation_round: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    parent_election_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("elections.id", ondelete="SET NULL"),
        nullable=True,
    )
    deserted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Position(CreatedAtMixin, Base):
    __tablename__ = "positions"
    __table_args__ = (UniqueConstraint("election_id", "code", name="uq_positions_election_code"),)

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    election_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("elections.id"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    is_required: Mapped[bool] = mapped_column(nullable=False, default=True)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class Slate(CreatedAtMixin, Base):
    __tablename__ = "slates"
    __table_args__ = (
        UniqueConstraint("election_id", "name", name="uq_slates_election_name"),
        Index("ix_slates_organization_status", "organization_id", "status"),
        Index("ix_slates_proxy_member_id", "proxy_member_id"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    election_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("elections.id"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    slogan: Mapped[str | None] = mapped_column(String(255), nullable=True)
    logo_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    work_plan_pdf_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    video_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    proxy_member_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("members.id"),
        nullable=True,
    )
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="PENDING")
    validation_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)


class Candidate(CreatedAtMixin, Base):
    __tablename__ = "candidates"
    __table_args__ = (
        UniqueConstraint("slate_id", "position_id", name="uq_candidates_slate_position"),
        Index("ix_candidates_member_id", "member_id"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    slate_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("slates.id", ondelete="CASCADE"),
        nullable=False,
    )
    position_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("positions.id"),
        nullable=False,
    )
    member_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("members.id"),
        nullable=False,
    )
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    photo_url: Mapped[str | None] = mapped_column(Text, nullable=True)


class MemberElectionStatus(CreatedAtMixin, Base):
    __tablename__ = "member_election_status"
    __table_args__ = (
        UniqueConstraint("election_id", "member_id", name="uq_member_election_status"),
        Index("ix_member_election_status_organization", "organization_id", "election_id"),
        Index("ix_member_election_status_member_id", "member_id"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    election_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("elections.id"),
        nullable=False,
    )
    member_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("members.id"),
        nullable=False,
    )
    eligible: Mapped[bool] = mapped_column(nullable=False, default=False)
    eligibility_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    has_voted: Mapped[bool] = mapped_column(nullable=False, default=False)
    voted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class EncryptedBallot(CreatedAtMixin, Base):
    __tablename__ = "encrypted_ballots"
    __table_args__ = (
        UniqueConstraint("election_id", "receipt_hash", name="uq_encrypted_ballots_receipt"),
        Index("ix_encrypted_ballots_organization_election", "organization_id", "election_id"),
        Index("ix_encrypted_ballots_receipt_hash", "receipt_hash"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    election_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("elections.id"),
        nullable=False,
    )
    encrypted_payload: Mapped[str] = mapped_column(Text, nullable=False)
    receipt_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    zkp_proof: Mapped[str | None] = mapped_column(Text, nullable=True)
    key_version: Mapped[str | None] = mapped_column(String(50), nullable=True)
    qr_payload: Mapped[str | None] = mapped_column(Text, nullable=True)


class AuditLog(CreatedAtMixin, Base):
    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_logs_organization_created", "organization_id", "created_at"),)

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    event_type: Mapped[str] = mapped_column(String(100), nullable=False)
    actor_id_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    details: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    prev_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    entry_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)


class ElectionTally(CreatedAtMixin, Base):
    __tablename__ = "election_tallies"
    __table_args__ = (
        UniqueConstraint("election_id", name="uq_election_tallies_election"),
        Index("ix_election_tallies_organization", "organization_id", "election_id"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    election_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("elections.id"),
        nullable=False,
    )
    artifact_sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    signature: Mapped[str] = mapped_column(Text, nullable=False)
    artifact: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    eligible_member_count: Mapped[int] = mapped_column(Integer, nullable=False)
    voted_member_count: Mapped[int] = mapped_column(Integer, nullable=False)
    ballot_count: Mapped[int] = mapped_column(Integer, nullable=False)
    quorum_required: Mapped[int] = mapped_column(Integer, nullable=False)
    quorum_met: Mapped[bool] = mapped_column(nullable=False)
    pilot_override: Mapped[bool] = mapped_column(nullable=False, default=False)
    acta: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    first_approver_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    second_approver_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)


class BallotIssuanceToken(CreatedAtMixin, Base):
    __tablename__ = "ballot_issuance_tokens"
    __table_args__ = (
        UniqueConstraint("token_hash", name="uq_ballot_issuance_token_hash"),
        Index("ix_ballot_issuance_election_member", "election_id", "member_id"),
        Index("ix_ballot_issuance_tokens_member_id", "member_id"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    election_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("elections.id"),
        nullable=False,
    )
    member_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("members.id"),
        nullable=False,
    )
    token_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ElectionTallyProposal(CreatedAtMixin, Base):
    __tablename__ = "election_tally_proposals"
    __table_args__ = (
        UniqueConstraint("election_id", name="uq_election_tally_proposals_election"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    election_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("elections.id"),
        nullable=False,
    )
    artifact: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    signature: Mapped[str] = mapped_column(Text, nullable=False)
    artifact_sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    proposer_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    reason: Mapped[str] = mapped_column(String(255), nullable=False)
    pilot_override: Mapped[bool] = mapped_column(nullable=False, default=False)


class ElectoralRegion(CreatedAtMixin, Base):
    __tablename__ = "electoral_regions"
    __table_args__ = (
        UniqueConstraint("organization_id", "code", name="uq_electoral_regions_org_code"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    geojson: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)


class ElectoralState(CreatedAtMixin, Base):
    __tablename__ = "electoral_states"
    __table_args__ = (
        UniqueConstraint("organization_id", "code", name="uq_electoral_states_org_code"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    region_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("electoral_regions.id", ondelete="CASCADE"),
        nullable=False,
    )
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    geojson: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)


class ElectoralMunicipality(CreatedAtMixin, Base):
    __tablename__ = "electoral_municipalities"
    __table_args__ = (
        UniqueConstraint("organization_id", "code", name="uq_electoral_municipalities_org_code"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    state_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("electoral_states.id", ondelete="CASCADE"),
        nullable=False,
    )
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    geojson: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)


class ElectoralPollingPlace(CreatedAtMixin, Base):
    __tablename__ = "electoral_polling_places"
    __table_args__ = (
        UniqueConstraint("organization_id", "code", name="uq_electoral_polling_places_org_code"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    municipality_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("electoral_municipalities.id", ondelete="CASCADE"),
        nullable=False,
    )
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    geojson: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)


class ElectionBroadcast(CreatedAtMixin, Base):
    """One YouTube ceremony stream per election (close → keys → publish)."""

    __tablename__ = "election_broadcasts"
    __table_args__ = (
        UniqueConstraint("election_id", name="uq_election_broadcasts_election"),
        Index("ix_election_broadcasts_organization", "organization_id"),
    )

    id: Mapped[UUID] = mapped_column(PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4)
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
    )
    election_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("elections.id", ondelete="CASCADE"),
        nullable=False,
    )
    youtube_url: Mapped[str] = mapped_column(Text, nullable=False)
    youtube_video_id: Mapped[str] = mapped_column(String(64), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="SCHEDULED")
    scheduled_start_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    went_live_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    artifact_sha256: Mapped[str | None] = mapped_column(String(64), nullable=True)
    milestones: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONB, nullable=False, server_default=text("'[]'::jsonb")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )
