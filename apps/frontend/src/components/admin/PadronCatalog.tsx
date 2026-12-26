"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DashboardShell } from "@/components/admin/DashboardShell";
import { clientApiBase as apiUrl, fetchAdminJson, TERRITORY_CACHE_MS } from "@/lib/api-origin";
import { formatAppDate, formatAppDateTime } from "@/lib/datetime";
import { notify } from "@/lib/notify";

type Member = {
  id: string;
  registry_code: string | null;
  full_name: string;
  dni: string;
  email: string;
  status: string;
  member_type: string | null;
  membership_months: number;
  decade: number | null;
  graduation_year: number | null;
  semester: string | null;
  sex: string | null;
  alive: boolean | null;
  region: string | null;
  section: string | null;
  location: string | null;
  title: string | null;
  university: string | null;
  mention: string | null;
  biography: string | null;
  graduation_date: string | null;
  region_id?: string | null;
  state_id?: string | null;
  municipality_id?: string | null;
  photo_filename: string | null;
  has_photo?: boolean;
};

type MemberList = {
  items: Member[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
};

type PadronSummary = {
  member_count: number;
  active_member_count: number;
  inactive_member_count: number;
  member_type_counts: Array<{ member_type: string; count: number }>;
  eligible_voter_count: number;
  ineligible_voter_count: number;
  voting_member_types?: string[];
  roster_locked?: boolean;
};

type TerritoryUnit = { id: string; code: string; name: string; parent_id?: string | null };

type MemberFormState = {
  registry_code: string;
  full_name: string;
  dni: string;
  email: string;
  status: string;
  member_type: string;
  membership_months: string;
  decade: string;
  graduation_year: string;
  semester: string;
  sex: string;
  alive: string;
  title: string;
  university: string;
  mentions: string[];
  biography: string;
  graduation_date: string;
  region_id: string;
  state_id: string;
  municipality_id: string;
};

type PanelMode = "preview" | "edit" | null;
type FichaTab = "datos" | "participacion" | "documentos";

type MemberParticipation = {
  election_id: string;
  title: string;
  status: string;
  start_time: string;
  end_time: string;
  scope_level: string;
  in_roster: boolean;
  eligible: boolean | null;
  eligibility_reason: string | null;
  has_voted: boolean;
  voted_at: string | null;
};

const ELECTION_STATUS: Record<string, string> = {
  DRAFT: "Borrador",
  REGISTRATION: "Registro",
  FREEZE: "Padrón congelado",
  ACTIVE: "En votación",
  CLOSED: "Cerrada",
  TALLIED: "Escrutada",
  DESERTED: "Desierta",
};

const SCOPE_LABEL: Record<string, string> = {
  NATIONAL: "Nacional",
  REGIONAL: "Regional",
  STATE: "Estadal",
};

function participationLabel(item: MemberParticipation): string {
  if (!item.in_roster) return "Aún no está en el padrón de esta elección";
  if (item.has_voted) {
    return item.voted_at
      ? `Participó · ${formatAppDateTime(item.voted_at)}`
      : "Participó";
  }
  if (item.eligible) return "Elegible, todavía sin voto";
  return item.eligibility_reason
    ? `No elegible · ${item.eligibility_reason}`
    : "No elegible";
}

const ASSIGNABLE_MEMBER_TYPES = ["Activo", "Asociado", "Aspirante", "Honorario"] as const;

function canonicalAssignableMemberType(value: string): string {
  const match = ASSIGNABLE_MEMBER_TYPES.find(
    (type) => type.toLowerCase() === value.trim().toLowerCase(),
  );
  return match ?? "";
}


const emptyForm = (): MemberFormState => ({
  registry_code: "",
  full_name: "",
  dni: "",
  email: "",
  status: "ACTIVE",
  member_type: "",
  membership_months: "0",
  decade: "",
  graduation_year: "",
  semester: "",
  sex: "",
  alive: "",
  title: "",
  university: "",
  mentions: [""],
  biography: "",
  graduation_date: "",
  region_id: "",
  state_id: "",
  municipality_id: "",
});

function memberToForm(member: Member): MemberFormState {
  return {
    registry_code: member.registry_code ?? "",
    full_name: member.full_name,
    dni: member.dni,
    email: member.email,
    status: member.status || "ACTIVE",
    member_type: canonicalAssignableMemberType(member.member_type ?? "") || (member.member_type ?? ""),
    membership_months: String(member.membership_months ?? 0),
    decade: member.decade != null ? String(member.decade) : "",
    graduation_year: member.graduation_year != null ? String(member.graduation_year) : "",
    semester: member.semester ?? "",
    sex: member.sex ?? "",
    alive: member.alive === true ? "true" : member.alive === false ? "false" : "",
    title: member.title ?? "",
    university: member.university ?? "",
    mentions: splitMentions(member.mention),
    biography: member.biography ?? "",
    graduation_date: member.graduation_date ?? "",
    region_id: member.region_id ?? "",
    state_id: member.state_id ?? "",
    municipality_id: member.municipality_id ?? "",
  };
}

function formToPayload(form: MemberFormState) {
  return {
    registry_code: form.registry_code.trim() || null,
    full_name: form.full_name.trim(),
    dni: form.dni.trim(),
    email: form.email.trim(),
    status: form.status || "ACTIVE",
    member_type: form.member_type.trim(),
    membership_months: Number(form.membership_months) || 0,
    decade: form.decade ? Number(form.decade) : null,
    graduation_year: form.graduation_year ? Number(form.graduation_year) : null,
    semester: form.semester.trim() || null,
    sex: form.sex.trim() || null,
    alive: form.alive === "true" ? true : form.alive === "false" ? false : null,
    title: form.title.trim() || null,
    university: form.university.trim() || null,
    mention: joinMentions(form.mentions),
    biography: form.biography.trim() || null,
    graduation_date: form.graduation_date || null,
    region_id: form.region_id || null,
    state_id: form.state_id || null,
    municipality_id: form.municipality_id || null,
  };
}

function splitMentions(value: string | null | undefined): string[] {
  const parts = (value ?? "")
    .split(/\s*[;\n|]\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [""];
}

function joinMentions(parts: string[]): string | null {
  const cleaned = parts.map((part) => part.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned.join("\n") : null;
}

function MentionFields({
  values,
  onChange,
}: {
  values: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="space-y-2">
      {values.map((value, index) => (
        <div key={index} className="flex gap-2">
          <input
            className="input-field"
            placeholder={index === 0 ? "Mención de carrera" : "Otra mención"}
            value={value}
            onChange={(event) => {
              const next = [...values];
              next[index] = event.target.value;
              onChange(next);
            }}
          />
          {values.length > 1 ? (
            <button
              type="button"
              className="btn btn-secondary !px-3 text-red-700 dark:text-red-300"
              onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
              aria-label={`Quitar mención ${index + 1}`}
            >
              Quitar
            </button>
          ) : null}
        </div>
      ))}
      <button
        type="button"
        className="btn btn-secondary !px-3 !py-1.5 text-xs"
        onClick={() => onChange([...values, ""])}
      >
        Agregar mención
      </button>
    </div>
  );
}

function participationBadge(item: MemberParticipation): { text: string; className: string } {
  if (item.has_voted) {
    return {
      text: "Participó",
      className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
    };
  }
  if (item.eligible) {
    return {
      text: "Elegible",
      className: "bg-[var(--surface)] text-[var(--primary)]",
    };
  }
  if (item.in_roster) {
    return {
      text: "No elegible",
      className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    };
  }
  return {
    text: "Sin padrón",
    className: "bg-[var(--surface)] text-[var(--muted)]",
  };
}

const DOCUMENT_KINDS = [
  { value: "HOJA_DE_VIDA", label: "Hoja de vida" },
  { value: "TRABAJO_ACADEMICO", label: "Trabajo académico" },
  { value: "TRABAJO_CIENTIFICO", label: "Trabajo científico" },
] as const;

type MemberDocumentItem = {
  id: string;
  kind: string;
  title: string;
  filename: string;
  size_bytes: number;
  created_at: string;
};

function documentKindLabel(kind: string): string {
  return DOCUMENT_KINDS.find((item) => item.value === kind)?.label ?? kind;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function MemberDocumentsPanel({
  member,
  onMemberUpdated,
}: {
  member: Member;
  onMemberUpdated: (member: Member) => void;
}) {
  const [biography, setBiography] = useState(member.biography ?? "");
  const [documents, setDocuments] = useState<MemberDocumentItem[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<(typeof DOCUMENT_KINDS)[number]["value"]>("HOJA_DE_VIDA");
  const [savingBiography, setSavingBiography] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setBiography(member.biography ?? "");
  }, [member.id, member.biography]);

  const loadDocuments = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`${apiUrl()}/api/v1/admin/members/${member.id}/documents`, {
        credentials: "include",
        cache: "no-store",
      });
      const payload = (await response.json()) as MemberDocumentItem[] & { detail?: string };
      if (!response.ok) {
        setDocuments([]);
        setError("No se pudieron cargar los documentos.");
        notify.apiError(payload, "No se pudieron cargar los documentos.");
        return;
      }
      setDocuments(payload);
    } catch {
      setDocuments([]);
      setError("No se pudo contactar la API.");
      notify.error("No se pudo contactar la API.");
    } finally {
      setBusy(false);
    }
  }, [member.id]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  async function saveBiography() {
    setSavingBiography(true);
    try {
      const response = await fetch(`${apiUrl()}/api/v1/admin/members/${member.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formToPayload({ ...memberToForm(member), biography })),
      });
      const payload = (await response.json()) as Member & { detail?: string };
      if (!response.ok) {
        notify.apiError(payload, "No se pudo guardar la reseña.");
        return;
      }
      onMemberUpdated(payload);
      notify.success("Reseña guardada.");
    } finally {
      setSavingBiography(false);
    }
  }

  async function uploadDocument(file: File) {
    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      notify.error("Escriba un título para el PDF.");
      return;
    }
    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    body.append("title", cleanedTitle);
    body.append("kind", kind);
    try {
      const response = await fetch(`${apiUrl()}/api/v1/admin/members/${member.id}/documents`, {
        method: "POST",
        credentials: "include",
        body,
      });
      const payload = (await response.json()) as { detail?: string };
      if (!response.ok) {
        notify.apiError(payload, "No se pudo subir el PDF.");
        return;
      }
      setTitle("");
      notify.success("Documento agregado.");
      await loadDocuments();
    } finally {
      setUploading(false);
    }
  }

  async function openDocument(documentId: string) {
    try {
      const response = await fetch(
        `${apiUrl()}/api/v1/admin/members/${member.id}/documents/${documentId}`,
        { credentials: "include", cache: "no-store" },
      );
      if (!response.ok) {
        notify.error("No se pudo abrir el PDF.");
        return;
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, "_blank", "noopener");
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch {
      notify.error("No se pudo contactar la API.");
    }
  }

  async function removeDocument(item: MemberDocumentItem) {
    if (!window.confirm(`¿Quitar «${item.title}» de la ficha?`)) return;
    const response = await fetch(
      `${apiUrl()}/api/v1/admin/members/${member.id}/documents/${item.id}`,
      { method: "DELETE", credentials: "include" },
    );
    if (!response.ok && response.status !== 204) {
      const payload = (await response.json().catch(() => ({}))) as { detail?: string };
      notify.apiError(payload, "No se pudo quitar el documento.");
      return;
    }
    notify.success("Documento quitado.");
    await loadDocuments();
  }

  return (
    <div className="space-y-6">
      <div>
        <label className="text-sm font-bold text-[var(--ink)]" htmlFor="member-biography">
          Reseña breve
          <textarea
            id="member-biography"
            className="input-field mt-1 min-h-32"
            maxLength={4000}
            value={biography}
            onChange={(event) => setBiography(event.target.value)}
            placeholder="Resumen de la trayectoria del miembro"
          />
        </label>
        <button
          type="button"
          className="btn btn-primary mt-3"
          disabled={savingBiography}
          onClick={() => void saveBiography()}
        >
          {savingBiography ? "Guardando…" : "Guardar reseña"}
        </button>
      </div>
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-[var(--ink)]">Documentos PDF</h4>
        <p className="text-sm text-[var(--muted)]">
          Hoja de vida y trabajos académicos o científicos. Cada archivo debe ser PDF y pesar como
          máximo 10 MB.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm font-bold text-[var(--ink)]">
            Título
            <input
              className="input-field mt-1"
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Nombre del documento"
            />
          </label>
          <label className="text-sm font-bold text-[var(--ink)]">
            Tipo
            <select
              className="input-field mt-1"
              value={kind}
              onChange={(event) =>
                setKind(event.target.value as (typeof DOCUMENT_KINDS)[number]["value"])
              }
            >
              {DOCUMENT_KINDS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="btn btn-secondary cursor-pointer !rounded-lg">
          {uploading ? "Subiendo…" : "Agregar PDF"}
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadDocument(file);
              event.target.value = "";
            }}
          />
        </label>
        {busy ? <p className="text-sm text-[var(--muted)]">Cargando documentos…</p> : null}
        {error ? <p className="text-sm text-red-700 dark:text-red-300">{error}</p> : null}
        {!busy && !error && documents.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Este miembro todavía no tiene documentos.</p>
        ) : null}
        <ul className="space-y-2">
          {documents.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--background)] px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--ink)]">{item.title}</p>
                <p className="text-xs text-[var(--muted)]">
                  {documentKindLabel(item.kind)} · {item.filename} · {formatFileSize(item.size_bytes)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-secondary !px-3 !py-1.5 text-xs"
                  onClick={() => void openDocument(item.id)}
                >
                  Abrir
                </button>
                <button
                  type="button"
                  className="btn btn-secondary !px-3 !py-1.5 text-xs text-red-700 dark:text-red-300"
                  onClick={() => void removeDocument(item)}
                >
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function MemberParticipationList({
  busy,
  items,
  error,
}: {
  busy: boolean;
  items: MemberParticipation[] | null;
  error: string | null;
}) {
  if (busy || (items === null && !error)) {
    return <p className="text-sm text-[var(--muted)]">Cargando participación…</p>;
  }
  if (error) {
    return <p className="text-sm text-red-700 dark:text-red-300">{error}</p>;
  }
  if (!items || items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-[var(--line)] px-4 py-6 text-sm text-[var(--muted)]">
        La organización todavía no tiene elecciones.
      </p>
    );
  }
  const voted = items.filter((item) => item.has_voted).length;
  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--muted)]">
        {voted} de {items.length} elecciones con voto emitido. La papeleta no se muestra: el voto
        sigue siendo secreto.
      </p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.election_id}
            className="rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="font-semibold text-[var(--ink)]">{item.title}</p>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${participationBadge(item).className}`}
              >
                {participationBadge(item).text}
              </span>
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {ELECTION_STATUS[item.status] ?? item.status}
              {" · "}
              {SCOPE_LABEL[item.scope_level] ?? item.scope_level}
              {" · "}
              {formatAppDate(item.start_time)} – {formatAppDate(item.end_time)}
            </p>
            <p className="mt-2 text-sm text-[var(--ink)]">{participationLabel(item)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PadronCatalog() {
  const [query, setQuery] = useState("");
  const [regionId, setRegionId] = useState("");
  const [stateId, setStateId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [aliveFilter, setAliveFilter] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MemberList | null>(null);
  const [summary, setSummary] = useState<PadronSummary | null>(null);
  const [regions, setRegions] = useState<TerritoryUnit[]>([]);
  const [states, setStates] = useState<TerritoryUnit[]>([]);
  const [municipalities, setMunicipalities] = useState<TerritoryUnit[]>([]);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [panelMode, setPanelMode] = useState<PanelMode>(null);
  const [fichaTab, setFichaTab] = useState<FichaTab>("datos");
  const [participation, setParticipation] = useState<MemberParticipation[] | null>(null);
  const [participationBusy, setParticipationBusy] = useState(false);
  const [participationError, setParticipationError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Member | null>(null);
  const [editForm, setEditForm] = useState<MemberFormState>(emptyForm());
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setBusy(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
        sort: "full_name",
      });
      if (query.trim()) params.set("q", query.trim());
      if (regionId) params.set("region_id", regionId);
      if (stateId) params.set("state_id", stateId);
      if (statusFilter) params.set("status", statusFilter);
      if (aliveFilter === "true" || aliveFilter === "false") params.set("alive", aliveFilter);
      const response = await fetch(`${apiUrl()}/api/v1/admin/members?${params}`, {
        credentials: "include",
        cache: "no-store",
      });
      const payload = (await response.json()) as MemberList & { detail?: string };
      if (requestId !== requestRef.current) return;
      if (!response.ok) {
        notify.apiError(payload, "No se pudo cargar el padrón.");
        return;
      }
      setData(payload);
    } catch {
      if (requestId !== requestRef.current) return;
      notify.error("Error de red al cargar el padrón.");
    } finally {
      if (requestId === requestRef.current) setBusy(false);
    }
  }, [page, query, regionId, stateId, statusFilter, aliveFilter]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void load();
    }, 300);
    return () => window.clearTimeout(handle);
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    void fetchAdminJson<PadronSummary>("/api/v1/admin/overview", 20_000).then((payload) => {
      if (cancelled || !payload) return;
      setSummary({
        member_count: payload.member_count,
        active_member_count: payload.active_member_count,
        inactive_member_count: payload.inactive_member_count,
        member_type_counts: payload.member_type_counts ?? [],
        eligible_voter_count: payload.eligible_voter_count,
        ineligible_voter_count: payload.ineligible_voter_count,
        voting_member_types: payload.voting_member_types,
        roster_locked: payload.roster_locked,
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchAdminJson<TerritoryUnit[]>("/api/v1/admin/territory/regions", TERRITORY_CACHE_MS),
      fetchAdminJson<TerritoryUnit[]>("/api/v1/admin/territory/states", TERRITORY_CACHE_MS),
      fetchAdminJson<TerritoryUnit[]>(
        "/api/v1/admin/territory/municipalities",
        TERRITORY_CACHE_MS,
      ),
    ]).then(([regions, states, municipalities]) => {
      if (cancelled) return;
      if (regions) setRegions(regions);
      if (states) setStates(states);
      if (municipalities) setMunicipalities(municipalities);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;

    async function loadPhoto(memberId: string) {
      try {
        const response = await fetch(`${apiUrl()}/api/v1/admin/members/${memberId}/photo`, {
          credentials: "include",
          cache: "no-store",
        });
        if (!response.ok) {
          if (!cancelled) setPhotoUrl(null);
          return;
        }
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setPhotoUrl(objectUrl);
      } catch {
        if (!cancelled) setPhotoUrl(null);
      }
    }

    if (selected?.has_photo || selected?.photo_filename) {
      void loadPhoto(selected.id);
    } else {
      setPhotoUrl(null);
    }

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selected]);

  const filteredStates = useMemo(
    () => states.filter((s) => !regionId || s.parent_id === regionId),
    [states, regionId],
  );
  const formStates = useMemo(
    () => states.filter((s) => !form.region_id || s.parent_id === form.region_id),
    [states, form.region_id],
  );
  const formMunicipalities = useMemo(
    () => municipalities.filter((m) => !form.state_id || m.parent_id === form.state_id),
    [municipalities, form.state_id],
  );
  const editStates = useMemo(
    () => states.filter((s) => !editForm.region_id || s.parent_id === editForm.region_id),
    [states, editForm.region_id],
  );
  const editMunicipalities = useMemo(
    () => municipalities.filter((m) => !editForm.state_id || m.parent_id === editForm.state_id),
    [municipalities, editForm.state_id],
  );

  function territoryLabel(units: TerritoryUnit[], id: string | null | undefined) {
    if (!id) return "—";
    return units.find((u) => u.id === id)?.name ?? "—";
  }

  async function createMember(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(`${apiUrl()}/api/v1/admin/members`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formToPayload(form)),
      });
      const payload = (await response.json()) as { detail?: string };
      if (!response.ok) {
        notify.apiError(payload, "No se pudo crear el miembro.");
        return;
      }
      setForm(emptyForm());
      notify.success("Miembro creado correctamente.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function openPanel(member: Member, mode: Exclude<PanelMode, null>) {
    setBusy(true);
    try {
      const response = await fetch(`${apiUrl()}/api/v1/admin/members/${member.id}`, {
        credentials: "include",
        cache: "no-store",
      });
      const payload = (await response.json()) as Member & { detail?: string };
      if (!response.ok) {
        notify.apiError(payload, "No se pudo cargar el miembro.");
        return;
      }
      setSelected(payload);
      setEditForm(memberToForm(payload));
      setFichaTab("datos");
      setParticipation(null);
      setParticipationError(null);
      setPanelMode(mode);
    } finally {
      setBusy(false);
    }
  }

  function closePanel() {
    setPanelMode(null);
    setFichaTab("datos");
    setParticipation(null);
    setParticipationError(null);
    setSelected(null);
    setEditForm(emptyForm());
    setPhotoUrl(null);
  }

  useEffect(() => {
    if (panelMode !== "preview" || !selected) return;
    const memberId = selected.id;
    let cancelled = false;
    setParticipationBusy(true);
    setParticipationError(null);
    void (async () => {
      try {
        const response = await fetch(`${apiUrl()}/api/v1/admin/members/${memberId}/elections`, {
          credentials: "include",
          cache: "no-store",
        });
        const payload = (await response.json()) as MemberParticipation[] & { detail?: string };
        if (cancelled) return;
        if (!response.ok) {
          setParticipation(null);
          setParticipationError("No se pudo cargar la participación electoral.");
          notify.apiError(payload, "No se pudo cargar la participación electoral.");
          return;
        }
        setParticipation(payload);
      } catch {
        if (!cancelled) {
          setParticipation(null);
          setParticipationError("No se pudo contactar la API.");
          notify.error("No se pudo contactar la API.");
        }
      } finally {
        if (!cancelled) setParticipationBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [panelMode, selected]);

  async function saveMember(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    try {
      const response = await fetch(`${apiUrl()}/api/v1/admin/members/${selected.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formToPayload(editForm)),
      });
      const payload = (await response.json()) as Member & { detail?: string };
      if (!response.ok) {
        notify.apiError(payload, "No se pudo actualizar el miembro.");
        return;
      }
      setSelected(payload);
      setEditForm(memberToForm(payload));
      setPanelMode("preview");
      notify.success("Miembro actualizado correctamente.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function deleteMember(member: Member) {
    const confirmed = window.confirm(
      `¿Eliminar a ${member.full_name}? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      const response = await fetch(`${apiUrl()}/api/v1/admin/members/${member.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { detail?: string };
        notify.apiError(payload, "No se pudo eliminar el miembro.");
        return;
      }
      if (selected?.id === member.id) closePanel();
      notify.success("Miembro eliminado.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhoto(file: File) {
    if (!selected) return;
    setPhotoBusy(true);
    const body = new FormData();
    body.append("file", file);
    try {
      const response = await fetch(`${apiUrl()}/api/v1/admin/members/${selected.id}/photo`, {
        method: "POST",
        credentials: "include",
        body,
      });
      const payload = (await response.json()) as Member & { detail?: string };
      if (!response.ok) {
        notify.apiError(payload, "No se pudo cargar la foto.");
        return;
      }
      setSelected(payload);
      notify.success("Foto actualizada.");
      await load();
    } finally {
      setPhotoBusy(false);
    }
  }

  async function importFile(file: File, dryRun: boolean) {
    setBusy(true);
    const body = new FormData();
    body.append("file", file);
    body.append("dry_run", String(dryRun));
    try {
      const response = await fetch(`${apiUrl()}/api/v1/admin/members/import`, {
        method: "POST",
        credentials: "include",
        body,
      });
      const payload = (await response.json()) as {
        created?: number;
        updated?: number;
        failed?: number;
        detail?: string;
      };
      if (!response.ok) {
        notify.apiError(payload, "Importación fallida.");
        return;
      }
      notify.success(
        `${dryRun ? "Validación" : "Importación"}: +${payload.created ?? 0} / ~${payload.updated ?? 0} / fallos ${payload.failed ?? 0}`,
      );
      if (!dryRun) await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Padrón administrativo</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Catálogo paginado con vista previa, edición, eliminación y relación territorial
            (Región / Estado / Municipio). Si un miembro tiene historial electoral, desactívelo
            en lugar de borrarlo.
          </p>
        </div>

        <div className="space-y-3" aria-label="Resumen del padrón">
          <div>
            <p className="eyebrow mb-2">Estatus</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="card-panel">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Total</p>
                <p className="mt-2 text-3xl font-semibold">{summary?.member_count ?? "—"}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">Miembros registrados</p>
              </div>
              <div className="card-panel">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
                  Estatus activos
                </p>
                <p className="mt-2 text-3xl font-semibold text-emerald-700 dark:text-emerald-300">
                  {summary?.active_member_count ?? "—"}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">Columna Estatus = Activo</p>
              </div>
              <div className="card-panel">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
                  Estatus inactivos
                </p>
                <p className="mt-2 text-3xl font-semibold text-amber-700 dark:text-amber-300">
                  {summary?.inactive_member_count ?? "—"}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">Columna Estatus = Inactivo</p>
              </div>
            </div>
          </div>
          <div>
            <p className="eyebrow mb-2">Tipo de miembro</p>
            <p className="mb-2 text-sm text-[var(--muted)]">
              Categorías de membresía del HUB AgroForest. Votan{" "}
              {(summary?.voting_member_types ?? ["Activo", "Asociado"]).join(" y ")}. El tipo es
              obligatorio. Las categorías vigentes son Activo, Asociado, Aspirante, Honorario y
              Sin tipo.
              {summary?.roster_locked
                ? " El padrón está en veda: no se pueden cambiar correos, documentos ni altas hasta publicar el acta."
                : ""}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {(summary?.member_type_counts ?? []).map((item) => (
                <div className="card-panel" key={item.member_type}>
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
                    {item.member_type}
                  </p>
                  <p className="mt-2 text-3xl font-semibold">{item.count}</p>
                </div>
              ))}
              {!summary ? (
                <div className="card-panel">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Tipo</p>
                  <p className="mt-2 text-3xl font-semibold">—</p>
                </div>
              ) : null}
            </div>
          </div>
          <div>
            <p className="eyebrow mb-2">Elegibilidad electoral</p>
            <p className="mb-2 text-sm text-[var(--muted)]">
              ACTIVE + Vivo confirmado + Tipo con voto (
              {(summary?.voting_member_types ?? ["Activo", "Asociado"]).join(" y ")}). El tipo vacío
              no vota.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="card-panel">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
                  Elegibles para votar
                </p>
                <p className="mt-2 text-3xl font-semibold text-emerald-700 dark:text-emerald-300">
                  {summary?.eligible_voter_count ?? "—"}
                </p>
              </div>
              <div className="card-panel">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
                  No elegibles
                </p>
                <p className="mt-2 text-3xl font-semibold text-amber-700 dark:text-amber-300">
                  {summary?.ineligible_voter_count ?? "—"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[200px] flex-1 text-sm font-bold">
            Buscar
            <input
              className="input-field mt-1"
              value={query}
              onChange={(e) => {
                setPage(1);
                setQuery(e.target.value);
              }}
              placeholder="Nro. CIV, DNI, nombre, región…"
            />
          </label>
          <label className="min-w-[160px] text-sm font-bold">
            Región
            <select
              className="input-field mt-1"
              value={regionId}
              onChange={(e) => {
                setPage(1);
                setRegionId(e.target.value);
                setStateId("");
              }}
            >
              <option value="">Todas</option>
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-[160px] text-sm font-bold">
            Estado
            <select
              className="input-field mt-1"
              value={stateId}
              onChange={(e) => {
                setPage(1);
                setStateId(e.target.value);
              }}
            >
              <option value="">Todos</option>
              {filteredStates.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-[140px] text-sm font-bold">
            Estatus
            <select
              className="input-field mt-1"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="">Todos</option>
              <option value="ACTIVE">Activo</option>
              <option value="INACTIVE">Inactivo</option>
            </select>
          </label>
          <label className="min-w-[120px] text-sm font-bold">
            Vivo
            <select
              className="input-field mt-1"
              value={aliveFilter}
              onChange={(e) => {
                setPage(1);
                setAliveFilter(e.target.value);
              }}
            >
              <option value="">Todos</option>
              <option value="true">Sí</option>
              <option value="false">No</option>
            </select>
          </label>
          <a className="btn btn-secondary" href={`${apiUrl()}/api/v1/admin/members/template`}>
            Descargar plantilla
          </a>
          <a className="btn btn-secondary" href={`${apiUrl()}/api/v1/admin/members/export`}>
            Exportar XLSX
          </a>
          <label className="btn btn-secondary cursor-pointer">
            Importar
            <input
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importFile(file, false);
                e.target.value = "";
              }}
            />
          </label>
          <label className="btn btn-secondary cursor-pointer">
            Solo validar
            <input
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importFile(file, true);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        <form
          className="grid items-start gap-3 rounded-xl border border-dashed border-[var(--line)] p-4 md:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) => void createMember(e)}
        >
          <input
            className="input-field"
            placeholder="Nombre completo"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
          <input
            className="input-field"
            placeholder="Documento"
            required
            value={form.dni}
            onChange={(e) => setForm({ ...form, dni: e.target.value })}
          />
          <input
            className="input-field"
            placeholder="Correo"
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <input
            className="input-field"
            placeholder="Nro. CIV"
            value={form.registry_code}
            onChange={(e) => setForm({ ...form, registry_code: e.target.value })}
          />
          <select
            className="input-field"
            required
            value={form.member_type}
            onChange={(e) => setForm({ ...form, member_type: e.target.value })}
          >
            <option value="">Tipo obligatorio</option>
            {ASSIGNABLE_MEMBER_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <input
            className="input-field"
            placeholder="Década"
            type="number"
            value={form.decade}
            onChange={(e) => setForm({ ...form, decade: e.target.value })}
          />
          <input
            className="input-field"
            placeholder="Año de Graduación"
            type="number"
            value={form.graduation_year}
            onChange={(e) => setForm({ ...form, graduation_year: e.target.value })}
          />
          <select
            className="input-field"
            value={form.sex}
            onChange={(e) => setForm({ ...form, sex: e.target.value })}
          >
            <option value="">Sexo</option>
            <option value="M">Masculino</option>
            <option value="F">Femenino</option>
          </select>
          <select
            className="input-field"
            value={form.region_id}
            onChange={(e) =>
              setForm({
                ...form,
                region_id: e.target.value,
                state_id: "",
                municipality_id: "",
              })
            }
          >
            <option value="">Región</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            className="input-field"
            value={form.state_id}
            onChange={(e) =>
              setForm({
                ...form,
                state_id: e.target.value,
                municipality_id: "",
              })
            }
          >
            <option value="">Estado</option>
            {formStates.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            className="input-field"
            value={form.municipality_id}
            onChange={(e) => setForm({ ...form, municipality_id: e.target.value })}
          >
            <option value="">Municipio</option>
            {formMunicipalities.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <input
            className="input-field"
            placeholder="Título"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <input
            className="input-field"
            placeholder="Universidad del título"
            value={form.university}
            onChange={(e) => setForm({ ...form, university: e.target.value })}
          />
          <div className="md:col-span-2">
            <p className="mb-2 text-sm font-bold text-[var(--ink)]">Menciones de carrera</p>
            <MentionFields
              values={form.mentions}
              onChange={(mentions) => setForm({ ...form, mentions })}
            />
          </div>
          <button className="btn btn-primary lg:col-span-1" type="submit" disabled={busy}>
            Alta rápida
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[var(--line)] text-[var(--muted)]">
              <tr>
                <th className="px-2 py-2">Nro. CIV</th>
                <th className="px-2 py-2">Nombre</th>
                <th className="px-2 py-2">Documento</th>
                <th className="px-2 py-2">Región</th>
                <th className="px-2 py-2">Estado</th>
                <th className="px-2 py-2">Municipio</th>
                <th className="px-2 py-2">Estatus</th>
                <th className="px-2 py-2">Vivo</th>
                <th className="px-2 py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {(data?.items ?? []).map((member) => (
                <tr key={member.id} className="border-b border-[var(--line)]/70">
                  <td className="px-2 py-2 font-mono text-xs">{member.registry_code ?? "—"}</td>
                  <td className="px-2 py-2 font-semibold">{member.full_name}</td>
                  <td className="px-2 py-2">{member.dni}</td>
                  <td className="px-2 py-2">
                    {territoryLabel(regions, member.region_id) !== "—"
                      ? territoryLabel(regions, member.region_id)
                      : (member.region ?? "—")}
                  </td>
                  <td className="px-2 py-2">
                    {territoryLabel(states, member.state_id) !== "—"
                      ? territoryLabel(states, member.state_id)
                      : (member.section ?? "—")}
                  </td>
                  <td className="px-2 py-2">
                    {territoryLabel(municipalities, member.municipality_id) !== "—"
                      ? territoryLabel(municipalities, member.municipality_id)
                      : (member.location ?? "—")}
                  </td>
                  <td className="px-2 py-2">{member.status}</td>
                  <td className="px-2 py-2">
                    {member.alive === true ? "Sí" : member.alive === false ? "No" : "—"}
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex flex-wrap justify-end gap-1">
                      <button
                        type="button"
                        className="btn btn-secondary !rounded-lg !px-2.5 !py-1.5 text-xs"
                        onClick={() => void openPanel(member, "preview")}
                        disabled={busy}
                      >
                        Vista previa
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary !rounded-lg !px-2.5 !py-1.5 text-xs"
                        onClick={() => void openPanel(member, "edit")}
                        disabled={busy}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary !rounded-lg !px-2.5 !py-1.5 text-xs text-red-700 dark:text-red-300"
                        onClick={() => void deleteMember(member)}
                        disabled={busy}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--muted)]">
            {data
              ? `${data.total} miembros · página ${data.page}/${data.total_pages}`
              : busy
                ? "Cargando…"
                : "Sin datos"}
          </span>
          <div className="flex gap-2">
            <button
              className="btn btn-secondary"
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Anterior
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              disabled={!data || page >= data.total_pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {panelMode && selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 dark:bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-panel-title"
          onClick={closePanel}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 id="member-panel-title" className="text-lg font-semibold">
                  {panelMode === "preview" ? "Vista previa" : "Editar miembro"}
                </h3>
                <p className="text-sm text-[var(--muted)]">{selected.full_name}</p>
              </div>
              <button type="button" className="btn btn-secondary !px-3 !py-1.5" onClick={closePanel}>
                Cerrar
              </button>
            </div>

            {panelMode === "preview" ? (
              <div className="space-y-4">
                <div role="tablist" aria-label="Ficha del miembro" className="flex gap-2 border-b border-[var(--line)]">
                  {(
                    [
                      ["datos", "Datos"],
                      ["documentos", "Documentos"],
                      ["participacion", "Participación"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={fichaTab === id}
                      className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${
                        fichaTab === id
                          ? "border-[var(--primary)] text-[var(--ink)]"
                          : "border-transparent text-[var(--muted)]"
                      }`}
                      onClick={() => setFichaTab(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {fichaTab === "participacion" ? (
                  <MemberParticipationList
                    busy={participationBusy}
                    items={participation}
                    error={participationError}
                  />
                ) : fichaTab === "documentos" ? (
                  <MemberDocumentsPanel
                    member={selected}
                    onMemberUpdated={(payload) => {
                      setSelected(payload);
                      setEditForm(memberToForm(payload));
                    }}
                  />
                ) : (
              <div className="grid gap-6 md:grid-cols-[200px_1fr]">
                <div className="space-y-3">
                  <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--background)]">
                    {photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photoUrl}
                        alt={`Foto de ${selected.full_name}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="px-3 text-center text-sm text-[var(--muted)]">
                        Sin fotografía
                      </span>
                    )}
                  </div>
                  <label className="btn btn-secondary w-full cursor-pointer !rounded-lg">
                    {photoBusy ? "Subiendo…" : "Subir foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      disabled={photoBusy}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void uploadPhoto(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <dl className="grid gap-3 sm:grid-cols-2">
                  {[
                    ["Nro. CIV", selected.registry_code ?? "—"],
                    ["Documento", selected.dni],
                    ["Correo", selected.email],
                    ["Estatus", selected.status],
                    ["Tipo", selected.member_type ?? "—"],
                    ["Membresía (meses)", String(selected.membership_months)],
                    ["Década", selected.decade != null ? String(selected.decade) : "—"],
                    [
                      "Año de Graduación",
                      selected.graduation_year != null ? String(selected.graduation_year) : "—",
                    ],
                    ["Semestre", selected.semester ?? "—"],
                    [
                      "Sexo",
                      selected.sex === "M"
                        ? "Masculino"
                        : selected.sex === "F"
                          ? "Femenino"
                          : (selected.sex ?? "—"),
                    ],
                    [
                      "Vivo",
                      selected.alive === true ? "Sí" : selected.alive === false ? "No" : "—",
                    ],
                    [
                      "Región",
                      territoryLabel(regions, selected.region_id) !== "—"
                        ? territoryLabel(regions, selected.region_id)
                        : (selected.region ?? "—"),
                    ],
                    [
                      "Estado",
                      territoryLabel(states, selected.state_id) !== "—"
                        ? territoryLabel(states, selected.state_id)
                        : (selected.section ?? "—"),
                    ],
                    [
                      "Municipio",
                      territoryLabel(municipalities, selected.municipality_id) !== "—"
                        ? territoryLabel(municipalities, selected.municipality_id)
                        : (selected.location ?? "—"),
                    ],
                    ["Título", selected.title ?? "—"],
                    ["Universidad", selected.university ?? "—"],
                    ["Mención", selected.mention?.split("\n").filter(Boolean).join("\n") || "—"],
                    ["Fecha grado", selected.graduation_date ?? "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-[var(--line)] px-3 py-2">
                      <dt className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
                        {label}
                      </dt>
                      <dd className="mt-1 whitespace-pre-line text-sm font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="flex flex-wrap gap-2 md:col-span-2">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setPanelMode("edit")}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary text-red-700 dark:text-red-300"
                    onClick={() => void deleteMember(selected)}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
                )}
              </div>
            ) : (
              <form className="grid gap-3 md:grid-cols-2" onSubmit={(e) => void saveMember(e)}>
                <div className="space-y-3 md:row-span-6">
                  <div className="flex aspect-[3/4] max-h-72 items-center justify-center overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--background)]">
                    {photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photoUrl}
                        alt={`Foto de ${selected.full_name}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="px-3 text-center text-sm text-[var(--muted)]">
                        Sin fotografía
                      </span>
                    )}
                  </div>
                  <label className="btn btn-secondary w-full cursor-pointer !rounded-lg">
                    {photoBusy ? "Subiendo…" : "Subir foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      disabled={photoBusy}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void uploadPhoto(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <label className="text-sm font-bold">
                  Nombre completo
                  <input
                    className="input-field mt-1"
                    required
                    value={editForm.full_name}
                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold">
                  Documento
                  <input
                    className="input-field mt-1"
                    required
                    value={editForm.dni}
                    onChange={(e) => setEditForm({ ...editForm, dni: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold">
                  Correo
                  <input
                    className="input-field mt-1"
                    required
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold">
                  Estatus
                  <select
                    className="input-field mt-1"
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  >
                    <option value="ACTIVE">Activo</option>
                    <option value="INACTIVE">Inactivo</option>
                  </select>
                </label>
                <label className="text-sm font-bold">
                  Vivo
                  <select
                    className="input-field mt-1"
                    value={editForm.alive}
                    onChange={(e) => setEditForm({ ...editForm, alive: e.target.value })}
                  >
                    <option value="">Sin definir</option>
                    <option value="true">Sí</option>
                    <option value="false">No</option>
                  </select>
                </label>
                <label className="text-sm font-bold">
                  Nro. CIV
                  <input
                    className="input-field mt-1"
                    value={editForm.registry_code}
                    onChange={(e) => setEditForm({ ...editForm, registry_code: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold">
                  Tipo de miembro
                  <select
                    className="input-field mt-1"
                    required
                    value={canonicalAssignableMemberType(editForm.member_type)}
                    onChange={(e) => setEditForm({ ...editForm, member_type: e.target.value })}
                  >
                    <option value="">
                      {editForm.member_type.trim()
                        ? `Reasignar tipo (${editForm.member_type})`
                        : "Sin tipo — seleccione una categoría"}
                    </option>
                    {ASSIGNABLE_MEMBER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-bold">
                  Década
                  <input
                    className="input-field mt-1"
                    type="number"
                    min={0}
                    value={editForm.decade}
                    onChange={(e) => setEditForm({ ...editForm, decade: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold">
                  Año de Graduación
                  <input
                    className="input-field mt-1"
                    type="number"
                    min={1900}
                    max={2100}
                    value={editForm.graduation_year}
                    onChange={(e) =>
                      setEditForm({ ...editForm, graduation_year: e.target.value })
                    }
                  />
                </label>
                <label className="text-sm font-bold">
                  Sexo
                  <select
                    className="input-field mt-1"
                    value={editForm.sex}
                    onChange={(e) => setEditForm({ ...editForm, sex: e.target.value })}
                  >
                    <option value="">Sin definir</option>
                    <option value="M">Masculino</option>
                    <option value="F">Femenino</option>
                  </select>
                </label>
                <label className="text-sm font-bold">
                  Membresía (meses)
                  <input
                    className="input-field mt-1"
                    type="number"
                    min={0}
                    value={editForm.membership_months}
                    onChange={(e) =>
                      setEditForm({ ...editForm, membership_months: e.target.value })
                    }
                  />
                </label>
                <label className="text-sm font-bold">
                  Región
                  <select
                    className="input-field mt-1"
                    value={editForm.region_id}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        region_id: e.target.value,
                        state_id: "",
                        municipality_id: "",
                      })
                    }
                  >
                    <option value="">Seleccione región</option>
                    {regions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-bold">
                  Estado
                  <select
                    className="input-field mt-1"
                    value={editForm.state_id}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        state_id: e.target.value,
                        municipality_id: "",
                      })
                    }
                  >
                    <option value="">Seleccione estado</option>
                    {editStates.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-bold">
                  Municipio
                  <select
                    className="input-field mt-1"
                    value={editForm.municipality_id}
                    onChange={(e) =>
                      setEditForm({ ...editForm, municipality_id: e.target.value })
                    }
                  >
                    <option value="">Seleccione municipio</option>
                    {editMunicipalities.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-bold">
                  Título
                  <input
                    className="input-field mt-1"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold">
                  Universidad del título
                  <input
                    className="input-field mt-1"
                    value={editForm.university}
                    onChange={(e) => setEditForm({ ...editForm, university: e.target.value })}
                  />
                </label>
                <div className="text-sm font-bold md:col-span-2">
                  Menciones de carrera
                  <div className="mt-1 font-normal">
                    <MentionFields
                      values={editForm.mentions}
                      onChange={(mentions) => setEditForm({ ...editForm, mentions })}
                    />
                  </div>
                </div>
                <label className="text-sm font-bold">
                  Fecha de grado
                  <input
                    className="input-field mt-1"
                    type="date"
                    value={editForm.graduation_date}
                    onChange={(e) => setEditForm({ ...editForm, graduation_date: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold md:col-span-2">
                  Reseña breve
                  <textarea
                    className="input-field mt-1 min-h-32"
                    maxLength={4000}
                    value={editForm.biography}
                    onChange={(e) => setEditForm({ ...editForm, biography: e.target.value })}
                    placeholder="Resumen de la trayectoria del miembro"
                  />
                </label>
                <div className="flex flex-wrap gap-2 md:col-span-2">
                  <button className="btn btn-primary" type="submit" disabled={busy}>
                    Guardar cambios
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => setPanelMode("preview")}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
