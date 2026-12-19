"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Eye, Loader2, Mail, Pencil, Plus, Save, Send, Trash2, X } from "lucide-react";
import { apiCall, formatDate } from "@/lib/api";

type Row = Record<string, unknown>;

interface Draft {
  id: string;
  subject: string;
  preview_text: string;
  content: string;
  status: string;
}

function t(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inline(value: string): string {
  let s = escapeHtml(value);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" style="color:#b5552f;text-decoration:underline">$1</a>');
  return s;
}

function previewHtml(content: string): string {
  const blocks = content.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const body = blocks
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length && lines.every((l) => /^[-*]\s+/.test(l))) {
        return `<ul style="margin:0 0 16px;padding-left:20px">${lines
          .map((l) => `<li style="margin-bottom:5px">${inline(l.replace(/^[-*]\s+/, ""))}</li>`)
          .join("")}</ul>`;
      }
      if (/^#{2,3}\s+/.test(block)) {
        return `<h2 style="margin:22px 0 8px;font-size:18px;color:#151517">${inline(block.replace(/^#{2,3}\s+/, ""))}</h2>`;
      }
      if (/^#\s+/.test(block)) {
        return `<h1 style="margin:0 0 10px;font-size:22px;color:#151517">${inline(block.replace(/^#\s+/, ""))}</h1>`;
      }
      if (/^>\s+/.test(block)) {
        return `<blockquote style="margin:0 0 16px;padding:6px 14px;border-left:3px solid #d26a42;color:#55514a">${inline(block.replace(/^>\s+/, ""))}</blockquote>`;
      }
      return `<p style="margin:0 0 14px">${lines.map(inline).join("<br>")}</p>`;
    })
    .join("");
  return `<!doctype html><html><body style="margin:0;background:#f3f1ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#151517">
  <div style="padding:20px 12px"><div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e4e0d8;border-radius:14px;overflow:hidden">
  <div style="background:#0b0b0d;padding:18px 24px;color:#f2f0ea;font-size:14px;font-weight:800;letter-spacing:5px">FUBRIO</div>
  <div style="padding:24px;font-size:15px;line-height:1.65">${body}<p style="margin:20px 0 0;font-size:13px;color:#77736c">Nithin<br><strong style="color:#151517">Fubrio</strong></p></div>
  <div style="padding:14px 24px;border-top:1px solid #ece8e1;background:#faf9f6;color:#77736c;font-size:12px">You get this letter because you signed up at fubrio.in. Unsubscribe</div>
  </div></div></body></html>`;
}

function emptyDraft(): Draft {
  return {
    id: "",
    subject: "",
    preview_text: "",
    content:
      "Hi there,\n\nHere is what we shipped and learned this month at Fubrio.\n\n## What is new\n\n- \n\n## One thing we learned\n\n\n\nThat is all for this month. Reply to this email if you want to talk about a project.\n",
    status: "draft",
  };
}

export function NewsletterPanel({
  supabase,
  can = () => true,
}: {
  supabase: SupabaseClient;
  can?: (action: "view" | "create" | "edit" | "delete" | "send") => boolean;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [activeSubs, setActiveSubs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState<"" | "save" | "send" | "delete" | "test">("");
  const [showPreview, setShowPreview] = useState(true);
  const [testEmail, setTestEmail] = useState("hello@fubrio.in");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await apiCall<{ newsletters?: Row[]; active_subscribers?: number }>(supabase, "/api/newsletters");
      setRows(res.newsletters || []);
      setActiveSubs(Number(res.active_subscribers) || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load newsletters.");
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const preview = useMemo(() => previewHtml(draft?.content || ""), [draft?.content]);

  const save = async (): Promise<boolean> => {
    if (!draft) return false;
    setError("");
    setNotice("");
    if (!draft.subject.trim()) {
      setError("Add a subject.");
      return false;
    }
    if (!draft.content.trim()) {
      setError("Write the newsletter first.");
      return false;
    }
    setBusy("save");
    try {
      const res = await apiCall<{ newsletter?: Row }>(supabase, "/api/newsletters", {
        method: "POST",
        body: JSON.stringify({
          action: "save",
          id: draft.id || undefined,
          subject: draft.subject,
          preview_text: draft.preview_text,
          content: draft.content,
        }),
      });
      const saved = res.newsletter;
      if (saved) setDraft({ ...draft, id: t(saved.id), status: t(saved.status) || "draft" });
      setNotice(draft.id ? "Newsletter saved." : "Draft saved.");
      await load();
      setBusy("");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the newsletter.");
      setBusy("");
      return false;
    }
  };

  const send = async () => {
    if (!draft) return;
    setError("");
    setNotice("");
    let id = draft.id;
    if (!id) {
      const ok = await save();
      if (!ok) return;
      id = draft.id;
    }
    if (!id) {
      const fresh = await apiCall<{ newsletters?: Row[] }>(supabase, "/api/newsletters");
      const match = (fresh.newsletters || []).find((r) => t(r.subject) === draft.subject.trim() && t(r.status) === "draft");
      id = match ? t(match.id) : "";
      if (!id) {
        setError("Save the draft first, then send.");
        return;
      }
    }
    const countText = activeSubs === 1 ? "1 subscriber" : `${activeSubs} subscribers`;
    if (!window.confirm(`Send "${draft.subject}" to ${countText} now? This cannot be undone.`)) return;
    setBusy("send");
    try {
      const res = await apiCall<{ sent?: number; failed?: number }>(supabase, "/api/newsletters", {
        method: "POST",
        body: JSON.stringify({ action: "send", id }),
      });
      setNotice(`Newsletter sent to ${res.sent ?? 0} subscriber${(res.sent ?? 0) === 1 ? "" : "s"}${res.failed ? `, ${res.failed} failed` : ""}.`);
      setDraft((cur) => (cur ? { ...cur, status: "sent", id } : cur));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the newsletter.");
    }
    setBusy("");
  };

  const sendTest = async () => {
    if (!draft) return;
    setError("");
    setNotice("");
    if (!draft.subject.trim() || !draft.content.trim()) {
      setError("Add a subject and some content first.");
      return;
    }
    setBusy("test");
    try {
      await apiCall(supabase, "/api/newsletters", {
        method: "POST",
        body: JSON.stringify({
          action: "test",
          id: draft.id || undefined,
          subject: draft.subject,
          preview_text: draft.preview_text,
          content: draft.content,
          test_email: testEmail,
        }),
      });
      setNotice(`Test email sent to ${testEmail}. Check how it looks, then send to subscribers.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the test.");
    }
    setBusy("");
  };

  const remove = async (row: Row) => {
    if (!window.confirm(`Delete "${t(row.subject) || "this newsletter"}"? This cannot be undone.`)) return;
    setError("");
    setNotice("");
    setBusy("delete");
    try {
      await apiCall(supabase, "/api/newsletters", { method: "POST", body: JSON.stringify({ action: "delete", id: t(row.id) }) });
      if (draft && draft.id === t(row.id)) setDraft(null);
      setNotice("Newsletter deleted.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the newsletter.");
    }
    setBusy("");
  };

  const sentCount = rows.filter((r) => t(r.status) === "sent").length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="font-display text-[2rem] font-medium leading-none tracking-[-0.04em] text-bone">Newsletter</h2>
          <p className="mt-2 max-w-xl text-[13px] text-fog">
            Write the monthly letter, send it to every active subscriber from hello@fubrio.in, and keep the campaign history.
            Each email has a one click unsubscribe link.
          </p>
        </div>
        {can("create") && (
          <button
            type="button"
            onClick={() => {
              setDraft(emptyDraft());
              setError("");
              setNotice("");
            }}
            className="btn-primary shrink-0"
          >
            <Plus className="h-4 w-4" /> New newsletter
          </button>
        )}
      </div>

      {notice && (
        <p className="mt-4 rounded-xl border border-copper/30 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{notice}</p>
      )}
      {error && <p className="mt-4 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{error}</p>}

      {draft && (
        <div className="mt-5 rounded-2xl border border-white/15 bg-graphite/70 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-[1.2rem] font-medium tracking-[-0.02em] text-bone">
              {draft.id ? (draft.status === "sent" ? "Sent newsletter" : "Edit draft") : "New newsletter"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setShowPreview((v) => !v)} className="btn-ghost px-3.5 py-2 text-[12px]">
                <Eye className="h-3.5 w-3.5" /> {showPreview ? "Hide preview" : "Show preview"}
              </button>
              <button type="button" onClick={() => setDraft(null)} className="btn-ghost px-3.5 py-2 text-[12px]">
                <X className="h-3.5 w-3.5" /> Close
              </button>
            </div>
          </div>

          {draft.status === "sent" && (
            <p className="mt-3 rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5 text-[12px] text-fog">
              This letter was already sent. You can still edit or delete the saved copy. Sending again is not allowed.
            </p>
          )}

          <div className="mt-4 grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label htmlFor="nl-subject" className="label">
                  Subject line
                </label>
                <input
                  id="nl-subject"
                  value={draft.subject}
                  onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                  placeholder="Fubrio monthly letter: what we shipped in December"
                  disabled={!can(draft.id ? "edit" : "create")}
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="nl-preview" className="label">
                  Preview text (shown next to the subject in the inbox)
                </label>
                <input
                  id="nl-preview"
                  value={draft.preview_text}
                  onChange={(e) => setDraft({ ...draft, preview_text: e.target.value })}
                  placeholder="A short line about this month"
                  disabled={!can(draft.id ? "edit" : "create")}
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="nl-content" className="label">
                  Letter
                </label>
                <textarea
                  id="nl-content"
                  rows={18}
                  value={draft.content}
                  onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                  disabled={!can(draft.id ? "edit" : "create")}
                  className="field resize-y font-mono text-[13px] leading-relaxed"
                />
                <p className="mt-1.5 text-[11.5px] text-fog">
                  Blank line starts a paragraph. Start a line with ## for a heading, - for a list, &gt; for a quote. Use **bold** and
                  [link text](https://example.com) for links.
                </p>
              </div>
            </div>

            {showPreview && (
              <div>
                <p className="label">Preview</p>
                <iframe
                  title="Newsletter preview"
                  sandbox=""
                  srcDoc={preview}
                  className="h-[520px] w-full rounded-xl border border-line bg-white"
                />
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div>
              {draft.id && can("delete") && (
                <button
                  type="button"
                  onClick={() => {
                    const row = rows.find((r) => t(r.id) === draft.id);
                    if (row) void remove(row);
                  }}
                  disabled={Boolean(busy)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-copper/50 px-4 py-2 text-[12px] font-semibold text-copper transition hover:bg-copper/10 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {can("send") && (
                <div className="flex items-center gap-1.5">
                  <input
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    aria-label="Test email address"
                    placeholder="you@fubrio.in"
                    className="field w-[190px] py-2 text-[12px]"
                  />
                  <button type="button" onClick={() => void sendTest()} disabled={Boolean(busy)} className="btn-ghost px-3.5 py-2 text-[12px]">
                    {busy === "test" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                    Send test
                  </button>
                </div>
              )}
              {can(draft.id ? "edit" : "create") && (
                <button type="button" onClick={() => void save()} disabled={Boolean(busy)} className="btn-ghost px-4 py-2 text-[12px]">
                  {busy === "save" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Save draft
                </button>
              )}
              {draft.status !== "sent" && can("send") && (
                <button type="button" onClick={() => void send()} disabled={Boolean(busy)} className="btn-primary px-4 py-2 text-[12.5px]">
                  {busy === "send" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Send to {activeSubs} subscriber{activeSubs === 1 ? "" : "s"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mt-7 flex flex-wrap items-center gap-4 text-[12px] text-fog">
        <span>
          Active subscribers: <span className="font-medium text-bone">{activeSubs}</span>
        </span>
        <span>
          Sent campaigns: <span className="font-medium text-bone">{sentCount}</span>
        </span>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[13px] text-fog">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading newsletters...
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-line px-5 py-10 text-center">
          <Mail className="mx-auto h-5 w-5 text-fog" />
          <p className="mt-2 text-[13px] text-fog">No newsletter yet. Use New newsletter to write the first one.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((row) => {
            const isSent = t(row.status) === "sent";
            return (
              <li key={t(row.id)} className="rounded-2xl border border-line bg-coal/70 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
                          isSent ? "border-copper/40 bg-copper/10 text-copper" : "border-line text-fog"
                        }`}
                      >
                        {isSent ? "Sent" : "Draft"}
                      </span>
                      {isSent && (
                        <span className="font-mono text-[10px] text-fog">
                          {formatDate(row.sent_at)} / {Number(row.recipients_count) || 0} delivered
                          {Number(row.failed_count) > 0 ? ` / ${Number(row.failed_count)} failed` : ""}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-[15px] font-medium text-bone">{t(row.subject) || "Untitled newsletter"}</p>
                    {t(row.preview_text) && <p className="mt-0.5 text-[12.5px] text-fog">{t(row.preview_text)}</p>}
                    <p className="mt-1 line-clamp-2 whitespace-pre-line text-[12.5px] leading-relaxed text-mist">
                      {t(row.content).slice(0, 180)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDraft({
                          id: t(row.id),
                          subject: t(row.subject),
                          preview_text: t(row.preview_text),
                          content: t(row.content),
                          status: t(row.status) || "draft",
                        });
                        setError("");
                        setNotice("");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="btn-ghost px-3.5 py-2 text-[12px]"
                    >
                      {isSent || !can("edit") ? <Eye className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
                      {isSent ? "View" : can("edit") ? "Edit" : "View"}
                    </button>
                    {can("delete") && (
                      <button
                        type="button"
                        onClick={() => void remove(row)}
                        disabled={Boolean(busy)}
                        aria-label={`Delete ${t(row.subject)}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-copper/50 text-copper transition hover:bg-copper/10 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
