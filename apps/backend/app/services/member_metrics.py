"""Aggregate roster metrics and statutory voting eligibility (estatus vs tipo).

HUB AgroForest Venezuela (Estatutos arts. 9 y 11; Reglamento Electoral art. 8):
votan los tipos Activo y Asociado. El tipo vacío no confiere voto.

La lista de tipos con voto es configurable por organización
(`organizations.voting_member_types`). El catálogo de membresía del HUB es
Activo, Asociado, Aspirante y Honorario. Los registros sin tipo se cuentan
como «Sin tipo» y no votan.
"""

from __future__ import annotations

from collections.abc import Iterable, Sequence
from dataclasses import dataclass

# Categorías estatutarias de membresía (columna Tipo). Distintas del estatus ACTIVE/INACTIVE.
KNOWN_MEMBER_TYPES: tuple[str, ...] = (
    "Activo",
    "Asociado",
    "Aspirante",
    "Honorario",
)

UNTITLED_MEMBER_TYPE = "Sin tipo"

DEFAULT_VOTING_MEMBER_TYPES: tuple[str, ...] = ("Activo", "Asociado")

# Compatibilidad con importaciones antiguas; la regla viva sale de la organización.
VOTING_MEMBER_TYPE_KEYS: frozenset[str] = frozenset(
    label.casefold() for label in DEFAULT_VOTING_MEMBER_TYPES
)

DECLARED_MEMBER_TYPE_ERROR = (
    "El tipo de miembro debe ser Activo, Asociado, Aspirante u Honorario"
)


def normalize_member_type_label(raw: str | None) -> str:
    text = (raw or "").strip()
    return text if text else UNTITLED_MEMBER_TYPE


def canonical_member_type(raw: str | None) -> str | None:
    """Return the catalog label when Tipo matches a HUB category."""
    label = (raw or "").strip()
    if not label:
        return None
    key = label.casefold()
    for known in KNOWN_MEMBER_TYPES:
        if known.casefold() == key:
            return known
    return None


def normalize_voting_member_types(raw: Iterable[str] | None) -> tuple[str, ...]:
    """Return unique voting types, preserving first-seen capitalization."""
    seen: set[str] = set()
    ordered: list[str] = []
    for item in raw or ():
        label = (item or "").strip()
        if not label:
            continue
        key = label.casefold()
        if key in seen:
            continue
        seen.add(key)
        ordered.append(label)
    return tuple(ordered) if ordered else DEFAULT_VOTING_MEMBER_TYPES


def voting_type_keys(voting_types: Sequence[str] | None = None) -> frozenset[str]:
    labels = normalize_voting_member_types(voting_types)
    return frozenset(label.casefold() for label in labels)


def member_type_grants_vote(
    member_type: str | None,
    voting_types: Sequence[str] | None = None,
) -> bool:
    """Return whether Tipo confers electoral vote.

    Blank/null Tipo never votes: the roster must declare a category.
    """
    label = normalize_member_type_label(member_type)
    if label == UNTITLED_MEMBER_TYPE:
        return False
    return label.casefold() in voting_type_keys(voting_types)


def require_declared_member_type(member_type: str | None) -> str:
    """Reject empty or obsolete Tipo on create, update or import."""
    label = (member_type or "").strip()
    if not label:
        raise ValueError("El tipo de miembro es obligatorio")
    canonical = canonical_member_type(label)
    if canonical is None:
        raise ValueError(DECLARED_MEMBER_TYPE_ERROR)
    return canonical


@dataclass(frozen=True, slots=True)
class VoterEligibilityDecision:
    eligible: bool
    reason: str


def evaluate_voter_eligibility(
    *,
    status: str,
    alive: bool | None,
    member_type: str | None,
    voting_types: Sequence[str] | None = None,
) -> VoterEligibilityDecision:
    """Decide snapshot eligibility: ACTIVE + vivo + tipo con derecho a voto."""
    status_value = (status or "").strip().upper()
    type_label = normalize_member_type_label(member_type)
    allowed = normalize_voting_member_types(voting_types)
    type_ok = member_type_grants_vote(member_type, allowed)
    allowed_text = "/".join(allowed)

    if status_value != "ACTIVE":
        return VoterEligibilityDecision(
            eligible=False,
            reason="Miembro INACTIVE",
        )
    if alive is False:
        return VoterEligibilityDecision(
            eligible=False,
            reason="Vivo marcado como 0",
        )
    if alive is not True:
        return VoterEligibilityDecision(
            eligible=False,
            reason="Vivo no confirmado",
        )
    if type_label == UNTITLED_MEMBER_TYPE:
        return VoterEligibilityDecision(
            eligible=False,
            reason="Tipo vacío: el padrón debe declarar la categoría de membresía",
        )
    if not type_ok:
        return VoterEligibilityDecision(
            eligible=False,
            reason=(
                f"Tipo '{type_label}' sin derecho a voto electoral "
                f"(solo {allowed_text})"
            ),
        )
    return VoterEligibilityDecision(
        eligible=True,
        reason=(
            f"Cumple: miembro ACTIVE, Vivo confirmado y Tipo '{type_label}' "
            "con derecho a voto"
        ),
    )


def build_member_type_counts(
    rows: Iterable[tuple[str | None, int]],
    *,
    known_types: Sequence[str] = KNOWN_MEMBER_TYPES,
) -> list[tuple[str, int]]:
    """Merge DB group-by rows into the HUB catalog plus untitled records.

    Always includes Activo, Asociado, Aspirante, Honorario and Sin tipo,
    even at zero. Blank values count as Sin tipo. Obsolete SVIF labels are
    omitted from the metric cards. Case variants of the same label are merged.
    """
    aggregates: dict[str, int] = {known.casefold(): 0 for known in known_types}
    untitled = 0
    for raw, count in rows:
        label = normalize_member_type_label(raw)
        if label == UNTITLED_MEMBER_TYPE:
            untitled += int(count)
            continue
        canonical = canonical_member_type(raw)
        if canonical is None:
            continue
        aggregates[canonical.casefold()] += int(count)

    result = [(known, aggregates[known.casefold()]) for known in known_types]
    result.append((UNTITLED_MEMBER_TYPE, untitled))
    return result
