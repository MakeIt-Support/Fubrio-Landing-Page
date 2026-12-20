"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  Eye,
  EyeOff,
  History,
  Inbox,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Newspaper,
  NotebookPen,
  Package,
  Plus,
  Reply,
  Save,
  Send,
  Settings,
  Trash2,
  UserCheck,
  Users,
  Wrench,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { apiCall, formatDate } from "@/lib/api";
import { ComposeModal, EmailPanel, type ComposeState } from "./EmailPanel";
import { NewsletterPanel } from "./NewsletterPanel";
import { AuditPanel } from "./AuditPanel";
import { SettingsPanel } from "./SettingsPanel";
import { StaffPanel } from "./StaffPanel";

export type Section =
  | "overview"
  | "emails"
  | "notes"
  | "products"
  | "services"
  | "team"
  | "inquiries"
  | "subscribers"
  | "newsletters"
  | "staff"
  | "audit"
  | "settings";
export type Row = Record<string, unknown>;

const ALLOWED_EMAILS = ["nithincrazy081563@gmail.com", "hello@fubrio.in"];

const NAV: { id: Section; label: string; icon: typeof Inbox }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "emails", label: "Emails", icon: Mail },
  { id: "inquiries", label: "Orders and inquiries", icon: Inbox },
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "products", label: "Products", icon: Package },
  { id: "services", label: "Services", icon: Wrench },
  { id: "team", label: "Team", icon: Users },
  { id: "subscribers", label: "Subscribers", icon: Send },
  { id: "newsletters", label: "Newsletter", icon: Newspaper },
  { id: "staff", label: "Staff", icon: UserCheck },
  { id: "audit", label: "Audit log", icon: History },
  { id: "settings", label: "Settings", icon: Settings },
];

export function createAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "fubrio-admin-auth" },
  });
}

function text(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function num(value: unknown): number {
  return typeof value === "number" ? value : Number(value) || 0;
}

type FieldType = "text" | "textarea" | "number" | "lines" | "checkbox";

interface FieldDef {
  key: string;
  label: string;
  type?: FieldType;
  placeholder?: string;
  wide?: boolean;
  rows?: number;
}

interface CrudConfig {
  table: string;
  title: string;
  hint: string;
  orderBy: string;
  fields: FieldDef[];
  makeNew: () => Row;
  fromRow: (row: Row) => Row;
  label: (draft: Row) => string;
}

function toDraft(config: CrudConfig, row: Row): Row {
  const draft: Row = { ...row };
  config.fields.forEach((field) => {
    if (field.type === "lines") {
      draft[field.key] = Array.isArray(row[field.key]) ? (row[field.key] as string[]).join("\n") : "";
    }
  });
  return draft;
}

function toPayload(config: CrudConfig, draft: Row): Row {
  const payload: Row = {};
  config.fields.forEach((field) => {
    const raw = draft[field.key];
    if (field.type === "number") payload[field.key] = Number(raw) || 0;
    else if (field.type === "checkbox") payload[field.key] = Boolean(raw);
    else if (field.type === "lines")
      payload[field.key] = text(raw)
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
    else payload[field.key] = text(raw).trim();
  });
  return payload;
}

const CRUD: Record<"notes" | "products" | "services" | "team", CrudConfig> = {
  notes: {
    table: "posts",
    title: "Notes",
    hint: "These show up in the Journal on the website. Newest note is first by sort order.",
    orderBy: "sort_order",
    fields: [
      { key: "id", label: "ID", placeholder: "fb-new-note" },
      { key: "title", label: "Title" },
      { key: "excerpt", label: "Short summary", type: "textarea", rows: 2, wide: true },
      { key: "content", label: "Full note (leave a blank line between paragraphs)", type: "textarea", rows: 10, wide: true },
      { key: "tag", label: "Tag", placeholder: "FubriOne, Deoid, Bloom or Studio" },
      { key: "read_time", label: "Read time (minutes)", type: "number" },
      { key: "published_at", label: "Date (YYYY-MM-DD)", placeholder: "2026-12-18" },
      { key: "sort_order", label: "Sort order (1 is first)", type: "number" },
    ],
    makeNew: () => ({
      id: "",
      title: "",
      excerpt: "",
      content: "",
      tag: "Studio",
      read_time: 3,
      published_at: new Date().toISOString().slice(0, 10),
      sort_order: 1,
    }),
    fromRow: (row) => ({ ...row, published_at: text(row.published_at).slice(0, 10) }),
    label: (draft) => text(draft.title) || "Untitled note",
  },
  products: {
    table: "products",
    title: "Products",
    hint: "The three live products on the home page, plus any new one you add.",
    orderBy: "sort_order",
    fields: [
      { key: "id", label: "ID", placeholder: "pr-new" },
      { key: "name", label: "Name" },
      { key: "tagline", label: "Tagline", wide: true },
      { key: "description", label: "Description", type: "textarea", rows: 5, wide: true },
      { key: "tags", label: "Tags (one per line)", type: "lines", rows: 2 },
      { key: "technologies", label: "Tech (one per line)", type: "lines", rows: 3 },
      { key: "stat_one_label", label: "Stat 1 label" },
      { key: "stat_one_value", label: "Stat 1 value" },
      { key: "stat_two_label", label: "Stat 2 label" },
      { key: "stat_two_value", label: "Stat 2 value" },
      { key: "link", label: "Link", placeholder: "https://" },
      { key: "status", label: "Status", placeholder: "Live" },
      { key: "sort_order", label: "Sort order", type: "number" },
    ],
    makeNew: () => ({
      id: "",
      name: "",
      tagline: "",
      description: "",
      tags: "",
      technologies: "",
      stat_one_label: "",
      stat_one_value: "",
      stat_two_label: "",
      stat_two_value: "",
      link: "",
      status: "Live",
      sort_order: 4,
    }),
    fromRow: (row) => row,
    label: (draft) => text(draft.name) || "Untitled product",
  },
  services: {
    table: "services",
    title: "Services",
    hint: "The services list in the Products and services section.",
    orderBy: "sort_order",
    fields: [
      { key: "id", label: "ID", placeholder: "sv-new" },
      { key: "name", label: "Name" },
      { key: "category", label: "Category", placeholder: "Build, AI, Creative, Community or Infrastructure" },
      { key: "summary", label: "Summary", type: "textarea", rows: 3, wide: true },
      { key: "deliverables", label: "Deliverables (one per line)", type: "lines", rows: 3, wide: true },
      { key: "sort_order", label: "Sort order", type: "number" },
    ],
    makeNew: () => ({ id: "", name: "", category: "Build", summary: "", deliverables: "", sort_order: 9 }),
    fromRow: (row) => row,
    label: (draft) => text(draft.name) || "Untitled service",
  },
  team: {
    table: "team_members",
    title: "Team",
    hint: "Founder and team cards. Leave the photo empty to show initials.",
    orderBy: "sort_order",
    fields: [
      { key: "id", label: "ID", placeholder: "tm-new" },
      { key: "name", label: "Name" },
      { key: "role", label: "Role" },
      { key: "bio", label: "Bio", type: "textarea", rows: 3, wide: true },
      { key: "photo", label: "Photo path or URL", placeholder: "/team/name.webp" },
      { key: "email", label: "Email" },
      { key: "linkedin", label: "LinkedIn URL" },
      { key: "instagram", label: "Instagram URL" },
      { key: "website", label: "Website URL" },
      { key: "sort_order", label: "Sort order", type: "number" },
      { key: "founder", label: "Show as founder", type: "checkbox" },
    ],
    makeNew: () => ({
      id: "",
      name: "",
      role: "",
      bio: "",
      photo: "",
      email: "",
      linkedin: "",
      instagram: "",
      website: "",
      founder: false,
      sort_order: 3,
    }),
    fromRow: (row) => row,
    label: (draft) => text(draft.name) || "Unnamed member",
  },
};

function EditorCard({
  config,
  row,
  isNew,
  onCancel,
  onSaved,
  onDeleted,
  supabase,
  readOnly = false,
}: {
  config: CrudConfig;
  row: Row;
  isNew: boolean;
  onCancel: () => void;
  onSaved: () => void;
  onDeleted: () => void;
  supabase: SupabaseClient;
  readOnly?: boolean;
}) {
  const [draft, setDraft] = useState<Row>(() => toDraft(config, row));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key: string, value: unknown) => setDraft((current) => ({ ...current, [key]: value }));
  const locked = readOnly;

  const save = async () => {
    const payload = toPayload(config, draft);
    if (!text(payload.id)) {
      setError("ID is required.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: saveError } = await supabase.from(config.table).upsert(payload, { onConflict: "id" });
    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    onSaved();
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${config.label(draft)}"? This cannot be undone.`)) return;
    setBusy(true);
    setError("");
    const { error: deleteError } = await supabase.from(config.table).delete().eq("id", text(draft.id));
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    onDeleted();
  };

  return (
    <div className="rounded-2xl border border-white/15 bg-graphite/70 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-[1.2rem] font-medium tracking-[-0.02em] text-bone">
          {isNew ? `New ${config.title.toLowerCase().replace(/s$/, "")}` : config.label(draft)}
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onCancel} className="btn-ghost px-4 py-2 text-[12px]">
            {locked ? "Close" : "Cancel"}
          </button>
          {!isNew && !locked && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full border border-copper/50 px-4 py-2 text-[12px] font-semibold text-copper transition hover:bg-copper/10 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
          {!locked && (
            <button type="button" onClick={save} disabled={busy} className="btn-copper px-4 py-2 text-[12px]">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {config.fields.map((field) => (
          <div key={field.key} className={field.wide || field.type === "textarea" ? "sm:col-span-2" : ""}>
            <label htmlFor={`f-${field.key}`} className="label">
              {field.label}
            </label>
            {field.type === "textarea" ? (
              <textarea
                id={`f-${field.key}`}
                rows={field.rows ?? 4}
                value={text(draft[field.key])}
                onChange={(event) => set(field.key, event.target.value)}
                placeholder={field.placeholder}
                disabled={locked}
                className="field resize-y disabled:opacity-70"
              />
            ) : field.type === "lines" ? (
              <textarea
                id={`f-${field.key}`}
                rows={field.rows ?? 3}
                value={text(draft[field.key])}
                onChange={(event) => set(field.key, event.target.value)}
                placeholder={field.placeholder}
                disabled={locked}
                className="field resize-y disabled:opacity-70"
              />
            ) : field.type === "checkbox" ? (
              <label className="mt-1 flex cursor-pointer items-center gap-2.5 text-[13px] text-mist">
                <input
                  id={`f-${field.key}`}
                  type="checkbox"
                  checked={Boolean(draft[field.key])}
                  onChange={(event) => set(field.key, event.target.checked)}
                  disabled={locked}
                  className="h-4 w-4 appearance-none rounded border border-line bg-white/[0.03] checked:border-copper checked:bg-copper"
                />
                Yes
              </label>
            ) : (
              <input
                id={`f-${field.key}`}
                type={field.type === "number" ? "number" : "text"}
                value={text(draft[field.key])}
                onChange={(event) => set(field.key, event.target.value)}
                placeholder={field.placeholder}
                disabled={locked || (field.key === "id" && !isNew)}
                className="field disabled:opacity-50"
              />
            )}
          </div>
        ))}
      </div>

      {error && <p className="mt-3 text-[12px] text-copper">{error}</p>}
    </div>
  );
}

function Login({ supabase, onDone }: { supabase: SupabaseClient; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [passkey, setPasskey] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!ALLOWED_EMAILS.includes(clean)) {
      setError("This email is not allowed to sign in.");
      return;
    }
    if (!passkey) {
      setError("Enter your passkey.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: authError } = await supabase.auth.signInWithPassword({ email: clean, password: passkey });
    setBusy(false);
    if (authError) {
      setError("Wrong email or passkey.");
      return;
    }
    onDone();
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <a href="/" className="mb-6 inline-block">
          <Logo />
        </a>
        <form onSubmit={submit} noValidate className="panel panel-glow p-7 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white/[0.04] text-copper">
              <Lock className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h1 className="font-display text-[1.5rem] font-medium tracking-[-0.03em] text-bone">Admin sign in</h1>
              <p className="text-[12px] text-fog">Fubrio dashboard</p>
            </div>
          </div>

          <div className="mt-6">
            <label htmlFor="admin-email" className="label">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@fubrio.in"
              className="field"
            />
          </div>

          <div className="mt-4">
            <label htmlFor="admin-passkey" className="label">
              Passkey
            </label>
            <div className="relative">
              <input
                id="admin-passkey"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={passkey}
                onChange={(event) => setPasskey(event.target.value)}
                placeholder="Your passkey"
                className="field pr-11"
              />
              <button
                type="button"
                onClick={() => setShow((value) => !value)}
                aria-label={show ? "Hide passkey" : "Show passkey"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-fog transition hover:text-bone"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-copper/40 bg-copper/10 px-3.5 py-2.5 text-[12px] text-mist">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary mt-6 w-full py-3">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Sign in
          </button>
        </form>
        <p className="mt-4 text-center text-[12px] text-fog">
          <a href="/" className="underline-offset-4 hover:text-bone hover:underline">
            Back to fubrio.in
          </a>
        </p>
      </div>
    </div>
  );
}

export function CrudPanel({
  section,
  supabase,
  onChanged,
  can = () => true,
}: {
  section: "notes" | "products" | "services" | "team";
  supabase: SupabaseClient;
  onChanged: () => void;
  can?: (action: "view" | "create" | "edit" | "delete") => boolean;
}) {
  const config = CRUD[section];
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: loadError } = await supabase.from(config.table).select("*").order(config.orderBy, { ascending: true });
    setLoading(false);
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setRows((data as Row[]) ?? []);
  }, [config, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const changed = () => {
    setEditingId(null);
    setCreating(false);
    void load();
    onChanged();
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="font-display text-[2rem] font-medium leading-none tracking-[-0.04em] text-bone">{config.title}</h2>
          <p className="mt-2 max-w-xl text-[13px] text-fog">{config.hint}</p>
        </div>
        {can("create") && (
          <button type="button" onClick={() => { setCreating(true); setEditingId(null); }} className="btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            Add new
          </button>
        )}
      </div>

      {error && <p className="mt-5 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{error}</p>}

      {creating && (
        <div className="mt-5">
          <EditorCard
            config={config}
            row={config.makeNew()}
            isNew
            onCancel={() => setCreating(false)}
            onSaved={changed}
            onDeleted={changed}
            supabase={supabase}
          />
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[13px] text-fog">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading {config.title.toLowerCase()}...
        </div>
      ) : rows.length === 0 ? (
        <p className="py-12 text-[13px] text-fog">Nothing here yet. Use Add new to create the first one.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map((row) => {
            const id = text(row.id);
            if (editingId === id) {
              return (
                <li key={id}>
                  <EditorCard
                    config={config}
                    row={config.fromRow(row)}
                    isNew={false}
                    onCancel={() => setEditingId(null)}
                    onSaved={changed}
                    onDeleted={changed}
                    supabase={supabase}
                    readOnly={!can("edit")}
                  />
                </li>
              );
            }
            return (
              <li key={id}>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-coal/70 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate font-display text-[1.1rem] font-medium tracking-[-0.02em] text-bone">
                      {config.label(config.fromRow(row))}
                    </p>
                    <p className="mt-1 text-[12px] text-fog">
                      <span className="font-mono">{id}</span>
                      {text(row.published_at) ? ` / ${text(row.published_at).slice(0, 10)}` : ""}
                      {text(row.tag) ? ` / ${text(row.tag)}` : ""}
                      {text(row.category) ? ` / ${text(row.category)}` : ""}
                      {text(row.role) ? ` / ${text(row.role)}` : ""}
                      {row.sort_order != null ? ` / order ${num(row.sort_order)}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setEditingId(id); setCreating(false); }}
                    className="btn-ghost shrink-0 px-4 py-2 text-[12px]"
                  >
                    {can("edit") ? "Edit" : "View"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function InquiriesPanel({
  supabase,
  onChanged,
  can = () => true,
  canReply = false,
}: {
  supabase: SupabaseClient;
  onChanged: () => void;
  can?: (action: "view" | "update" | "delete") => boolean;
  canReply?: boolean;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<"all" | "new" | "read" | "replied" | "archived">("all");
  const [compose, setCompose] = useState<ComposeState | null>(null);
  const [fromList, setFromList] = useState<string[]>(["hello@fubrio.in", "support@fubrio.in"]);
  const [providers, setProviders] = useState<{ id: string; name: string; kind: string; model?: string; enabled?: boolean }[]>([]);
  const [defaultProvider, setDefaultProvider] = useState("");

  useEffect(() => {
    apiCall<{ email?: { from_addresses?: string[] }; ai?: { providers?: typeof providers; default_provider?: string } }>(
      supabase,
      "/api/settings",
    )
      .then((res) => {
        if (res.email?.from_addresses?.length) setFromList(res.email.from_addresses);
        if (res.ai?.providers) setProviders(res.ai.providers);
        if (res.ai?.default_provider) setDefaultProvider(res.ai.default_provider);
      })
      .catch(() => {});
  }, [supabase]);

  const startReply = (row: Row) => {
    setNotice("");
    const ref = text(row.ref);
    const first = text(row.name).trim().split(/\s+/)[0] || "there";
    const orderSubject = `Order ${ref} received - Fubrio`;
    const details = [
      `Order ID: ${ref}`,
      `Name: ${text(row.name)}`,
      `Email: ${text(row.email)}`,
      text(row.handle) ? `Company or project: ${text(row.handle)}` : "",
      `Request type: ${text(row.role) === "partnership" ? "Partnership" : "Project"}`,
      text(row.audience_scale) ? `Type: ${text(row.audience_scale)}` : "",
      text(row.budget) ? `Budget: ${text(row.budget)}` : "",
      text(row.website) ? `Website: ${text(row.website)}` : "",
      "",
      "Message:",
      text(row.message),
    ]
      .filter((line, i, arr) => line !== "" || arr[i - 1] !== "")
      .join("\n");
    setCompose({
      from: fromList[0] || "hello@fubrio.in",
      to: text(row.email),
      cc: "",
      bcc: "",
      subject: `Re: ${orderSubject}`,
      text: `Hi ${first},\n\n`,
      replyToEmail: text(row.email),
      inquiryId: text(row.id),
      thread: [
        {
          direction: "in",
          from: `${text(row.name)} <${text(row.email)}>`,
          subject: orderSubject,
          date: formatDate(row.created_at),
          text: details,
        },
      ],
    });
  };

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase.from("inquiries").select("*").order("created_at", { ascending: false });
    setLoading(false);
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setRows((data as Row[]) ?? []);
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = async (id: string, status: string) => {
    const { error: updateError } = await supabase.from("inquiries").update({ status }).eq("id", id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    void load();
    onChanged();
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this inquiry?")) return;
    const { error: deleteError } = await supabase.from("inquiries").delete().eq("id", id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    void load();
    onChanged();
  };

  const shown = useMemo(() => {
    if (filter === "all") return rows;
    return rows.filter((row) => text(row.status || "new") === filter);
  }, [rows, filter]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="font-display text-[2rem] font-medium leading-none tracking-[-0.04em] text-bone">Orders and inquiries</h2>
          <p className="mt-2 max-w-xl text-[13px] text-fog">Every form sent from fubrio.in, with its order ID. The person gets an order email automatically.</p>
        </div>
        <div className="flex gap-1 rounded-full border border-line bg-coal/70 p-1">
          {(["all", "new", "read", "replied", "archived"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold capitalize transition ${
                filter === item ? "bg-bone text-ink" : "text-fog hover:text-bone"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="mt-5 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{error}</p>}
      {notice && (
        <p className="mt-4 rounded-xl border border-copper/30 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{notice}</p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[13px] text-fog">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading inquiries...
        </div>
      ) : shown.length === 0 ? (
        <p className="py-12 text-[13px] text-fog">No inquiries in this view yet.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {shown.map((row) => {
            const id = text(row.id);
            const status = text(row.status || "new");
            return (
              <li key={id} className="rounded-2xl border border-line bg-coal/70 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-copper">Order ID: {text(row.ref)}</span>
                      <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-fog">
                        {text(row.role)}
                      </span>
                      <span className="font-mono text-[10px] text-fog">{text(row.created_at).slice(0, 16).replace("T", " ")}</span>
                      {row.confirmation_sent_at ? (
                        <span className="rounded-full border border-copper/30 bg-copper/10 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-copper">
                          Email sent
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-[15px] font-medium text-bone">
                      {text(row.name)} <span className="font-normal text-fog">/ {text(row.email)}</span>
                    </p>
                    <p className="mt-1 text-[12.5px] text-mist">
                      {text(row.handle)}
                      {text(row.audience_scale) ? ` / ${text(row.audience_scale)}` : ""}
                      {text(row.budget) ? ` / ${text(row.budget)}` : ""}
                      {text(row.website) ? ` / ${text(row.website)}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {canReply && (
                      <button type="button" onClick={() => startReply(row)} className="btn-primary px-4 py-2 text-[12px]">
                        <Reply className="h-3.5 w-3.5" /> Reply
                      </button>
                    )}
                    {can("update") && (
                      <select
                        value={status}
                        onChange={(event) => setStatus(id, event.target.value)}
                        aria-label="Inquiry status"
                        className="field w-auto py-2 text-[12px]"
                      >
                        <option value="new" className="bg-coal">New</option>
                        <option value="read" className="bg-coal">Read</option>
                        <option value="replied" className="bg-coal">Replied</option>
                        <option value="archived" className="bg-coal">Archived</option>
                      </select>
                    )}
                    {can("delete") && (
                      <button
                        type="button"
                        onClick={() => remove(id)}
                        aria-label="Delete inquiry"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-copper/50 text-copper transition hover:bg-copper/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-4 whitespace-pre-line border-t border-line pt-4 text-[13.5px] leading-relaxed text-mist">
                  {text(row.message)}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {compose && (
        <ComposeModal
          supabase={supabase}
          initial={compose}
          fromList={fromList}
          providers={providers}
          defaultProvider={defaultProvider}
          onClose={() => setCompose(null)}
          onSent={(res) => {
            setCompose(null);
            setNotice(
              res?.inquiry_replied
                ? "Reply sent from hello@fubrio.in. The order is marked as replied."
                : "Reply sent from hello@fubrio.in.",
            );
            void load();
            onChanged();
          }}
        />
      )}
    </div>
  );
}

export function SubscribersPanel({
  supabase,
  onChanged,
  can = () => true,
}: {
  supabase: SupabaseClient;
  onChanged: () => void;
  can?: (action: "view" | "delete") => boolean;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase.from("subscribers").select("*").order("created_at", { ascending: false });
    setLoading(false);
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setRows((data as Row[]) ?? []);
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: string) => {
    if (!window.confirm("Remove this subscriber?")) return;
    const { error: deleteError } = await supabase.from("subscribers").delete().eq("id", id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    void load();
    onChanged();
  };

  return (
    <div>
      <div className="border-b border-line pb-5">
        <h2 className="font-display text-[2rem] font-medium leading-none tracking-[-0.04em] text-bone">Subscribers</h2>
        <p className="mt-2 max-w-xl text-[13px] text-fog">Emails added from the monthly letter form in the footer.</p>
      </div>

      {error && <p className="mt-5 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{error}</p>}

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[13px] text-fog">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading subscribers...
        </div>
      ) : rows.length === 0 ? (
        <p className="py-12 text-[13px] text-fog">No subscribers yet.</p>
      ) : (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-coal/70">
          {rows.map((row) => (
            <li key={text(row.id)} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-[13.5px] text-bone">{text(row.email)}</p>
                <p className="mt-0.5 font-mono text-[10px] text-fog">{text(row.created_at).slice(0, 10)}</p>
              </div>
              {can("delete") && (
                <button
                  type="button"
                  onClick={() => remove(text(row.id))}
                  aria-label="Remove subscriber"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-copper/50 text-copper transition hover:bg-copper/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Overview({
  supabase,
  onNavigate,
}: {
  supabase: SupabaseClient;
  onNavigate: (section: Section) => void;
}) {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [latest, setLatest] = useState<Row[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const run = async () => {
      const tables = ["inquiries", "subscribers", "posts", "products", "services", "team_members"];
      const result: Record<string, number> = {};
      for (const table of tables) {
        const { count, error: countError } = await supabase.from(table).select("*", { count: "exact", head: true });
        if (countError) {
          setError(countError.message);
          return;
        }
        result[table] = count ?? 0;
      }
      setCounts(result);
      const { data } = await supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(4);
      setLatest((data as Row[]) ?? []);
    };
    void run();
  }, [supabase]);

  const cards: { section: Section; label: string; key: string }[] = [
    { section: "inquiries", label: "Inquiries", key: "inquiries" },
    { section: "subscribers", label: "Subscribers", key: "subscribers" },
    { section: "notes", label: "Notes", key: "posts" },
    { section: "products", label: "Products", key: "products" },
    { section: "services", label: "Services", key: "services" },
    { section: "team", label: "Team", key: "team_members" },
  ];

  return (
    <div>
      <div className="border-b border-line pb-5">
        <h2 className="font-display text-[2rem] font-medium leading-none tracking-[-0.04em] text-bone">Overview</h2>
        <p className="mt-2 text-[13px] text-fog">A quick look at what is on fubrio.in right now.</p>
      </div>

      {error && <p className="mt-5 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{error}</p>}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => onNavigate(card.section)}
            className="panel card-lift p-6 text-left"
          >
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-fog">{card.label}</p>
            <p className="mt-3 font-display text-[2.6rem] font-medium leading-none tracking-[-0.05em] text-bone">
              {counts ? counts[card.key] : "-"}
            </p>
          </button>
        ))}
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[1.25rem] font-medium tracking-[-0.03em] text-bone">Latest inquiries</h3>
          <button type="button" onClick={() => onNavigate("inquiries")} className="text-[12.5px] font-semibold text-copper hover:underline">
            View all
          </button>
        </div>
        {latest.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-line bg-coal/70 px-5 py-6 text-[13px] text-fog">No inquiries yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-coal/70">
            {latest.map((row) => (
              <li key={text(row.id)} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] text-bone">
                    {text(row.name)} <span className="text-fog">/ {text(row.email)}</span>
                  </p>
                  <p className="mt-0.5 text-[12px] text-fog">
                    <span className="font-mono">Order ID: {text(row.ref)}</span> / {text(row.role)}
                  </p>
                </div>
                <span className="font-mono text-[10px] text-fog">{text(row.created_at).slice(0, 10)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function AdminApp() {
  const [supabase] = useState<SupabaseClient | null>(() => createAdminClient());
  const [checking, setChecking] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [section, setSection] = useState<Section>("overview");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      const userEmail = data.session?.user.email?.toLowerCase() ?? "";
      const ok = Boolean(data.session) && ALLOWED_EMAILS.includes(userEmail);
      setSignedIn(ok);
      setEmail(userEmail);
      setChecking(false);
      if (ok) {
        const hash = window.location.hash.replace(/^#\/?/, "");
        const found = NAV.find((item) => item.id === hash);
        if (found) setSection(found.id);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const userEmail = session?.user.email?.toLowerCase() ?? "";
      setSignedIn(Boolean(session) && ALLOWED_EMAILS.includes(userEmail));
      setEmail(userEmail);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  const go = (next: Section) => {
    setSection(next);
    window.history.replaceState(null, "", `#${next}`);
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSignedIn(false);
  };

  if (!supabase || checking) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-[13px] text-fog">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading admin...
      </div>
    );
  }

  if (!signedIn) {
    return <Login supabase={supabase} onDone={() => setSignedIn(true)} />;
  }

  return (
    <div className="min-h-screen lg:flex">
      <aside className="border-b border-line bg-coal/60 lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <a href="/" aria-label="Fubrio home">
            <Logo />
          </a>
          <p className="mt-2 hidden font-mono text-[9.5px] uppercase tracking-[0.18em] text-fog lg:block">Admin dashboard</p>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-3 lg:mt-4 lg:flex-col lg:overflow-visible lg:px-3">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-full px-4 py-2 text-[13px] font-medium transition lg:w-full lg:rounded-xl ${
                  active ? "bg-bone text-ink" : "text-fog hover:bg-white/[0.05] hover:text-bone"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="hidden px-4 pb-6 lg:block">
          <div className="mt-4 rounded-2xl border border-line bg-white/[0.02] p-4">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-fog">Signed in</p>
            <p className="mt-1 truncate text-[12px] text-mist">{email}</p>
            <button type="button" onClick={signOut} className="btn-ghost mt-3 w-full px-3 py-2 text-[12px]">
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-4xl">
          {section === "overview" && <Overview key={tick} supabase={supabase} onNavigate={go} />}
          {section === "emails" && <EmailPanel supabase={supabase} canSend canDelete />}
          {section === "notes" && <CrudPanel key={`notes-${tick}`} section="notes" supabase={supabase} onChanged={() => setTick((v) => v + 1)} />}
          {section === "products" && <CrudPanel key={`products-${tick}`} section="products" supabase={supabase} onChanged={() => setTick((v) => v + 1)} />}
          {section === "services" && <CrudPanel key={`services-${tick}`} section="services" supabase={supabase} onChanged={() => setTick((v) => v + 1)} />}
          {section === "team" && <CrudPanel key={`team-${tick}`} section="team" supabase={supabase} onChanged={() => setTick((v) => v + 1)} />}
          {section === "inquiries" && (
            <InquiriesPanel key={`inquiries-${tick}`} supabase={supabase} onChanged={() => setTick((v) => v + 1)} canReply />
          )}
          {section === "subscribers" && <SubscribersPanel key={`subscribers-${tick}`} supabase={supabase} onChanged={() => setTick((v) => v + 1)} />}
          {section === "newsletters" && <NewsletterPanel supabase={supabase} />}
          {section === "staff" && <StaffPanel supabase={supabase} />}
          {section === "audit" && <AuditPanel supabase={supabase} />}
          {section === "settings" && <SettingsPanel supabase={supabase} email={email} />}

          <div className="mt-10 flex items-center justify-between border-t border-line pt-5 lg:hidden">
            <p className="truncate text-[12px] text-fog">{email}</p>
            <button type="button" onClick={signOut} className="btn-ghost px-4 py-2 text-[12px]">
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
