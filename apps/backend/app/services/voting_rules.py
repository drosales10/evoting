"""Organization voting types, roster freeze lock and uninominal slate checks."""

from __future__ import annotations

from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Candidate, Election, Organization, Position, Slate, StatuteConsultation
from app.services.member_metrics import (
    DEFAULT_VOTING_MEMBER_TYPES,
    normalize_voting_member_types,
    require_declared_member_type,
    voting_type_keys,
)

ROSTER_LOCK_STATUSES = frozenset({"FREEZE", "ACTIVE", "CLOSED", "DESERTED"})
UNINOMINAL_MODE = "UNINOMINAL"
BOARD_SLATE_MODE = "BOARD_SLATE"
FIRST_CONVOCATION_QUORUM = "30.00"
SECOND_CONVOCATION_QUORUM = "15.00"
SECOND_CONVOCATION_DAYS = 15


async def load_voting_member_types(
    session: AsyncSession,
    organization_id: UUID,
) -> tuple[str, ...]:
    organization = await session.get(Organization, organization_id)
    raw = organization.voting_member_types if organization is not None else None
    if isinstance(raw, list):
        return normalize_voting_member_types(str(item) for item in raw)
    return DEFAULT_VOTING_MEMBER_TYPES


async def roster_is_locked(session: AsyncSession, organization_id: UUID) -> bool:
    election_locked = await session.scalar(
        select(func.count())
        .select_from(Election)
        .where(
            Election.organization_id == organization_id,
            Election.status.in_(tuple(ROSTER_LOCK_STATUSES)),
        )
    )
    if int(election_locked or 0) > 0:
        return True
    statute_locked = await session.scalar(
        select(func.count())
        .select_from(StatuteConsultation)
        .where(
            StatuteConsultation.organization_id == organization_id,
            StatuteConsultation.status.in_(tuple(ROSTER_LOCK_STATUSES)),
        )
    )
    return int(statute_locked or 0) > 0


async def require_roster_unlocked(session: AsyncSession, organization_id: UUID) -> None:
    if await roster_is_locked(session, organization_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "El padrón está en veda: hay un proceso congelado, activo o cerrado "
                "sin acta publicada. No se pueden alterar correos, documentos ni el registro."
            ),
        )


def declared_member_type_or_422(member_type: str | None) -> str:
    try:
        return require_declared_member_type(member_type)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


async def validate_uninominal_structure(
    session: AsyncSession,
    *,
    organization_id: UUID,
    election: Election,
) -> None:
    if election.contest_mode != UNINOMINAL_MODE:
        return
    positions = list(
        (await session.scalars(select(Position).where(Position.election_id == election.id))).all()
    )
    if len(positions) != 1 or not positions[0].is_required:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Una elección uninominal exige exactamente un cargo obligatorio "
                "y planchas unipersonales"
            ),
        )
    slates = list(
        (
            await session.scalars(
                select(Slate).where(
                    Slate.organization_id == organization_id,
                    Slate.election_id == election.id,
                )
            )
        ).all()
    )
    for slate in slates:
        candidate_count = int(
            (
                await session.execute(
                    select(func.count())
                    .select_from(Candidate)
                    .where(Candidate.slate_id == slate.id)
                )
            ).scalar_one()
        )
        if candidate_count != 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"La plancha '{slate.name}' debe tener exactamente un candidato "
                    "en una elección uninominal"
                ),
            )


def voting_sql_keys(voting_types: tuple[str, ...]) -> tuple[str, ...]:
    return tuple(sorted(voting_type_keys(voting_types)))
