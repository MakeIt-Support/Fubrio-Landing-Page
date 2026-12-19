"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { History, Loader2, RefreshCw } from "lucide-react";
import { formatDate } from "@/lib/api";

type Row = Record<string, unknown>;

const TABLE_LABELS: Record<string, string> = {
  posts: "Notes",
  products: "Products",
  services: "Services",
  team_members: "Team",
  inquiries: "Orders",
  subscribers: "Subscribers",
  emails: "Emails",
  staff: "Staff",
  newsletters: "Newsletters",
};

function t(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export function AuditPanel({ supabase }: { supabase: SupabaseClient }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tableFilter, setTableFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: loadError } = await supabase
      .from("audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(400);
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

  const actors = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((row) => set.add(t(row.actor_email) || "system"));
    return Array.from(set).sort();
  }, [rows]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (tableFilter !== "all" && t(row.table_name) !== tableFilter) return false;
      if (actorFilter && (t(row.actor_email) || "system") !== actorFilter) return false;
      if (!q) return true;
      return [row.summary, row.table_name, row.row_id, row.actor_email, row.action].join(" ").toLowerCase().includes(q);
    });
  }, [rows, tableFilter, actorFilter, query]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="font-display text-[2rem] font-medium leading-none tracking-[-0.04em] text-bone">Audit log</h2>
          <p className="mt-2 max-w-xl text-[13px] text-fog">
            Who changed which note, order, email or other record, and when. Every save and delete is recorded here
            automatically.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="btn-ghost px-4 py-2.5 text-[12px]">
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Refresh
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select
          value={tableFilter}
          onChange={(e) => setTableFilter(e.target.value)}
          aria-label="Filter by record type"
          className="field w-auto py-2 text-[12px]"
        >
          <option value="all" className="bg-coal">
            All records
          </option>
          {Object.entries(TABLE_LABELS).map(([key, label]) => (
            <option key={key} value={key} className="bg-coal">
              {label}
            </option>
          ))}
        </select>
        <select
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          aria-label="Filter by person"
          className="field w-auto py-2 text-[12px]"
        >
          <option value="" className="bg-coal">
            Everyone
          </option>
          {actors.map((actor) => (
            <option key={actor} value={actor} className="bg-coal">
              {actor}
            </option>
          ))}
        </select>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the log"
          aria-label="Search the audit log"
          className="field min-w-[180px] flex-1 py-2 text-[12px]"
        />
      </div>

      {error && <p className="mt-4 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{error}</p>}

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[13px] text-fog">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading the audit log...
        </div>
      ) : shown.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-line px-5 py-10 text-center">
          <History className="mx-auto h-5 w-5 text-fog" />
          <p className="mt-2 text-[13px] text-fog">No changes recorded for this view yet.</p>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-coal/70">
          {shown.map((row) => {
            const actor = t(row.actor_email) || "system";
            const action = t(row.action).toLowerCase();
            const table = t(row.table_name);
            return (
              <li key={t(row.id)} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
                        action === "delete"
                          ? "border-copper/50 bg-copper/10 text-copper"
                          : action === "insert"
                            ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                            : "border-line text-fog"
                      }`}
                    >
                      {action === "insert" ? "Created" : action === "update" ? "Updated" : action === "delete" ? "Deleted" : action}
                    </span>
                    <span className="text-[11.5px] font-semibold text-mist">{TABLE_LABELS[table] || table}</span>
                    <span className="truncate font-mono text-[10px] text-fog">{t(row.row_id)}</span>
                  </div>
                  <p className="mt-1 break-words text-[13px] text-bone">{t(row.summary)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`text-[11.5px] ${actor === "system" ? "text-fog" : "text-mist"}`}>{actor}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-fog">{formatDate(row.created_at)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
