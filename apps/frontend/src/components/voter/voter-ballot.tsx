"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import { VoterBallotReceipt } from "@/components/voter/voter-ballot-receipt";
import { clientApiBase } from "@/lib/api-origin";
import { formatApiDetail, formatApiError } from "@/lib/api-error";
import { buildSlateIntegrityProof, randomNonceHex, sealPlaintext } from "@/lib/sealed-ballot";
import { getVoterCsrfToken, voterFetch } from "@/lib/voter-api";

type VoterCandidate = {
  id: string;
  position_id: string;
  position_code: string;
  position_title: string;
  member_full_name: string;
  bio?: string | null;
  has_photo?: boolean;
  photo_url?: string | null;
};

type VoterSlate = {
  id: string;
  name: string;
  slogan: string | null;
  logo_url?: string | null;
  candidates: VoterCandidate[];
};

type VoterElectionSummary = {
  election_id: string;
  title: string;
  status: string;
  start_time: string;
  end_time: string;
  has_voted: boolean;
};

type VoterElection = {
  election_id: string;
  title: string;
  status: string;
  start_time: string;
  end_time: string;
  public_key: string;
  key_version: string;
  has_voted: boolean;
  slate_set_hash: string;
  zkp_verification_enabled: boolean;
  contest_mode?: string;
  slates: VoterSlate[];
};

type VoterBallotResponse = {
  accepted: boolean;
  receipt_hash: string;
  ballot_id: string;
  recorded_at: string;
  qr_payload?: string;
};

type BallotBlocker =
  | "election_unavailable"
  | "not_authorized"
  | "already_voted"
  | null;

const CANDIDATE_PLACEHOLDER = "/images/candidate-placeholder.svg";

function resolveCandidatePhotoUrl(apiUrl: string, photoUrl: string | null | undefined): string | null {
  const url = photoUrl?.trim();
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${apiUrl}${url.startsWith("/") ? url : `/${url}`}`;
}

type CandidateProfileDocument = {
  id: string;
  kind: string;
  title: string;
  filename: string;
  size_bytes: number;
};

type CandidateProfile = {
  biography: string | null;
  documents: CandidateProfileDocument[];
};

const DOCUMENT_KIND_LABELS: Record<string, string> = {
  HOJA_DE_VIDA: "Hoja de vida",
  TRABAJO_ACADEMICO: "Trabajo académico",
  TRABAJO_CIENTIFICO: "Trabajo científico",
};

function CandidateDossierButton({
  electionId,
  candidate,
}: {
  electionId: string;
  candidate: VoterCandidate;
}) {
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const response = await voterFetch(
          `${clientApiBase()}/api/v1/voter/elections/${electionId}/candidates/${candidate.id}/profile`,
          { cache: "no-store" },
        );
        const payload = (await response.json()) as CandidateProfile & { detail?: string };
        if (cancelled) return;
        if (!response.ok) {
          setProfile(null);
          setError(formatApiDetail(payload.detail) || "No se pudo cargar la hoja de vida.");
          return;
        }
        setProfile(payload);
      } catch {
        if (!cancelled) setError("No se pudo contactar la API.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, electionId, candidate.id]);

  async function openPdf(documentId: string) {
    try {
      const response = await voterFetch(
        `${clientApiBase()}/api/v1/voter/elections/${electionId}/candidates/${candidate.id}/documents/${documentId}`,
        { cache: "no-store" },
      );
      if (!response.ok) {
        setError("No se pudo abrir el PDF.");
        return;
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, "_blank", "noopener");
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch {
      setError("No se pudo contactar la API.");
    }
  }

  return (
    <>
      <button
        type="button"
        className="ballot-dossier-btn"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
      >
        Hoja de vida
      </button>
      {open
        ? createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 dark:bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`dossier-${candidate.id}`}
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 text-left shadow-xl"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-800 dark:text-sky-300">
                  {candidate.position_title}
                </p>
                <h3 id={`dossier-${candidate.id}`} className="text-lg font-semibold text-[var(--ink)]">
                  {candidate.member_full_name}
                </h3>
              </div>
              <button
                type="button"
                className="rounded-full border border-[var(--line)] px-3 py-1.5 text-sm font-semibold text-[var(--ink)]"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setOpen(false);
                }}
              >
                Cerrar
              </button>
            </div>
            {loading ? <p className="text-sm text-[var(--muted)]">Cargando información…</p> : null}
            {error ? <p className="text-sm text-red-700 dark:text-red-300">{error}</p> : null}
            {profile ? (
              <div className="space-y-4">
                <section>
                  <h4 className="text-sm font-bold text-[var(--ink)]">Reseña</h4>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--ink)]">
                    {profile.biography?.trim() || "Sin reseña registrada."}
                  </p>
                </section>
                <section>
                  <h4 className="text-sm font-bold text-[var(--ink)]">Documentos</h4>
                  {profile.documents.length === 0 ? (
                    <p className="mt-1 text-sm text-[var(--muted)]">No hay PDF asociados.</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {profile.documents.map((document) => (
                        <li
                          key={document.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--background)] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--ink)]">{document.title}</p>
                            <p className="text-xs text-[var(--muted)]">
                              {DOCUMENT_KIND_LABELS[document.kind] ?? document.kind}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--primary)]"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              void openPdf(document.id);
                            }}
                          >
                            Abrir PDF
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            ) : null}
          </div>
        </div>,
          document.body,
        )
        : null}
    </>
  );
}

function CandidatePhoto({
  apiUrl,
  candidate,
}: {
  apiUrl: string;
  candidate: VoterCandidate;
}) {
  const [src, setSrc] = useState(CANDIDATE_PLACEHOLDER);
  const [open, setOpen] = useState(false);
  const bio = candidate.bio?.trim() || "Sin descripción registrada.";
  const photoUrl = candidate.photo_url;
  const candidateId = candidate.id;

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    const target = resolveCandidatePhotoUrl(apiUrl, photoUrl);
    if (!target) {
      setSrc(CANDIDATE_PLACEHOLDER);
      return;
    }

    // Fotos del API VOTER requieren cookie: cargar como blob con credentials.
    if (target.includes("/api/v1/voter/")) {
      void voterFetch(target, { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const blob = await response.blob();
          if (cancelled) return;
          objectUrl = URL.createObjectURL(blob);
          setSrc(objectUrl);
        })
        .catch(() => {
          if (!cancelled) setSrc(CANDIDATE_PLACEHOLDER);
        });
    } else {
      setSrc(target);
    }

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [apiUrl, candidateId, photoUrl]);

  return (
    <div
      className="ballot-candidate-photo-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <div
        className="ballot-candidate-photo-btn"
        role="button"
        tabIndex={0}
        aria-label={`Ver descripción de ${candidate.member_full_name}`}
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen((current) => !current);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            setOpen((current) => !current);
          }
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- blob/API cookie auth; static placeholder fallback */}
        <img
          className="ballot-candidate-photo"
          src={src}
          alt=""
          width={48}
          height={60}
          loading="lazy"
          onError={() => setSrc(CANDIDATE_PLACEHOLDER)}
        />
      </div>
      {open ? (
        <div className="ballot-candidate-modal" role="dialog" aria-label={candidate.member_full_name}>
          <div className="ballot-candidate-modal__media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" width={96} height={120} onError={() => setSrc(CANDIDATE_PLACEHOLDER)} />
          </div>
          <div className="ballot-candidate-modal__body">
            <p className="ballot-candidate-modal__role">{candidate.position_title}</p>
            <p className="ballot-candidate-modal__name">{candidate.member_full_name}</p>
            <p className="ballot-candidate-modal__bio">{bio}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

async function encryptSelection(
  election: VoterElection,
  slateId: string,
): Promise<{ encryptedPayload: string; receiptHash: string; nonce: string }> {
  const nonce = randomNonceHex();
  const plaintext = JSON.stringify({ slate_id: slateId, nonce });
  const sealed = await sealPlaintext(election.public_key, plaintext, election.key_version);
  return { ...sealed, nonce };
}

function mapLoadError(status: number, detail?: unknown): { blocker: BallotBlocker; message: string } {
  const detailText = formatApiDetail(detail) ?? "";
  const normalized = detailText.toLowerCase();
  if (status === 401) {
    return {
      blocker: "not_authorized",
      message: "Sesión VOTER expirada. Vuelve a iniciar sesión en /vote/login.",
    };
  }
  if (
    status === 403 ||
    normalized.includes("not eligible") ||
    normalized.includes("no eligibility") ||
    normalized.includes("autoriz")
  ) {
    if (normalized.includes("csrf")) {
      return {
        blocker: "not_authorized",
        message: "Sesión CSRF inválida. Cierra sesión e inicia de nuevo en /vote/login.",
      };
    }
    return {
      blocker: "not_authorized",
      message:
        detailText ||
        "No tiene autorización para votar en esta elección (no está en el padrón elegible).",
    };
  }
  if (
    status === 409 ||
    normalized.includes("not accepting") ||
    normalized.includes("not accepting votes")
  ) {
    return {
      blocker: "election_unavailable",
      message: "La elección no está aceptando votos en este momento.",
    };
  }
  if (normalized.includes("already cast") || normalized.includes("ya registr")) {
    return {
      blocker: "already_voted",
      message: "Esta sesión ya registró su voto para esta elección.",
    };
  }
  return {
    blocker: null,
    message: detailText || "No se pudo cargar la elección.",
  };
}

function blockerCopy(blocker: BallotBlocker): string | null {
  if (blocker === "election_unavailable") {
    return "La elección no está aceptando votos en este momento.";
  }
  if (blocker === "not_authorized") {
    return "No tiene autorización para votar en esta elección.";
  }
  if (blocker === "already_voted") {
    return "Esta sesión ya registró su voto para esta elección.";
  }
  return null;
}

export function VoterBallot() {
  const slateGroupId = useId();
  const [electionId, setElectionId] = useState("");
  const [availableElections, setAvailableElections] = useState<VoterElectionSummary[]>([]);
  const [election, setElection] = useState<VoterElection | null>(null);
  const [selectedSlate, setSelectedSlate] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<VoterBallotResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [voterSessionReady, setVoterSessionReady] = useState(false);
  const [blocker, setBlocker] = useState<BallotBlocker>(null);

  useEffect(() => {
    setVoterSessionReady(Boolean(window.sessionStorage.getItem("evoting_voter_csrf")));
    setSessionChecked(true);
  }, []);

  useEffect(() => {
    if (!voterSessionReady) return;
    const apiBase = clientApiBase();
    void (async () => {
      try {
        const response = await voterFetch(`${apiBase}/api/v1/voter/elections`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const payload = (await response.json()) as VoterElectionSummary[];
        setAvailableElections(payload);
        if (payload.length === 1) {
          setElectionId(payload[0].election_id);
        }
      } catch {
        /* listado opcional */
      }
    })();
  }, [voterSessionReady]);

  const canEmit =
    Boolean(election) &&
    Boolean(selectedSlate) &&
    !busy &&
    !receipt &&
    !election?.has_voted &&
    blocker === null;

  async function loadElection(targetId?: string) {
    const id = (targetId ?? electionId).trim();
    if (!id) return;
    setBusy(true);
    setMessage(null);
    setReceipt(null);
    setBlocker(null);
    setSelectedSlate("");
    setElection(null);
    try {
      const apiBase = clientApiBase();
      const response = await voterFetch(`${apiBase}/api/v1/voter/elections/${id}`, {
        cache: "no-store",
      });
      const payload = (await response.json()) as VoterElection & { detail?: string };
      if (!response.ok) {
        const mapped = mapLoadError(response.status, payload.detail);
        setBlocker(mapped.blocker);
        setMessage(mapped.message);
        return;
      }
      setElectionId(id);
      setElection(payload);
      if (payload.has_voted) {
        setBlocker("already_voted");
        setMessage("Esta sesión ya registró su voto para esta elección.");
      }
    } catch {
      setMessage("No se pudo contactar la API VOTER.");
    } finally {
      setBusy(false);
    }
  }

  async function castBallot() {
    if (!election || !selectedSlate || election.has_voted || receipt) return;
    setBusy(true);
    setMessage(null);
    try {
      let encrypted: Awaited<ReturnType<typeof encryptSelection>>;
      try {
        encrypted = await encryptSelection(election, selectedSlate);
      } catch (error: unknown) {
        setMessage(
          `No se pudo cifrar el voto con la clave pública: ${
            error instanceof Error ? error.message : "clave inválida o no soportada"
          }`,
        );
        return;
      }

      const apiBase = clientApiBase();
      const issuanceResponse = await voterFetch(
        `${apiBase}/api/v1/voter/elections/${election.election_id}/issuance-token`,
        { method: "POST" },
      );
      let issuancePayload: { issuance_token?: string; detail?: unknown } = {};
      try {
        issuancePayload = (await issuanceResponse.json()) as typeof issuancePayload;
      } catch {
        setMessage(
          `No se pudo emitir el token de voto (HTTP ${issuanceResponse.status}). Revisa Cloudflare/WAF o inicia sesión de nuevo.`,
        );
        return;
      }
      if (!issuanceResponse.ok || !issuancePayload.issuance_token) {
        const mapped = mapLoadError(issuanceResponse.status, issuancePayload.detail);
        if (mapped.blocker) setBlocker(mapped.blocker);
        setMessage(
          mapped.message ||
            formatApiError(issuancePayload, "No se pudo emitir el token de un solo uso."),
        );
        return;
      }

      // Siempre emitir ballot-integrity-v1. El stub development-pilot-proof-* solo
      // se acepta con ENVIRONMENT=development + VOTER_TEST_MODE (piloto local).
      const zkpProof = await buildSlateIntegrityProof(
        encrypted.encryptedPayload,
        selectedSlate,
        encrypted.nonce,
        election.slate_set_hash,
      );

      // Releer CSRF por si voterFetch renovó la sesión en el issuance.
      const csrfToken = getVoterCsrfToken();
      if (!csrfToken) {
        setMessage("La sesión VOTER no tiene protección CSRF. Inicia sesión nuevamente.");
        return;
      }

      const response = await voterFetch(
        `${apiBase}/api/v1/voter/elections/${election.election_id}/ballots`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },
          body: JSON.stringify({
            encrypted_payload: encrypted.encryptedPayload,
            receipt_hash: encrypted.receiptHash,
            zkp_proof: zkpProof,
            key_version: election.key_version,
            issuance_token: issuancePayload.issuance_token,
          }),
        },
      );
      let payload: VoterBallotResponse & { detail?: unknown };
      try {
        payload = (await response.json()) as VoterBallotResponse & { detail?: unknown };
      } catch {
        setMessage(
          `No se pudo registrar el voto (HTTP ${response.status}). Revisa Cloudflare/WAF o inicia sesión de nuevo.`,
        );
        return;
      }
      if (!response.ok) {
        const mapped = mapLoadError(response.status, payload.detail);
        if (mapped.blocker) setBlocker(mapped.blocker);
        setMessage(mapped.message || formatApiError(payload, "No se pudo registrar el voto."));
        return;
      }
      setReceipt(payload);
      setElection({ ...election, has_voted: true });
      setBlocker("already_voted");
      setSelectedSlate("");
    } catch (error: unknown) {
      setMessage(
        `No se pudo preparar o registrar el voto cifrado${
          error instanceof Error ? `: ${error.message}` : ""
        }`,
      );
    } finally {
      setBusy(false);
    }
  }

  if (!sessionChecked) {
    return (
      <section className="ballot-shell" aria-busy="true">
        <p className="ballot-muted">Comprobando la sesión del elector…</p>
      </section>
    );
  }

  if (!voterSessionReady) {
    return (
      <section className="ballot-shell" aria-labelledby="voter-ballot-title">
        <p className="ballot-eyebrow">Emisión VOTER</p>
        <h2 id="voter-ballot-title" className="ballot-title">
          Emitir voto cifrado
        </h2>
        <p className="ballot-muted">
          Debe solicitar y verificar un OTP antes de acceder a la papeleta. No se muestra identidad
          del elector en esta superficie.
        </p>
        <Link className="button button-primary inline-button" href="/vote/login">
          Ir al acceso del elector
        </Link>
      </section>
    );
  }

  if (receipt && election) {
    return (
      <section className="ballot-shell ballot-shell--confirm" aria-labelledby="voter-confirm-title">
        <p className="ballot-status-pill ballot-status-pill--ok">
          <span aria-hidden="true">●</span> Elección abierta
        </p>
        <h2 id="voter-confirm-title" className="ballot-title">
          Voto cifrado registrado
        </h2>
        <p className="ballot-lead">
          Su voto fue aceptado correctamente. Esta sesión ya registró su voto para esta elección.
        </p>

        <VoterBallotReceipt
          receipt={{
            electionTitle: election.title,
            electionId: election.election_id,
            ballotId: receipt.ballot_id,
            receiptHash: receipt.receipt_hash,
            recordedAt: receipt.recorded_at,
            keyVersion: election.key_version,
            qrPayload: receipt.qr_payload,
          }}
        />

        <p className="ballot-help">
          Conserve este recibo para fines de verificación. El recibo no revela el contenido de su
          voto.
        </p>
        <Link className="ballot-help-link" href="/vote/login">
          Necesito ayuda
        </Link>
      </section>
    );
  }

  const activeBlockerMessage = blockerCopy(blocker) ?? message;
  const emissionDisabled = !canEmit || blocker !== null || Boolean(election?.has_voted);

  return (
    <section className="ballot-shell" aria-labelledby="voter-ballot-title">
      <p className="ballot-eyebrow">Emisión VOTER</p>
      <h2 id="voter-ballot-title" className="ballot-title">
        Emitir voto cifrado
      </h2>

      {!election ? (
        <div className="ballot-load">
          <p className="ballot-muted">
            Elija una elección en la que esté habilitado para votar. Su identidad no forma parte de
            esta pantalla.
          </p>
          {availableElections.length > 0 ? (
            <ul className="ballot-info-list">
              {availableElections.map((item) => (
                <li key={item.election_id}>
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={busy}
                    onClick={() => void loadElection(item.election_id)}
                  >
                    {busy ? "Cargando…" : item.title}
                    {item.has_voted ? " (ya votó)" : ""}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <label className="ballot-field-label" htmlFor="voter-election-id">
                ID de elección
              </label>
              <input
                id="voter-election-id"
                className="input-field"
                value={electionId}
                onChange={(event) => setElectionId(event.target.value)}
                placeholder="UUID de la elección"
                autoComplete="off"
                required
              />
              <button
                className="button button-secondary"
                type="button"
                onClick={() => void loadElection()}
                disabled={busy || !electionId.trim()}
              >
                {busy ? "Cargando…" : "Cargar elección"}
              </button>
            </>
          )}
          {activeBlockerMessage ? (
            <p className="ballot-alert" role="status">
              {activeBlockerMessage}
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <p className="ballot-election-name">{election.title}</p>
          <div className="ballot-chips" aria-label="Estado de la elección">
            <span className="ballot-chip ballot-chip--active">Elección activa</span>
            <span className="ballot-chip ballot-chip--open">Votación abierta</span>
          </div>

          <ul className="ballot-info-list">
            <li>
              {election.contest_mode === "UNINOMINAL"
                ? "Seleccione un candidato. En esta elección uninominal cada opción es una plancha de un solo integrante."
                : "Seleccione una plancha. Los candidatos asociados se muestran como información de la plancha seleccionada."}
            </li>
            <li>Su voto se cifra en el navegador y no se almacena junto con su identidad.</li>
            <li>Solo puede emitir un voto para esta elección.</li>
          </ul>

          {blocker || election.has_voted ? (
            <div className="ballot-blocker" role="status">
              <p>{activeBlockerMessage ?? "Esta sesión ya registró su voto para esta elección."}</p>
            </div>
          ) : (
            <>
              <h3 className="ballot-section-title">
                {election.contest_mode === "UNINOMINAL"
                  ? "Seleccione un candidato"
                  : "Seleccione una plancha"}
              </h3>
              <div className="ballot-slate-grid" role="radiogroup" aria-labelledby={`${slateGroupId}-label`}>
                <span id={`${slateGroupId}-label`} className="sr-only">
                  {election.contest_mode === "UNINOMINAL"
                    ? "Candidatos disponibles"
                    : "Planchas disponibles"}
                </span>
                {election.slates.map((slate) => {
                  const selected = selectedSlate === slate.id;
                  const apiUrl = clientApiBase();
                  return (
                    <label
                      key={slate.id}
                      className={`ballot-slate-card${selected ? " is-selected" : ""}`}
                    >
                      <div className="ballot-slate-card__body">
                        <p className="ballot-slate-card__name">{slate.name}</p>
                        <p className="ballot-slate-card__slogan">{slate.slogan ?? "Sin lema"}</p>
                        <ul className="ballot-slate-card__candidates">
                          {slate.candidates.length === 0 ? (
                            <li className="ballot-candidate-empty">Sin candidatos registrados</li>
                          ) : (
                            slate.candidates.map((candidate) => (
                              <li key={candidate.id} className="ballot-candidate-row">
                                <CandidatePhoto
                                  key={candidate.id}
                                  apiUrl={apiUrl}
                                  candidate={candidate}
                                />
                                <div className="ballot-candidate-meta">
                                  <span className="ballot-candidate-role">
                                    {candidate.position_title}
                                  </span>
                                  <span className="ballot-candidate-name-row">
                                    <span className="ballot-candidate-name">
                                      {candidate.member_full_name}
                                    </span>
                                    <CandidateDossierButton
                                      electionId={election.election_id}
                                      candidate={candidate}
                                    />
                                  </span>
                                </div>
                              </li>
                            ))
                          )}
                        </ul>
                      </div>
                      <div className="ballot-slate-card__footer">
                        <input
                          type="radio"
                          name="voter-slate"
                          value={slate.id}
                          checked={selected}
                          onChange={() => setSelectedSlate(slate.id)}
                        />
                        <span className="ballot-slate-card__select-label">
                          {selected ? "Plancha seleccionada" : "Seleccionar"}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </>
          )}

          <div className="ballot-actions">
            <button
              className="button button-primary ballot-emit-btn"
              type="button"
              onClick={() => void castBallot()}
              disabled={emissionDisabled}
            >
              {busy ? "Cifrando…" : "Emitir voto"}
            </button>
            <p className="ballot-help">
              La emisión utiliza un token de un solo uso para proteger la operación.
            </p>
            <Link className="ballot-help-link" href="/vote/login">
              Necesito ayuda
            </Link>
          </div>

          {message && !blocker && !election.has_voted ? (
            <p className="ballot-alert" role="status">
              {message}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
