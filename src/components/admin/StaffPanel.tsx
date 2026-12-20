"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Check, Loader2, Pencil, Plus, Save, Trash2, UserPlus, X } from "lucide-react";
import { apiCall } from "@/lib/api";

type Permissions = Record<string, Record<string, boolean>>;
type Row = Record<string, unknown>;

export const PERMISSION_SECTIONS: {
  id: string;
  label: string;
  hint: string;
  actions: [string, string][];
}[] = [
  {
    id: "notes",
    label: "Notes",
    hint: "Journal posts on the website",
    actions: [
      ["view", "View notes"],
      ["create", "Add notes"],
      ["edit", "Edit notes"],
      ["delete", "Delete notes"],
    ],
  },
  {
    id: "products",
    label: "Products",
    hint: "FubriOne, Deoid, Bloom cards",
    actions: [
      ["view", "View products"],
      ["create", "Add products"],
      ["edit", "Edit products"],
      ["delete", "Delete products"],
    ],
  },
  {
    id: "services",
    label: "Services",
    hint: "Services list on the website",
    actions: [
      ["view", "View services"],
      ["create", "Add services"],
      ["edit", "Edit services"],
      ["delete", "Delete services"],
    ],
  },
  {
    id: "team",
    label: "Team",
    hint: "Team cards",
    actions: [
      ["view", "View team"],
      ["create", "Add team members"],
      ["edit", "Edit team members"],
      ["delete", "Delete team members"],
    ],
  },
  {
    id: "inquiries",
    label: "Orders and inquiries",
    hint: "Contact form submissions and order IDs",
    actions: [
      ["view", "View orders"],
      ["update", "Change order status"],
      ["delete", "Delete orders"],
    ],
  },
  {
    id: "subscribers",
    label: "Subscribers",
    hint: "Monthly letter emails",
    actions: [
      ["view", "View subscribers"],
      ["delete", "Remove subscribers"],
    ],
  },
  {
    id: "emails",
    label: "Emails",
    hint: "Studio inbox, replies and sending",
    actions: [
      ["view", "Read received mails only"],
      ["send", "Compose, reply and use AI writer"],
      ["delete", "Delete emails"],
    ],
  },
  {
    id: "newsletters",
    label: "Newsletter",
    hint: "Write and send the monthly letter",
    actions: [
      ["view", "View newsletters"],
      ["create", "Write new drafts"],
      ["edit", "Edit newsletters"],
      ["delete", "Delete newsletters"],
      ["send", "Send to subscribers"],
    ],
  },
  {
    id: "audit",
    label: "Audit log",
    hint: "See who changed what and when",
    actions: [["view", "View the audit log"]],
  },
];

function t(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function emptyPermissions(): Permissions {
  return Object.fromEntries(
    PERMISSION_SECTIONS.map((section) => [section.id, Object.fromEntries(section.actions.map(([a]) => [a, false]))]),
  );
}

function summarize(perms: Permissions): string {
  const parts: string[] = [];
  for (const section of PERMISSION_SECTIONS) {
    const actions = section.actions.filter(([a]) => perms?.[section.id]?.[a]).map(([, label]) => label);
    if (actions.length) parts.push(`${section.label}: ${actions.join(", ")}`);
  }
  return parts.join(" | ") || "No access yet";
}

interface Draft {
  id: string;
  email: string;
  name: string;
  passkey: string;
  active: boolean;
  permissions: Permissions;
}

export function StaffPanel({ supabase }: { supabase: SupabaseClient }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await apiCall<{ staff: Row[] }>(supabase, "/api/staff");
      setRows(res.staff || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load staff.");
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const startNew = () => {
    setFormError("");
    setNotice("");
    setDraft({ id: "", email: "", name: "", passkey: "", active: true, permissions: emptyPermissions() });
  };

  const startEdit = (row: Row) => {
    setFormError("");
    setNotice("");
    const base = emptyPermissions();
    const stored = (row.permissions || {}) as Permissions;
    for (const section of PERMISSION_SECTIONS) {
      for (const [action] of section.actions) {
        base[section.id][action] = stored?.[section.id]?.[action] === true;
      }
    }
    setDraft({
      id: t(row.id),
      email: t(row.email),
      name: t(row.name),
      passkey: "",
      active: row.active !== false,
      permissions: base,
    });
  };

  const toggle = (section: string, action: string) => {
    setDraft((cur) =>
      cur ? { ...cur, permissions: { ...cur.permissions, [section]: { ...cur.permissions[section], [action]: !cur.permissions[section][action] } } } : cur,
    );
  };

  const readOnly = (section: string) => {
    setDraft((cur) => {
      if (!cur) return cur;
      const next: Record<string, boolean> = {};
      for (const [action] of PERMISSION_SECTIONS.find((s) => s.id === section)?.actions || []) next[action] = action === "view";
      return { ...cur, permissions: { ...cur.permissions, [section]: next } };
    });
  };

  const save = async () => {
    if (!draft) return;
    setFormError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (!draft.id && draft.passkey.length < 6) {
      setFormError("Enter a passkey of at least 6 characters.");
      return;
    }
    if (draft.id && draft.passkey && draft.passkey.length < 6) {
      setFormError("The new passkey must be at least 6 characters, or leave it empty.");
      return;
    }
    const hasAny = PERMISSION_SECTIONS.some((section) => section.actions.some(([a]) => draft.permissions[section.id]?.[a]));
    if (!hasAny) {
      setFormError("Choose at least one permission for this staff member.");
      return;
    }
    setBusy(true);
    try {
      const payload = draft.id
        ? {
            action: "update",
            id: draft.id,
            name: draft.name,
            active: draft.active,
            permissions: draft.permissions,
            ...(draft.passkey ? { passkey: draft.passkey } : {}),
          }
        : {
            action: "create",
            email: draft.email.trim().toLowerCase(),
            name: draft.name,
            passkey: draft.passkey,
            permissions: draft.permissions,
          };
      await apiCall(supabase, "/api/staff", { method: "POST", body: JSON.stringify(payload) });
      setNotice(draft.id ? "Staff member updated." : "Staff member added. Share the email and passkey and send them to fubrio.in/staff.");
      setDraft(null);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save staff member.");
    }
    setBusy(false);
  };

  const remove = async (row: Row) => {
    if (!window.confirm(`Remove ${t(row.name) || t(row.email)} and block their sign in?`)) return;
    setBusy(true);
    setNotice("");
    try {
      await apiCall(supabase, "/api/staff", { method: "POST", body: JSON.stringify({ action: "delete", id: t(row.id) }) });
      setNotice("Staff member removed.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove staff member.");
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="font-display text-[2rem] font-medium leading-none tracking-[-0.04em] text-bone">Staff</h2>
          <p className="mt-2 max-w-xl text-[13px] text-fog">
            Give your team a login for fubrio.in/staff. Each person gets only the sections and actions you tick below.
          </p>
        </div>
        <button type="button" onClick={startNew} className="btn-primary shrink-0">
          <UserPlus className="h-4 w-4" /> Add new staff
        </button>
      </div>

      {notice && (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-copper/30 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-copper" /> {notice}
        </p>
      )}
      {error && <p className="mt-4 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{error}</p>}

      {draft && (
        <div className="mt-5 rounded-2xl border border-white/15 bg-graphite/70 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-[1.2rem] font-medium tracking-[-0.02em] text-bone">
              {draft.id ? `Edit ${draft.name || draft.email}` : "New staff member"}
            </p>
            <button type="button" onClick={() => setDraft(null)} aria-label="Close editor" className="text-fog hover:text-bone">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-email" className="label">
                Work email
              </label>
              <input
                id="staff-email"
                type="email"
                value={draft.email}
                disabled={Boolean(draft.id)}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                placeholder="name@fubrio.in"
                className="field disabled:opacity-60"
              />
            </div>
            <div>
              <label htmlFor="staff-name" className="label">
                Name (optional)
              </label>
              <input
                id="staff-name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Display name"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="staff-passkey" className="label">
                {draft.id ? "New passkey (leave empty to keep the current one)" : "Passkey"}
              </label>
              <input
                id="staff-passkey"
                type="text"
                value={draft.passkey}
                onChange={(e) => setDraft({ ...draft, passkey: e.target.value })}
                placeholder="At least 6 characters"
                autoComplete="off"
                className="field font-mono"
              />
            </div>
            {draft.id && (
              <label className="mt-6 flex cursor-pointer items-center gap-2.5 text-[13px] text-mist">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                  className="h-4 w-4 appearance-none rounded border border-line bg-white/[0.03] checked:border-copper checked:bg-copper"
                />
                Account is active (can sign in)
              </label>
            )}
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-fog">Access</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {PERMISSION_SECTIONS.map((section) => (
                <div key={section.id} className="rounded-xl border border-line bg-coal/60 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-semibold text-bone">{section.label}</p>
                      <p className="mt-0.5 text-[11.5px] text-fog">{section.hint}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => readOnly(section.id)}
                      className="shrink-0 rounded-full border border-line px-2.5 py-1 text-[10.5px] font-semibold text-fog transition hover:border-copper/50 hover:text-copper"
                    >
                      Read only
                    </button>
                  </div>
                  <div className="mt-3 grid gap-2">
                    {section.actions.map(([action, label]) => (
                      <label key={action} className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-mist">
                        <input
                          type="checkbox"
                          checked={draft.permissions[section.id]?.[action] === true}
                          onChange={() => toggle(section.id, action)}
                          className="h-3.5 w-3.5 appearance-none rounded border border-line bg-white/[0.03] checked:border-copper checked:bg-copper"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {formError && <p className="mt-3 text-[12px] text-copper">{formError}</p>}

          <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
            <button type="button" onClick={() => setDraft(null)} className="btn-ghost px-4 py-2 text-[12px]">
              Cancel
            </button>
            <button type="button" onClick={save} disabled={busy} className="btn-copper px-4 py-2 text-[12px]">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              {draft.id ? "Save changes" : "Create staff login"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[13px] text-fog">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading staff...
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-line px-5 py-10 text-center">
          <Plus className="mx-auto h-5 w-5 text-fog" />
          <p className="mt-2 text-[13px] text-fog">No staff yet. Use Add new staff to create the first login.</p>
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map((row) => (
            <li key={t(row.id)} className="rounded-2xl border border-line bg-coal/70 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-bone">
                    {t(row.name) || "Staff member"}{" "}
                    <span className="font-normal text-fog">/ {t(row.email)}</span>
                  </p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-mist">{summarize((row.permissions || {}) as Permissions)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
                      row.active !== false ? "border-copper/40 bg-copper/10 text-copper" : "border-line text-fog"
                    }`}
                  >
                    {row.active !== false ? "Active" : "Disabled"}
                  </span>
                  <button type="button" onClick={() => startEdit(row)} className="btn-ghost px-3.5 py-2 text-[12px]">
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(row)}
                    disabled={busy}
                    aria-label={`Remove ${t(row.email)}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-copper/50 text-copper transition hover:bg-copper/10 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
