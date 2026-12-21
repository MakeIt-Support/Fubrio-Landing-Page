"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Download,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  Paperclip,
  PenLine,
  RefreshCw,
  Reply,
  Search,
  Send,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import { apiCall, formatDate } from "@/lib/api";
import { ComposeModal, defaultCompose, type ComposeState, type Provider } from "./ComposeModal";

export { ComposeModal, defaultCompose } from "./ComposeModal";
export type { ComposeState, Provider } from "./ComposeModal";

type EmailRow = Record<string, unknown>;

const LABELS = ["Important", "Client", "Invoice", "Follow up", "Spam"];
const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024;

function t(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}
function list(value: unknown): string[] {
  return Array.isArray(value) ? value.map((v) => String(v)).filter(Boolean) : [];
}
function attachmentList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? (value.filter((a) => a && typeof a === "object") as Record<string, unknown>[]) : [];
}
function sizeLabel(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function timeValue(value: unknown): number {
  const n = new Date(String(value || "")).getTime();
  return Number.isNaN(n) ? 0 : n;
}




interface Conversation {
  key: string;
  messages: EmailRow[];
  latest: EmailRow;
  hasIn: boolean;
  hasOut: boolean;
  unread: boolean;
  starred: boolean;
  archived: boolean;
  labels: string[];
  hasAttachments: boolean;
}

export function EmailPanel({
  supabase,
  canSend,
  canDelete,
}: {
  supabase: SupabaseClient;
  canSend: boolean;
  canDelete: boolean;
}) {
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [folder, setFolder] = useState<"inbox" | "sent" | "archived">("inbox");
  const [filter, setFilter] = useState<"all" | "unread" | "starred">("all");
  const [labelFilter, setLabelFilter] = useState("");
  const [query, setQuery] = useState("");
  const [openThread, setOpenThread] = useState<string | null>(null);
  const [compose, setCompose] = useState<ComposeState | null>(null);
  const [fromList, setFromList] = useState<string[]>(["hello@fubrio.in", "support@fubrio.in"]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [defaultProvider, setDefaultProvider] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [labelOpen, setLabelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    const { data, error: loadError } = await supabase
      .from("emails")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(400);
    if (loadError) {
      setError(loadError.message);
      setLoading(false);
      return;
    }
    setEmails((data as EmailRow[]) ?? []);
    setLoading(false);
  }, [supabase]);

  const syncReceived = useCallback(
    async (silent = false) => {
      setSyncing(true);
      if (!silent) setSyncNote("");
      try {
        const res = await apiCall<{ synced?: number; connected?: boolean; account?: string }>(supabase, "/api/email/sync", {
          method: "POST",
        });
        if (res.connected === false) {
          if (!silent) setSyncNote("Gmail is not connected yet. Open Settings, then Email, to connect it.");
        } else if (!silent || (res.synced ?? 0) > 0) {
          setSyncNote(`Synced ${res.synced ?? 0} new email${(res.synced ?? 0) === 1 ? "" : "s"} from ${res.account || "Gmail"}.`);
        }
        await load();
      } catch (err) {
        if (!silent) setSyncNote(err instanceof Error ? err.message : "Sync failed.");
      }
      setSyncing(false);
    },
    [load, supabase],
  );

  useEffect(() => {
    void load();
    apiCall<{
      email?: { from_addresses?: string[] };
      ai?: { providers?: Provider[]; default_provider?: string };
      gmail?: { connected?: boolean };
    }>(supabase, "/api/settings")
      .then((res) => {
        if (res.email?.from_addresses?.length) setFromList(res.email.from_addresses);
        if (res.ai?.providers) setProviders(res.ai.providers);
        if (res.ai?.default_provider) setDefaultProvider(res.ai.default_provider);
        const connected = Boolean(res.gmail?.connected);
        setGmailConnected(connected);
        if (connected) void syncReceived(true);
      })
      .catch(() => {
        // Staff accounts cannot read admin settings. Use the default from address.
      });
    const params = new URLSearchParams(window.location.search);
    const gmailResult = params.get("gmail");
    if (gmailResult === "connected") {
      setSyncNote("Gmail connected. Pulling your fubrio.in mail now.");
      window.history.replaceState(null, "", `${window.location.pathname}#emails`);
    } else if (gmailResult === "error") {
      setSyncNote(`Gmail connection failed: ${params.get("reason") || "try again"}.`);
      window.history.replaceState(null, "", `${window.location.pathname}#emails`);
    }
  }, [load, supabase, syncReceived]);

  useEffect(() => {
    if (!gmailConnected) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void syncReceived(true);
    }, 60000);
    return () => window.clearInterval(timer);
  }, [gmailConnected, syncReceived]);

  const conversations = useMemo<Conversation[]>(() => {
    const byThread = new Map<string, EmailRow[]>();
    for (const row of emails) {
      const key = t(row.thread_id) || t(row.id);
      const arr = byThread.get(key) || [];
      arr.push(row);
      byThread.set(key, arr);
    }
    const q = query.trim().toLowerCase();
    const out: Conversation[] = [];
    for (const [key, rows] of byThread) {
      const messages = [...rows].sort((a, b) => timeValue(a.created_at) - timeValue(b.created_at));
      const membership = messages.filter((row) => {
        const isIn = t(row.direction) === "in";
        if (folder === "inbox") return isIn && !row.archived;
        if (folder === "sent") return !isIn;
        return Boolean(row.archived);
      });
      if (membership.length === 0) continue;
      const latest = membership[membership.length - 1];
      const unread = membership.some((row) => t(row.direction) === "in" && !row.read && !row.archived);
      const starred = membership.some((row) => Boolean(row.starred));
      const labels = Array.from(new Set(membership.flatMap((row) => list(row.labels))));
      if (filter === "unread" && !unread) continue;
      if (filter === "starred" && !starred) continue;
      if (labelFilter && !labels.includes(labelFilter)) continue;
      if (q) {
        const hay = messages
          .map((row) =>
            [row.subject, row.from_name, row.from_email, list(row.to_emails).join(" "), row.snippet, t(row.text_body).slice(0, 2000)]
              .join(" "),
          )
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) continue;
      }
      out.push({
        key,
        messages,
        latest,
        hasIn: messages.some((row) => t(row.direction) === "in"),
        hasOut: messages.some((row) => t(row.direction) !== "in"),
        unread,
        starred,
        archived: membership.every((row) => Boolean(row.archived)),
        labels,
        hasAttachments: membership.some((row) => attachmentList(row.attachments).length > 0),
      });
    }
    return out.sort((a, b) => timeValue(b.latest.created_at) - timeValue(a.latest.created_at));
  }, [emails, folder, filter, labelFilter, query]);

  const active = useMemo(() => {
    if (!openThread) return null;
    if (conversations.some((c) => c.key === openThread)) return openThread;
    return null;
  }, [conversations, openThread]);

  const threadMessages = useMemo(() => {
    if (!active) return [];
    const rows = emails.filter((row) => (t(row.thread_id) || t(row.id)) === active);
    return [...rows].sort((a, b) => timeValue(a.created_at) - timeValue(b.created_at));
  }, [active, emails]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.key === active) || null,
    [active, conversations],
  );

  const inboxRows = emails.filter((row) => t(row.direction) === "in" && !row.archived);
  const unreadCount = inboxRows.filter((row) => !row.read).length;
  const archivedCount = emails.filter((row) => Boolean(row.archived)).length;
  const selectedSet = new Set(selected);

  const patchRows = async (ids: string[], patch: Record<string, unknown>) => {
    if (ids.length === 0) return;
    setError("");
    const { error: updateError } = await supabase.from("emails").update(patch).in("id", ids);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    void load();
  };

  const threadIds = (key: string) => emails.filter((row) => (t(row.thread_id) || t(row.id)) === key).map((row) => t(row.id));

  const removeIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    if (!window.confirm(ids.length === 1 ? "Delete this email?" : `Delete ${ids.length} emails?`)) return;
    setError("");
    const { error: deleteError } = await supabase.from("emails").delete().in("id", ids);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setSelected((cur) => cur.filter((id) => !ids.includes(id)));
    setOpenThread(null);
    void load();
  };

  const openEmail = async (conv: Conversation) => {
    setOpenThread(conv.key);
    setLabelOpen(false);
    const unreadIds = conv.messages.filter((row) => t(row.direction) === "in" && !row.read).map((row) => t(row.id));
    if (unreadIds.length) {
      setEmails((cur) => cur.map((item) => (unreadIds.includes(t(item.id)) ? { ...item, read: true } : item)));
      await supabase.from("emails").update({ read: true }).in("id", unreadIds);
    }
  };

  const toggleStar = async (conv: Conversation) => {
    const ids = conv.messages.map((row) => t(row.id));
    await patchRows(ids, { starred: !conv.starred });
  };

  const toggleArchive = async (conv: Conversation) => {
    const ids = conv.messages.map((row) => t(row.id));
    await patchRows(ids, { archived: !conv.archived });
    if (!conv.archived) setOpenThread(null);
  };

  const toggleLabel = async (conv: Conversation, label: string) => {
    const hasLabel = conv.labels.includes(label);
    for (const row of conv.messages) {
      const current = list(row.labels);
      const next = hasLabel ? current.filter((l) => l !== label) : Array.from(new Set([...current, label]));
      const { error: updateError } = await supabase.from("emails").update({ labels: next }).eq("id", t(row.id));
      if (updateError) {
        setError(updateError.message);
        return;
      }
    }
    void load();
  };

  const replyToThread = (conv: Conversation) => {
    const inbound = conv.messages.filter((row) => t(row.direction) === "in");
    const target = inbound[inbound.length - 1];
    if (!target) return;
    const subject = t(target.subject);
    const allIds = conv.messages.map((row) => t(row.message_id)).filter(Boolean);
    setCompose({
      from: fromList[0] || "hello@fubrio.in",
      to: t(target.from_email),
      cc: "",
      bcc: "",
      subject: /^re:/i.test(subject) ? subject : `Re: ${subject}`,
      text: "",
      replyToEmail: t(target.from_email),
      inReplyTo: t(target.message_id) || null,
      refs: Array.from(new Set([...list(target.refs), ...allIds])),
      threadId: t(target.thread_id) || conv.key,
      thread: conv.messages.slice(-8).map((row) => ({
        direction: t(row.direction) === "out" ? "out" : "in",
        from: `${t(row.from_name)} <${t(row.from_email)}>`,
        subject: t(row.subject),
        date: formatDate(row.created_at),
        text: t(row.text_body) || t(row.snippet),
      })),
    });
  };

  const downloadAttachment = async (emailId: string, index: number, name: string) => {
    setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const res = await fetch(`/api/email/attachment?email_id=${encodeURIComponent(emailId)}&index=${index}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || "Download failed.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name || "attachment";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed.");
    }
  };

  const bulkAction = async (action: "read" | "unread" | "archive" | "unarchive") => {
    if (selected.length === 0) return;
    setBusy(true);
    const patch =
      action === "read" ? { read: true } : action === "unread" ? { read: false } : action === "archive" ? { archived: true } : { archived: false };
    await patchRows(selected, patch);
    setSelected([]);
    setBusy(false);
  };

  const allShownSelected = conversations.length > 0 && conversations.every((c) => selectedSet.has(t(c.latest.id)));

  const toggleSelectAll = () => {
    if (allShownSelected) setSelected([]);
    else setSelected(conversations.map((c) => t(c.latest.id)));
  };

  const toggleSelect = (row: EmailRow) => {
    const id = t(row.id);
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="font-display text-[2rem] font-medium leading-none tracking-[-0.04em] text-bone">Emails</h2>
          <p className="mt-2 max-w-xl text-[13px] text-fog">
            Mail sent to your studio addresses, pulled from Gmail. Only mail to @fubrio.in shows here. Reply from hello@fubrio.in
            and it lands as a real reply in the same conversation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void syncReceived(false)} disabled={syncing} className="btn-ghost px-4 py-2.5 text-[12px]">
            {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Sync inbox
          </button>
          {canSend && (
            <button
              type="button"
              onClick={() => setCompose(defaultCompose(fromList[0]))}
              className="btn-primary px-4 py-2.5 text-[13px]"
            >
              <PenLine className="h-4 w-4" />
              Compose
            </button>
          )}
        </div>
      </div>

      {syncNote && <p className="mt-3 text-[12px] text-fog">{syncNote}</p>}
      {error && (
        <p className="mt-4 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{error}</p>
      )}

      <div className="mt-5 grid gap-4 lg:grid-cols-[360px_1fr]">
        <div className={active ? "hidden lg:block" : ""}>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full border border-line bg-coal/70 p-1">
              {(
                [
                  { id: "inbox", label: "Inbox", icon: Inbox },
                  { id: "sent", label: "Sent", icon: Send },
                  { id: "archived", label: "Archived", icon: Archive },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setFolder(item.id);
                      setOpenThread(null);
                      setSelected([]);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
                      folder === item.id ? "bg-bone text-ink" : "text-fog hover:text-bone"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {item.label}
                    {item.id === "inbox" && unreadCount > 0 && <span className="font-mono text-[10px] opacity-70">{unreadCount}</span>}
                    {item.id === "archived" && archivedCount > 0 && <span className="font-mono text-[10px] opacity-70">{archivedCount}</span>}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: "All" },
                { id: "unread", label: "Unread" },
                { id: "starred", label: "Starred" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`rounded-full border px-3 py-1 text-[11.5px] font-semibold transition ${
                  filter === item.id ? "border-copper/60 bg-copper/15 text-copper" : "border-line text-fog hover:text-bone"
                }`}
              >
                {item.label}
              </button>
            ))}
            <select
              value={labelFilter}
              onChange={(e) => setLabelFilter(e.target.value)}
              aria-label="Filter by label"
              className="rounded-full border border-line bg-coal px-3 py-1 text-[11.5px] text-mist"
            >
              <option value="" className="bg-coal">
                All labels
              </option>
              {LABELS.map((label) => (
                <option key={label} value={label} className="bg-coal">
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fog" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sender, subject or text"
              aria-label="Search emails"
              className="field pl-9"
            />
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 px-1">
            <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-fog">
              <input
                type="checkbox"
                checked={allShownSelected}
                onChange={toggleSelectAll}
                className="h-3.5 w-3.5 appearance-none rounded border border-line bg-white/[0.03] checked:border-copper checked:bg-copper"
              />
              Select all
            </label>
            {selected.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11.5px] text-mist">{selected.length} selected</span>
                <button type="button" onClick={() => void bulkAction("read")} disabled={busy} className="btn-ghost px-2.5 py-1 text-[11px]">
                  <MailOpen className="h-3 w-3" /> Read
                </button>
                <button type="button" onClick={() => void bulkAction("unread")} disabled={busy} className="btn-ghost px-2.5 py-1 text-[11px]">
                  <Mail className="h-3 w-3" /> Unread
                </button>
                <button type="button" onClick={() => void bulkAction("archive")} disabled={busy} className="btn-ghost px-2.5 py-1 text-[11px]">
                  <Archive className="h-3 w-3" /> Archive
                </button>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => void removeIds(selected)}
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded-full border border-copper/50 px-2.5 py-1 text-[11px] font-semibold text-copper hover:bg-copper/10"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-coal/60">
            {loading ? (
              <div className="flex items-center gap-2 px-4 py-8 text-[13px] text-fog">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading emails...
              </div>
            ) : conversations.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Mail className="mx-auto h-6 w-6 text-fog" />
                <p className="mt-2 text-[13px] text-fog">
                  {folder === "inbox" ? "No received email here yet." : folder === "sent" ? "No sent email yet." : "No archived email yet."}
                </p>
                {folder === "inbox" && (
                  <p className="mt-1 text-[11.5px] text-fog/80">
                    Mail sent to @fubrio.in reaches your Gmail. Connect Gmail in Settings, then Email, to show it here and reply from
                    your studio address.
                  </p>
                )}
              </div>
            ) : (
              <ul className="max-h-[600px] divide-y divide-line overflow-y-auto">
                {conversations.map((conv) => {
                  const row = conv.latest;
                  const sent = t(row.direction) !== "in";
                  const activeItem = conv.key === active;
                  const isSel = selectedSet.has(t(row.id));
                  return (
                    <li key={conv.key} className={`flex items-start gap-2 px-3 py-3 transition ${activeItem ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"}`}>
                      <input
                        type="checkbox"
                        checked={isSel}
                        onChange={() => toggleSelect(row)}
                        aria-label="Select conversation"
                        className="mt-1 h-3.5 w-3.5 shrink-0 appearance-none rounded border border-line bg-white/[0.03] checked:border-copper checked:bg-copper"
                      />
                      <button type="button" onClick={() => void openEmail(conv)} className="min-w-0 flex-1 text-left">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`truncate text-[12.5px] ${conv.unread ? "font-semibold text-bone" : "text-mist"}`}>
                            {sent
                              ? `To: ${list(row.to_emails).join(", ") || "Unknown"}`
                              : t(row.from_name) || t(row.from_email) || "Unknown"}
                          </p>
                          <span className="shrink-0 font-mono text-[9.5px] text-fog">{formatDate(row.created_at)}</span>
                        </div>
                        <p className={`mt-0.5 truncate text-[13px] ${conv.unread ? "font-semibold text-bone" : "text-bone/85"}`}>
                          {conv.unread && <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-copper align-middle" />}
                          {t(row.subject) || "(no subject)"}
                          {conv.messages.length > 1 && (
                            <span className="ml-1.5 rounded-full border border-line px-1.5 py-0.5 font-mono text-[9px] text-fog">
                              {conv.messages.length}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-[11.5px] text-fog">{t(row.snippet)}</p>
                        {(conv.labels.length > 0 || conv.hasAttachments) && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {conv.labels.map((label) => (
                              <span key={label} className="rounded-full border border-copper/30 bg-copper/10 px-2 py-0.5 text-[9.5px] font-semibold text-copper">
                                {label}
                              </span>
                            ))}
                            {conv.hasAttachments && <Paperclip className="h-3 w-3 text-fog" />}
                          </div>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleStar(conv)}
                        aria-label={conv.starred ? "Remove star" : "Star conversation"}
                        className={`mt-0.5 shrink-0 rounded-full p-1 transition ${conv.starred ? "text-copper" : "text-fog hover:text-bone"}`}
                      >
                        <Star className={`h-3.5 w-3.5 ${conv.starred ? "fill-copper" : ""}`} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className={active ? "" : "hidden lg:block"}>
          {activeConversation ? (
            <div className="rounded-2xl border border-line bg-coal/60 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <button type="button" onClick={() => setOpenThread(null)} className="btn-ghost px-3 py-1.5 text-[12px] lg:hidden">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  {canSend && activeConversation.hasIn && (
                    <button type="button" onClick={() => replyToThread(activeConversation)} className="btn-primary px-4 py-2 text-[12px]">
                      <Reply className="h-3.5 w-3.5" /> Reply
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void toggleStar(activeConversation)}
                    aria-label={activeConversation.starred ? "Remove star" : "Star conversation"}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                      activeConversation.starred ? "border-copper/60 bg-copper/15 text-copper" : "border-line text-fog hover:text-bone"
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${activeConversation.starred ? "fill-copper" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleArchive(activeConversation)}
                    aria-label={activeConversation.archived ? "Move back to inbox" : "Archive conversation"}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-fog transition hover:text-bone"
                  >
                    {activeConversation.archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setLabelOpen((v) => !v)}
                      aria-label="Labels"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-fog transition hover:text-bone"
                    >
                      <Tag className="h-3.5 w-3.5" />
                    </button>
                    {labelOpen && (
                      <div className="absolute right-0 top-11 z-20 w-48 rounded-xl border border-line bg-coal p-2 shadow-2xl">
                        {LABELS.map((label) => {
                          const on = activeConversation.labels.includes(label);
                          return (
                            <button
                              key={label}
                              type="button"
                              onClick={() => void toggleLabel(activeConversation, label)}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] text-mist hover:bg-white/[0.06]"
                            >
                              {label}
                              {on && <span className="h-2 w-2 rounded-full bg-copper" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void removeIds(threadIds(activeConversation.key))}
                      aria-label="Delete conversation"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-copper/50 text-copper transition hover:bg-copper/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 space-y-4">
                {threadMessages.map((row, idx) => {
                  const sent = t(row.direction) !== "in";
                  const atts = attachmentList(row.attachments);
                  const isLast = idx === threadMessages.length - 1;
                  return (
                    <article key={t(row.id)} className={`rounded-xl border p-4 ${sent ? "border-copper/25 bg-copper/[0.04]" : "border-line bg-white/[0.02]"}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          {isLast && (
                            <h3 className="font-display text-[1.25rem] font-medium leading-tight tracking-[-0.02em] text-bone">
                              {t(row.subject) || "(no subject)"}
                            </h3>
                          )}
                          <p className="mt-1 text-[12px] text-fog">
                            <span className="text-mist">{t(row.from_name) ? `${t(row.from_name)} ` : ""}</span>
                            &lt;{t(row.from_email)}&gt;
                          </p>
                          <p className="mt-0.5 text-[12px] text-fog">
                            To: {list(row.to_emails).join(", ") || "-"}
                            {list(row.cc_emails).length > 0 ? ` | Cc: ${list(row.cc_emails).join(", ")}` : ""}
                          </p>
                          <p className="mt-0.5 font-mono text-[10.5px] text-fog">{formatDate(row.created_at)}</p>
                          {t(row.status) === "failed" && <p className="mt-1 text-[12px] text-copper">Sending failed: {t(row.error)}</p>}
                        </div>
                        {sent && (
                          <span className="rounded-full border border-copper/30 bg-copper/10 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-copper">
                            Sent
                          </span>
                        )}
                      </div>
                      {t(row.html_body) ? (
                        <iframe
                          title={`Email content ${idx + 1}`}
                          sandbox=""
                          srcDoc={t(row.html_body)}
                          className="mt-3 h-[360px] w-full rounded-xl border border-line bg-white"
                        />
                      ) : (
                        <p className="mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-mist">
                          {t(row.text_body) || t(row.snippet) || "This email has no text content."}
                        </p>
                      )}
                      {atts.length > 0 && (
                        <div className="mt-3 border-t border-line pt-3">
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-fog">
                            <Paperclip className="h-3 w-3" /> {atts.length} attachment{atts.length === 1 ? "" : "s"}
                          </p>
                          <ul className="mt-2 flex flex-wrap gap-2">
                            {atts.map((att, i) => (
                              <li key={i}>
                                <button
                                  type="button"
                                  onClick={() => void downloadAttachment(t(row.id), i, t(att.name))}
                                  className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-mist transition hover:border-copper/50 hover:text-bone"
                                >
                                  <Download className="h-3 w-3 shrink-0 text-copper" />
                                  <span className="truncate">{t(att.name) || "attachment"}</span>
                                  {Number(att.size) > 0 && <span className="shrink-0 text-fog">{sizeLabel(Number(att.size))}</span>}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-coal/30 p-8 text-center">
              <Mail className="h-7 w-7 text-fog" />
              <p className="mt-3 text-[13.5px] text-mist">Pick a conversation to read it here.</p>
              <p className="mt-1 max-w-sm text-[12px] text-fog">
                Replies go out through Resend from your chosen studio address, in the same thread, and are saved in Sent.
              </p>
            </div>
          )}
        </div>
      </div>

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
            setSyncNote(res?.inquiry_replied ? "Reply sent. The order is marked as replied." : "Email sent.");
            void load();
          }}
        />
      )}
    </div>
  );
}
