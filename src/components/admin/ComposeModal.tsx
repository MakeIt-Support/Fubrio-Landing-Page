"use client";

import { useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Loader2, Paperclip, PenLine, Send, Sparkles, X } from "lucide-react";
import { apiCall, splitEmails } from "@/lib/api";

export interface ComposeState {
  from: string;
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  text: string;
  replyToEmail?: string;
  inReplyTo?: string | null;
  refs?: string[];
  threadId?: string;
  inquiryId?: string;
  thread?: { direction: string; from: string; subject: string; date: string; text: string }[];
}

export interface Provider {
  id: string;
  name: string;
  kind: string;
  model?: string;
  enabled?: boolean;
}

interface DraftAttachment {
  filename: string;
  content_type: string;
  size: number;
  content: string;
}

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

export function defaultCompose(from: string): ComposeState {
  return { from: from || "hello@fubrio.in", to: "", cc: "", bcc: "", subject: "", text: "" };
}

export function ComposeModal({
  supabase,
  initial,
  fromList,
  providers,
  defaultProvider,
  onClose,
  onSent,
}: {
  supabase: SupabaseClient;
  initial: ComposeState;
  fromList: string[];
  providers: Provider[];
  defaultProvider: string;
  onClose: () => void;
  onSent: (result?: { inquiry_replied?: boolean }) => void;
}) {
  const [form, setForm] = useState<ComposeState>(initial);
  const [showCc, setShowCc] = useState(Boolean(initial.cc || initial.bcc));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [idea, setIdea] = useState("");
  const [instruction, setInstruction] = useState("");
  const [providerId, setProviderId] = useState(defaultProvider || providers[0]?.id || "");
  const [aiBusy, setAiBusy] = useState<"" | "write" | "improve">("");
  const [aiError, setAiError] = useState("");
  const [aiNote, setAiNote] = useState("");
  const [attachments, setAttachments] = useState<DraftAttachment[]>([]);
  const [attNote, setAttNote] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const set = (key: keyof ComposeState, value: string) => setForm((cur) => ({ ...cur, [key]: value }));
  const isReply = Boolean(initial.inReplyTo || initial.replyToEmail || initial.thread?.length || initial.threadId);

  const runAi = async (mode: "write" | "improve") => {
    setAiError("");
    setAiNote("");
    if (mode === "write" && idea.trim().length < 3) {
      setAiError("Type your idea in a few words first. The writer turns it into a full email.");
      return;
    }
    if (mode === "improve" && form.text.trim().length < 3) {
      setAiError("Write a draft first, then let the writer improve it.");
      return;
    }
    setAiBusy(mode === "write" ? "write" : "improve");
    try {
      const res = await apiCall<{ subject?: string; body?: string }>(supabase, "/api/ai", {
        method: "POST",
        body: JSON.stringify({
          mode: mode === "write" ? (isReply ? "reply" : "compose") : "improve",
          provider_id: providerId || undefined,
          idea,
          instruction,
          subject: form.subject,
          to: splitEmails(form.to),
          text: form.text,
          thread: initial.thread || [],
        }),
      });
      if (res.subject) set("subject", res.subject);
      set("text", t(res.body));
      setAiNote("Draft updated. Edit it freely before you send.");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "AI writer failed.");
    }
    setAiBusy("");
  };

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setAttNote("");
    const next: DraftAttachment[] = [];
    let total = attachments.reduce((sum, a) => sum + a.size, 0);
    for (const file of Array.from(files)) {
      if (total + file.size > MAX_ATTACHMENT_BYTES) {
        setAttNote("Attachments can be up to 15 MB in total.");
        break;
      }
      if (file.size > 10 * 1024 * 1024) {
        setAttNote(`${file.name} is over 10 MB. Pick a smaller file.`);
        continue;
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read the file."));
        reader.readAsDataURL(file);
      }).catch(() => "");
      if (!dataUrl) continue;
      next.push({
        filename: file.name,
        content_type: file.type || "application/octet-stream",
        size: file.size,
        content: dataUrl.slice(dataUrl.indexOf(",") + 1),
      });
      total += file.size;
    }
    setAttachments((cur) => [...cur, ...next]);
    if (fileRef.current) fileRef.current.value = "";
  };

  const send = async () => {
    setError("");
    if (splitEmails(form.to).length === 0) {
      setError("Add at least one recipient in To.");
      return;
    }
    if (!form.subject.trim()) {
      setError("Add a subject.");
      return;
    }
    if (!form.text.trim()) {
      setError("Write a message before sending.");
      return;
    }
    setSending(true);
    try {
      const res = await apiCall<{ inquiry_replied?: boolean }>(supabase, "/api/email/send", {
        method: "POST",
        body: JSON.stringify({
          from: form.from,
          to: splitEmails(form.to),
          cc: splitEmails(form.cc),
          bcc: splitEmails(form.bcc),
          subject: form.subject,
          text: form.text,
          reply_to: form.from,
          in_reply_to: form.inReplyTo || null,
          refs: form.refs || [],
          thread_id: form.threadId || undefined,
          inquiry_id: form.inquiryId || undefined,
          attachments: attachments.map((a) => ({ filename: a.filename, content_type: a.content_type, content: a.content })),
        }),
      });
      onSent(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the email.");
    }
    setSending(false);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/70 p-3 backdrop-blur-sm sm:p-6">
      <div className="my-4 w-full max-w-3xl rounded-2xl border border-white/15 bg-coal shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2.5">
            <PenLine className="h-4 w-4 text-copper" />
            <h3 className="font-display text-[1.25rem] font-medium tracking-[-0.02em] text-bone">
              {isReply ? "Reply" : "New email"}
            </h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close compose" className="text-fog hover:text-bone">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
          <div>
            <label htmlFor="mail-from" className="label">
              From
            </label>
            <select id="mail-from" value={form.from} onChange={(e) => set("from", e.target.value)} className="field">
              {fromList.map((addr) => (
                <option key={addr} value={addr} className="bg-coal">
                  {addr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="mail-to" className="label">
              To (separate addresses with commas)
            </label>
            <input
              id="mail-to"
              value={form.to}
              onChange={(e) => set("to", e.target.value)}
              placeholder="client@company.com"
              className="field"
            />
          </div>
          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="mail-subject" className="label mb-0">
                Subject
              </label>
              <button
                type="button"
                onClick={() => setShowCc((v) => !v)}
                className="text-[11.5px] font-semibold text-fog transition hover:text-copper"
              >
                {showCc ? "Hide Cc and Bcc" : "Add Cc and Bcc"}
              </button>
            </div>
            <input
              id="mail-subject"
              value={form.subject}
              onChange={(e) => set("subject", e.target.value)}
              placeholder="Subject line"
              className="field mt-1.5"
            />
          </div>
          {showCc && (
            <>
              <div>
                <label htmlFor="mail-cc" className="label">
                  Cc
                </label>
                <input
                  id="mail-cc"
                  value={form.cc}
                  onChange={(e) => set("cc", e.target.value)}
                  placeholder="one@company.com, two@company.com"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="mail-bcc" className="label">
                  Bcc
                </label>
                <input
                  id="mail-bcc"
                  value={form.bcc}
                  onChange={(e) => set("bcc", e.target.value)}
                  placeholder="hidden@company.com"
                  className="field"
                />
              </div>
            </>
          )}
        </div>

        <div className="px-5">
          <div className="rounded-xl border border-copper/25 bg-copper/[0.05] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-[12.5px] font-semibold text-bone">
                <Sparkles className="h-3.5 w-3.5 text-copper" /> AI writer
              </p>
              {providers.length > 0 && (
                <select
                  value={providerId}
                  onChange={(e) => setProviderId(e.target.value)}
                  aria-label="AI provider"
                  className="rounded-lg border border-line bg-coal px-2.5 py-1 text-[11.5px] text-mist"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id} className="bg-coal">
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <p className="mt-1.5 text-[12px] text-fog">
              {isReply
                ? "Type what you want to say back. The writer reads the conversation and writes the reply."
                : "Type your idea in plain words. The writer writes a clear, human sounding email."}
            </p>
            <textarea
              id="ai-idea"
              rows={2}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder={
                isReply
                  ? "Example: tell them the price is 800 dollars, we can start Monday, ask for their logo"
                  : "Example: tell the client we got their note, the site will cost around 800 dollars and takes two weeks"
              }
              className="field mt-2.5 resize-y"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => runAi("write")}
                disabled={Boolean(aiBusy)}
                className="btn-copper px-3.5 py-2 text-[12px]"
              >
                {aiBusy === "write" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {isReply ? "Write reply" : "Write email"}
              </button>
              <button
                type="button"
                onClick={() => runAi("improve")}
                disabled={Boolean(aiBusy)}
                className="btn-ghost px-3.5 py-2 text-[12px]"
              >
                {aiBusy === "improve" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Improve my draft
              </button>
              <input
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="Optional: shorter, warmer, more formal..."
                className="field min-w-[160px] flex-1 py-2 text-[12px]"
              />
            </div>
            {aiError && <p className="mt-2 text-[12px] text-copper">{aiError}</p>}
            {aiNote && <p className="mt-2 text-[12px] text-mist">{aiNote}</p>}
            {providers.length === 0 && (
              <p className="mt-2 text-[11.5px] text-fog">
                No provider yet. Add OpenRouter, Groq, Gemini or a custom one in Settings, then AI writer.
              </p>
            )}
          </div>
        </div>

        <div className="px-5 pt-3">
          <label htmlFor="mail-body" className="label">
            Message
          </label>
          <textarea
            id="mail-body"
            rows={12}
            value={form.text}
            onChange={(e) => set("text", e.target.value)}
            placeholder="Write your message here..."
            className="field resize-y text-[14px] leading-relaxed"
          />
          <p className="mt-1.5 text-[11.5px] text-fog">
            Sent as a clean text email. Keep paragraphs short and sign with your name.
          </p>
        </div>

        <div className="px-5 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              multiple
              onChange={(e) => void addFiles(e.target.files)}
              className="hidden"
              id="mail-files"
            />
            <label htmlFor="mail-files" className="btn-ghost cursor-pointer px-3.5 py-2 text-[12px]">
              <Paperclip className="h-3.5 w-3.5" /> Add files
            </label>
            {attachments.map((a, index) => (
              <span
                key={`${a.filename}-${index}`}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-mist"
              >
                <Paperclip className="h-3 w-3 text-fog" />
                {a.filename}
                <span className="text-fog">{sizeLabel(a.size)}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((cur) => cur.filter((_, i) => i !== index))}
                  aria-label={`Remove ${a.filename}`}
                  className="text-fog hover:text-copper"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          {attNote && <p className="mt-2 text-[11.5px] text-copper">{attNote}</p>}
        </div>

        {error && (
          <p role="alert" className="mx-5 mt-3 rounded-xl border border-copper/40 bg-copper/10 px-3.5 py-2.5 text-[12px] text-mist">
            {error}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
          <button type="button" onClick={onClose} className="btn-ghost px-4 py-2 text-[12px]">
            Discard
          </button>
          <button type="button" onClick={send} disabled={sending} className="btn-primary px-5 py-2.5 text-[13px]">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {sending ? "Sending..." : "Send email"}
          </button>
        </div>
      </div>
    </div>
  );
}
