"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  Bell,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Mail,
  Plug,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  Unplug,
} from "lucide-react";
import { apiCall, splitEmails } from "@/lib/api";

type Tab = "email" | "alerts" | "ai" | "account";

interface Provider {
  id: string;
  name: string;
  kind: string;
  base_url: string;
  model: string;
  api_key: string;
  enabled: boolean;
}

interface SettingsResponse {
  email: {
    default_from: string;
    from_addresses: string[];
    from_name: string;
    reply_to: string;
    auto_confirm: boolean;
    resend_key_preview: string;
    inbound_url: string;
  };
  gmail: {
    connected: boolean;
    email: string;
    connected_at: string;
    client_id: string;
    has_client_secret: boolean;
    redirect_uri: string;
  };
  alerts: {
    telegram_bot_token: string;
    telegram_chat_id: string;
    discord_webhook_url: string;
    notify_inquiry: boolean;
    notify_subscriber: boolean;
    notify_mail: boolean;
    notify_newsletter: boolean;
  };
  ai: { providers: Provider[]; default_provider: string };
}

const TEMPLATES: { kind: string; name: string; base_url: string; model: string; hint: string }[] = [
  {
    kind: "openrouter",
    name: "OpenRouter",
    base_url: "https://openrouter.ai/api/v1",
    model: "openai/gpt-4o-mini",
    hint: "One key for many models. Pick any model name from openrouter.ai/models.",
  },
  { kind: "groq", name: "Groq", base_url: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile", hint: "Very fast and has a free tier." },
  {
    kind: "gemini",
    name: "Gemini",
    base_url: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-2.0-flash",
    hint: "Google AI Studio key. Uses the Gemini endpoint directly.",
  },
  { kind: "custom", name: "Custom", base_url: "", model: "", hint: "Any OpenAI compatible API: your own server, Ollama, Together, DeepSeek and more." },
];

function template(kind: string) {
  return TEMPLATES.find((t) => t.kind === kind) || TEMPLATES[3];
}

const STEPS = [
  "Open console.cloud.google.com and pick or create a project.",
  "Open APIs and Services, then Library. Turn on the Gmail API.",
  "Open OAuth consent screen. Pick External, add your Gmail as a test user, and save.",
  "Open Credentials, then Create credentials, then OAuth client ID. Pick Web application.",
  "Paste the redirect URI below into Authorised redirect URIs, then create the client.",
  "Paste the Client ID and Client Secret here, save, then press Connect Gmail and sign in as nithincrazy081563@gmail.com.",
];

export function SettingsPanel({ supabase, email: accountEmail }: { supabase: SupabaseClient; email: string }) {
  const [tab, setTab] = useState<Tab>("email");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Email sending
  const [fromName, setFromName] = useState("Fubrio");
  const [defaultFrom, setDefaultFrom] = useState("hello@fubrio.in");
  const [fromAddresses, setFromAddresses] = useState("hello@fubrio.in, support@fubrio.in");
  const [replyTo, setReplyTo] = useState("hello@fubrio.in");
  const [resendKey, setResendKey] = useState("");
  const [keyPreview, setKeyPreview] = useState("");
  const [autoConfirm, setAutoConfirm] = useState(true);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState("");

  // Gmail receiving
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailEmail, setGmailEmail] = useState("");
  const [gmailAt, setGmailAt] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [hasSecret, setHasSecret] = useState(false);
  const [redirectUri, setRedirectUri] = useState("https://fubrio.in/api/gmail/callback");
  const [gmailBusy, setGmailBusy] = useState("");
  const [gmailMsg, setGmailMsg] = useState("");
  const [copied, setCopied] = useState(false);

  // Alerts
  const [tgToken, setTgToken] = useState("");
  const [tgChat, setTgChat] = useState("");
  const [discordUrl, setDiscordUrl] = useState("");
  const [notifyInquiry, setNotifyInquiry] = useState(true);
  const [notifySubscriber, setNotifySubscriber] = useState(true);
  const [notifyMail, setNotifyMail] = useState(true);
  const [notifyNewsletter, setNotifyNewsletter] = useState(true);
  const [alertBusy, setAlertBusy] = useState("");
  const [alertMsg, setAlertMsg] = useState("");
  const [chatOptions, setChatOptions] = useState<{ id: string; title: string }[]>([]);

  // AI settings
  const [providers, setProviders] = useState<Provider[]>([]);
  const [defaultProvider, setDefaultProvider] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMsg, setAiMsg] = useState("");

  // Account
  const [passkey, setPasskey] = useState("");
  const [passkey2, setPasskey2] = useState("");
  const [accBusy, setAccBusy] = useState(false);
  const [accMsg, setAccMsg] = useState("");

  const apply = useCallback((res: SettingsResponse) => {
    setFromName(res.email.from_name || "Fubrio");
    setDefaultFrom(res.email.default_from || "hello@fubrio.in");
    setFromAddresses((res.email.from_addresses || ["hello@fubrio.in"]).join(", "));
    setReplyTo(res.email.reply_to || "hello@fubrio.in");
    setKeyPreview(res.email.resend_key_preview || "");
    setAutoConfirm(res.email.auto_confirm !== false);
    setGmailConnected(Boolean(res.gmail?.connected));
    setGmailEmail(res.gmail?.email || "");
    setGmailAt(res.gmail?.connected_at || "");
    setClientId(res.gmail?.client_id || "");
    setHasSecret(Boolean(res.gmail?.has_client_secret));
    setRedirectUri(res.gmail?.redirect_uri || "https://fubrio.in/api/gmail/callback");
    setTgToken(res.alerts?.telegram_bot_token || "");
    setTgChat(res.alerts?.telegram_chat_id || "");
    setDiscordUrl(res.alerts?.discord_webhook_url || "");
    setNotifyInquiry(res.alerts?.notify_inquiry !== false);
    setNotifySubscriber(res.alerts?.notify_subscriber !== false);
    setNotifyMail(res.alerts?.notify_mail !== false);
    setNotifyNewsletter(res.alerts?.notify_newsletter !== false);
    setProviders(res.ai.providers || []);
    setDefaultProvider(res.ai.default_provider || res.ai.providers?.[0]?.id || "");
  }, []);

  const reload = useCallback(async () => {
    const res = await apiCall<SettingsResponse>(supabase, "/api/settings");
    apply(res);
  }, [apply, supabase]);

  useEffect(() => {
    apiCall<SettingsResponse>(supabase, "/api/settings")
      .then((res) => {
        apply(res);
        if (window.location.hash.includes("alerts")) setTab("alerts");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load settings."))
      .finally(() => setLoading(false));
  }, [apply, supabase]);

  const saveEmail = async () => {
    setEmailBusy(true);
    setEmailMsg("");
    setError("");
    try {
      await apiCall(supabase, "/api/settings", {
        method: "POST",
        body: JSON.stringify({
          email: {
            from_name: fromName,
            default_from: defaultFrom,
            from_addresses: splitEmails(fromAddresses),
            reply_to: replyTo,
            auto_confirm: autoConfirm,
            resend_api_key: resendKey.trim() || undefined,
          },
        }),
      });
      setEmailMsg("Email settings saved.");
      setResendKey("");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    }
    setEmailBusy(false);
  };

  const saveGmailKeys = async () => {
    setGmailBusy("save");
    setGmailMsg("");
    setError("");
    try {
      await apiCall(supabase, "/api/settings", {
        method: "POST",
        body: JSON.stringify({
          gmail: { client_id: clientId, client_secret: clientSecret.trim() || undefined },
        }),
      });
      setClientSecret("");
      await reload();
      setGmailMsg("Google keys saved. Now press Connect Gmail.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    }
    setGmailBusy("");
  };

  const connectGmail = async () => {
    setGmailBusy("connect");
    setGmailMsg("");
    setError("");
    try {
      const res = await apiCall<{ url?: string }>(supabase, "/api/gmail/connect");
      if (!res.url) throw new Error("Could not start the Gmail connection.");
      window.location.href = res.url;
      return;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect Gmail.");
    }
    setGmailBusy("");
  };

  const disconnectGmail = async () => {
    if (!window.confirm("Disconnect Gmail? Mail will stop showing in the admin inbox until you connect again.")) return;
    setGmailBusy("disconnect");
    setGmailMsg("");
    setError("");
    try {
      await apiCall(supabase, "/api/gmail/disconnect", { method: "POST" });
      await reload();
      setGmailMsg("Gmail disconnected.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not disconnect Gmail.");
    }
    setGmailBusy("");
  };

  const copyRedirect = async () => {
    try {
      await navigator.clipboard.writeText(redirectUri);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setGmailMsg("Select the redirect URI and copy it manually.");
    }
  };

  const saveAlerts = async () => {
    setAlertBusy("save");
    setAlertMsg("");
    setError("");
    try {
      await apiCall(supabase, "/api/settings", {
        method: "POST",
        body: JSON.stringify({
          alerts: {
            telegram_bot_token: tgToken,
            telegram_chat_id: tgChat,
            discord_webhook_url: discordUrl,
            notify_inquiry: notifyInquiry,
            notify_subscriber: notifySubscriber,
            notify_mail: notifyMail,
            notify_newsletter: notifyNewsletter,
          },
        }),
      });
      setAlertMsg("Alert settings saved.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    }
    setAlertBusy("");
  };

  const testAlert = async (channel: "telegram" | "discord") => {
    setAlertBusy(channel);
    setAlertMsg("");
    setError("");
    try {
      await apiCall(supabase, "/api/alerts/test", { method: "POST", body: JSON.stringify({ channel }) });
      setAlertMsg(channel === "telegram" ? "Test sent to Telegram. Check your chat." : "Test sent to Discord. Check the channel.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test failed.");
    }
    setAlertBusy("");
  };

  const findChatId = async () => {
    setAlertBusy("chat");
    setAlertMsg("");
    setError("");
    try {
      const res = await apiCall<{ chats?: { id: string; title: string }[] }>(supabase, "/api/alerts/chat-id", { method: "POST" });
      const chats = res.chats || [];
      setChatOptions(chats);
      if (chats.length === 0) {
        setError("No chat found yet. Open your bot in Telegram, send /start, wait a few seconds, then try again.");
      } else {
        setTgChat(chats[0].id);
        setAlertMsg(`Found chat ${chats[0].title} (${chats[0].id}). Save alerts to use it.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not find the chat.");
    }
    setAlertBusy("");
  };

  const addProvider = (kind: string) => {
    const tpl = template(kind);
    const id = `${kind}-${Date.now().toString(36)}`;
    setProviders((cur) => [...cur, { id, name: tpl.name, kind, base_url: tpl.base_url, model: tpl.model, api_key: "", enabled: true }]);
    if (!defaultProvider) setDefaultProvider(id);
    setAiMsg("");
  };

  const updateProvider = (id: string, patch: Partial<Provider>) => {
    setProviders((cur) => cur.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const saveAi = async () => {
    setAiBusy(true);
    setAiMsg("");
    setError("");
    try {
      await apiCall(supabase, "/api/settings", {
        method: "POST",
        body: JSON.stringify({ ai: { providers, default_provider: defaultProvider } }),
      });
      setAiMsg("AI writer settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    }
    setAiBusy(false);
  };

  const updatePasskey = async (event: React.FormEvent) => {
    event.preventDefault();
    setAccMsg("");
    if (passkey.length < 6) {
      setAccMsg("Use at least 6 characters.");
      return;
    }
    if (passkey !== passkey2) {
      setAccMsg("The two passkeys do not match.");
      return;
    }
    setAccBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password: passkey });
    setAccBusy(false);
    if (updateError) {
      setAccMsg(updateError.message);
      return;
    }
    setPasskey("");
    setPasskey2("");
    setAccMsg("Passkey updated. Use the new passkey next time you sign in.");
  };

  const tabs: { id: Tab; label: string; icon: typeof Mail }[] = [
    { id: "email", label: "Email", icon: Mail },
    { id: "alerts", label: "Alerts", icon: Bell },
    { id: "ai", label: "AI writer", icon: Sparkles },
    { id: "account", label: "Account", icon: KeyRound },
  ];

  return (
    <div>
      <div className="border-b border-line pb-5">
        <h2 className="font-display text-[2rem] font-medium leading-none tracking-[-0.04em] text-bone">Settings</h2>
        <p className="mt-2 max-w-xl text-[13px] text-fog">
          Connect Gmail for the inbox, set Telegram or Discord alerts, add AI providers, and manage your admin account.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-1 rounded-full border border-line bg-coal/70 p-1 sm:w-fit">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-semibold transition sm:flex-none ${
                active ? "bg-bone text-ink" : "text-fog hover:text-bone"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[13px] text-fog">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading settings...
        </div>
      ) : (
        <>
          {error && (
            <p className="mt-4 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3 text-[12.5px] text-mist">{error}</p>
          )}

          {tab === "email" && (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-line bg-coal/60 p-5">
                <p className="font-display text-[1.15rem] font-medium tracking-[-0.02em] text-bone">Gmail inbox</p>
                <p className="mt-1 text-[12.5px] text-fog">
                  Mail sent to hello@fubrio.in and other studio addresses already lands in your Gmail. Connect Gmail here and
                  the admin inbox shows only those mails, grouped by conversation. Replies go out from your studio address in
                  the same thread.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white/[0.02] p-3.5">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                      gmailConnected ? "border-copper/50 bg-copper/10 text-copper" : "border-line text-fog"
                    }`}
                  >
                    <Plug className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-bone">
                      {gmailConnected ? `Connected to ${gmailEmail || "Gmail"}` : "Gmail is not connected"}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-fog">
                      {gmailConnected
                        ? `Read only access. New mail is checked every 2 minutes${gmailAt ? ` since ${gmailAt.slice(0, 16).replace("T", " ")} UTC` : ""}.`
                        : "Add your Google keys below, then connect."}
                    </p>
                  </div>
                  {gmailConnected ? (
                    <button type="button" onClick={disconnectGmail} disabled={Boolean(gmailBusy)} className="btn-ghost px-3.5 py-2 text-[12px]">
                      {gmailBusy === "disconnect" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Unplug className="h-3.5 w-3.5" />}
                      Disconnect
                    </button>
                  ) : (
                    <button type="button" onClick={connectGmail} disabled={Boolean(gmailBusy)} className="btn-primary px-4 py-2 text-[12px]">
                      {gmailBusy === "connect" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plug className="h-3.5 w-3.5" />}
                      Connect Gmail
                    </button>
                  )}
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-gmail-id" className="label">
                      Google Client ID
                    </label>
                    <input
                      id="set-gmail-id"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="1234567890-abc.apps.googleusercontent.com"
                      className="field font-mono text-[12px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-gmail-secret" className="label">
                      Google Client Secret {hasSecret ? "(saved)" : "(not set)"}
                    </label>
                    <input
                      id="set-gmail-secret"
                      type="password"
                      value={clientSecret}
                      onChange={(e) => setClientSecret(e.target.value)}
                      placeholder={hasSecret ? "Leave empty to keep the saved secret" : "GOCSPX-..."}
                      autoComplete="off"
                      className="field font-mono text-[12px]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="set-gmail-redirect" className="label">
                      Redirect URI to paste into Google
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        id="set-gmail-redirect"
                        readOnly
                        value={redirectUri}
                        onFocus={(e) => e.currentTarget.select()}
                        className="field flex-1 font-mono text-[12px]"
                      />
                      <button type="button" onClick={copyRedirect} className="btn-ghost shrink-0 px-4 py-2 text-[12px]">
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? "Copied" : "Copy URI"}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={saveGmailKeys} disabled={Boolean(gmailBusy)} className="btn-ghost px-4 py-2 text-[12px]">
                    {gmailBusy === "save" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    Save Google keys
                  </button>
                  {gmailMsg && <span className="text-[12px] text-mist">{gmailMsg}</span>}
                </div>

                <details className="mt-4 rounded-xl border border-line bg-white/[0.02] p-3.5">
                  <summary className="cursor-pointer text-[12.5px] font-medium text-mist">How to get the Google keys (one time, about 5 minutes)</summary>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-[12px] leading-relaxed text-fog">
                    {STEPS.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <p className="mt-3 text-[11.5px] text-fog">
                    You can use hello@fubrio.in as Client ID name if that is the admin account. The Gmail sign in should be
                    nithincrazy081563@gmail.com, where ImprovMX delivers your mail. When Google shows the app is not verified,
                    press Advanced and then Continue. You added yourself as a test user, so this is safe.
                  </p>
                </details>
              </div>

              <div className="rounded-2xl border border-line bg-coal/60 p-5">
                <p className="font-display text-[1.15rem] font-medium tracking-[-0.02em] text-bone">Sending</p>
                <p className="mt-1 text-[12.5px] text-fog">
                  Email goes out through Resend from fubrio.in. Your domain is verified there already.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-from-name" className="label">
                      Sender name
                    </label>
                    <input id="set-from-name" value={fromName} onChange={(e) => setFromName(e.target.value)} className="field" />
                  </div>
                  <div>
                    <label htmlFor="set-default-from" className="label">
                      Default from address
                    </label>
                    <select id="set-default-from" value={defaultFrom} onChange={(e) => setDefaultFrom(e.target.value)} className="field">
                      {splitEmails(fromAddresses).map((addr) => (
                        <option key={addr} value={addr} className="bg-coal">
                          {addr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="set-addresses" className="label">
                      Studio addresses you can send from (separate with commas)
                    </label>
                    <input
                      id="set-addresses"
                      value={fromAddresses}
                      onChange={(e) => setFromAddresses(e.target.value)}
                      placeholder="hello@fubrio.in, support@fubrio.in"
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-reply-to" className="label">
                      Reply-to address
                    </label>
                    <input id="set-reply-to" value={replyTo} onChange={(e) => setReplyTo(e.target.value)} className="field" />
                  </div>
                  <div>
                    <label htmlFor="set-resend" className="label">
                      Resend API key {keyPreview ? `(saved: ${keyPreview})` : "(not set)"}
                    </label>
                    <input
                      id="set-resend"
                      type="password"
                      value={resendKey}
                      onChange={(e) => setResendKey(e.target.value)}
                      placeholder={keyPreview ? "Leave empty to keep the saved key" : "re_..."}
                      autoComplete="off"
                      className="field"
                    />
                  </div>
                </div>
                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white/[0.02] p-3.5">
                  <input
                    type="checkbox"
                    checked={autoConfirm}
                    onChange={(e) => setAutoConfirm(e.target.checked)}
                    className="mt-0.5 h-4 w-4 appearance-none rounded border border-line bg-white/[0.03] checked:border-copper checked:bg-copper"
                  />
                  <span>
                    <span className="block text-[13px] font-medium text-bone">Send order confirmation automatically</span>
                    <span className="mt-0.5 block text-[12px] text-fog">
                      When someone submits the contact form, they get a short email from hello@fubrio.in with their order ID and next steps.
                    </span>
                  </span>
                </label>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={saveEmail} disabled={emailBusy} className="btn-primary px-4 py-2.5 text-[13px]">
                    {emailBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save email settings
                  </button>
                  {emailMsg && <span className="text-[12px] text-mist">{emailMsg}</span>}
                </div>
              </div>
            </div>
          )}

          {tab === "alerts" && (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-line bg-coal/60 p-5">
                <p className="font-display text-[1.15rem] font-medium tracking-[-0.02em] text-bone">Telegram alerts</p>
                <p className="mt-1 text-[12.5px] text-fog">
                  Get a message in Telegram when a new order arrives, with every detail, and for new mail, new subscribers and
                  sent newsletters.
                </p>
                <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[12px] leading-relaxed text-fog">
                  <li>Open Telegram and start a chat with @BotFather. Send /newbot and follow the steps. Copy the bot token.</li>
                  <li>Paste the token below and save. Then open your new bot in Telegram and send /start.</li>
                  <li>Press Find chat ID, then Save alerts. Press Send test to check.</li>
                </ol>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-tg-token" className="label">
                      Telegram bot token
                    </label>
                    <input
                      id="set-tg-token"
                      value={tgToken}
                      onChange={(e) => setTgToken(e.target.value)}
                      placeholder="123456789:AAE..."
                      autoComplete="off"
                      className="field font-mono text-[12px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-tg-chat" className="label">
                      Telegram chat ID
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="set-tg-chat"
                        value={tgChat}
                        onChange={(e) => setTgChat(e.target.value)}
                        placeholder="Your chat ID"
                        className="field font-mono text-[12px]"
                      />
                      <button type="button" onClick={findChatId} disabled={Boolean(alertBusy)} className="btn-ghost shrink-0 px-3.5 py-2 text-[12px]">
                        {alertBusy === "chat" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        Find chat ID
                      </button>
                    </div>
                  </div>
                </div>
                {chatOptions.length > 1 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {chatOptions.map((chat) => (
                      <button
                        key={chat.id}
                        type="button"
                        onClick={() => setTgChat(chat.id)}
                        className="rounded-full border border-line px-3 py-1 text-[11.5px] text-mist hover:border-copper/50 hover:text-copper"
                      >
                        {chat.title} ({chat.id})
                      </button>
                    ))}
                  </div>
                )}
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[
                    { label: "New orders and inquiries", checked: notifyInquiry, set: setNotifyInquiry },
                    { label: "New inbox mail", checked: notifyMail, set: setNotifyMail },
                    { label: "New newsletter subscribers", checked: notifySubscriber, set: setNotifySubscriber },
                    { label: "Newsletter campaigns sent", checked: notifyNewsletter, set: setNotifyNewsletter },
                  ].map((item) => (
                    <label key={item.label} className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-mist">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => item.set(e.target.checked)}
                        className="h-3.5 w-3.5 appearance-none rounded border border-line bg-white/[0.03] checked:border-copper checked:bg-copper"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <button type="button" onClick={saveAlerts} disabled={Boolean(alertBusy)} className="btn-primary px-4 py-2.5 text-[13px]">
                    {alertBusy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save alerts
                  </button>
                  <button type="button" onClick={() => testAlert("telegram")} disabled={Boolean(alertBusy)} className="btn-ghost px-4 py-2.5 text-[12px]">
                    {alertBusy === "telegram" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Send Telegram test
                  </button>
                  {alertMsg && <span className="text-[12px] text-mist">{alertMsg}</span>}
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-coal/60 p-5">
                <p className="font-display text-[1.15rem] font-medium tracking-[-0.02em] text-bone">Discord alerts (optional)</p>
                <p className="mt-1 text-[12.5px] text-fog">
                  Paste a channel webhook URL to get the same alerts in Discord too. In Discord open Channel settings, then
                  Integrations, then Webhooks, then New Webhook, and copy the URL.
                </p>
                <div className="mt-3">
                  <label htmlFor="set-discord" className="label">
                    Discord webhook URL
                  </label>
                  <input
                    id="set-discord"
                    value={discordUrl}
                    onChange={(e) => setDiscordUrl(e.target.value)}
                    placeholder="https://discord.com/api/webhooks/..."
                    autoComplete="off"
                    className="field font-mono text-[12px]"
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={saveAlerts} disabled={Boolean(alertBusy)} className="btn-ghost px-4 py-2.5 text-[12px]">
                    {alertBusy === "save" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    Save alerts
                  </button>
                  <button type="button" onClick={() => testAlert("discord")} disabled={Boolean(alertBusy)} className="btn-ghost px-4 py-2.5 text-[12px]">
                    {alertBusy === "discord" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Send Discord test
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "ai" && (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-line bg-coal/60 p-5">
                <p className="font-display text-[1.15rem] font-medium tracking-[-0.02em] text-bone">AI writer providers</p>
                <p className="mt-1 text-[12.5px] text-fog">
                  Add one or more providers. Keys stay on the server and are never shown to staff. The AI writer uses your
                  default provider unless you pick another one while composing.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {TEMPLATES.map((tpl) => (
                    <button key={tpl.kind} type="button" onClick={() => addProvider(tpl.kind)} className="btn-ghost px-3.5 py-2 text-[12px]">
                      <Plus className="h-3.5 w-3.5" /> {tpl.name}
                    </button>
                  ))}
                </div>

                {providers.length === 0 ? (
                  <p className="mt-5 rounded-xl border border-dashed border-line px-4 py-6 text-center text-[12.5px] text-fog">
                    No provider added yet. Start with OpenRouter, Groq or Gemini from the buttons above.
                  </p>
                ) : (
                  <div className="mt-5 space-y-3">
                    {providers.map((p) => {
                      const tpl = template(p.kind);
                      return (
                        <div key={p.id} className="rounded-2xl border border-line bg-white/[0.02] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-mist">
                              <input
                                type="radio"
                                name="default-provider"
                                checked={defaultProvider === p.id}
                                onChange={() => setDefaultProvider(p.id)}
                                className="h-3.5 w-3.5 accent-[#d26a42]"
                              />
                              Use by default
                            </label>
                            <div className="flex items-center gap-3">
                              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-fog">
                                <input
                                  type="checkbox"
                                  checked={p.enabled !== false}
                                  onChange={(e) => updateProvider(p.id, { enabled: e.target.checked })}
                                  className="h-3.5 w-3.5 appearance-none rounded border border-line bg-white/[0.03] checked:border-copper checked:bg-copper"
                                />
                                Enabled
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setProviders((cur) => cur.filter((item) => item.id !== p.id));
                                  if (defaultProvider === p.id) setDefaultProvider("");
                                }}
                                aria-label={`Remove ${p.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-copper/50 text-copper transition hover:bg-copper/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div>
                              <label htmlFor={`p-name-${p.id}`} className="label">
                                Name
                              </label>
                              <input
                                id={`p-name-${p.id}`}
                                value={p.name}
                                onChange={(e) => updateProvider(p.id, { name: e.target.value })}
                                className="field"
                              />
                            </div>
                            <div>
                              <label htmlFor={`p-kind-${p.id}`} className="label">
                                Provider type
                              </label>
                              <select
                                id={`p-kind-${p.id}`}
                                value={p.kind}
                                onChange={(e) => {
                                  const next = template(e.target.value);
                                  updateProvider(p.id, { kind: e.target.value, base_url: next.base_url, model: next.model });
                                }}
                                className="field"
                              >
                                {TEMPLATES.map((item) => (
                                  <option key={item.kind} value={item.kind} className="bg-coal">
                                    {item.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label htmlFor={`p-url-${p.id}`} className="label">
                                API base URL
                              </label>
                              <input
                                id={`p-url-${p.id}`}
                                value={p.base_url}
                                onChange={(e) => updateProvider(p.id, { base_url: e.target.value })}
                                placeholder="https://api.example.com/v1"
                                className="field"
                              />
                            </div>
                            <div>
                              <label htmlFor={`p-model-${p.id}`} className="label">
                                Model
                              </label>
                              <input
                                id={`p-model-${p.id}`}
                                value={p.model}
                                onChange={(e) => updateProvider(p.id, { model: e.target.value })}
                                placeholder="model name"
                                className="field"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label htmlFor={`p-key-${p.id}`} className="label">
                                API key {p.api_key ? "(saved)" : ""}
                              </label>
                              <input
                                id={`p-key-${p.id}`}
                                type="password"
                                value={p.api_key}
                                onChange={(e) => updateProvider(p.id, { api_key: e.target.value })}
                                placeholder="Paste the API key"
                                autoComplete="off"
                                className="field"
                              />
                            </div>
                          </div>
                          <p className="mt-2.5 text-[11.5px] text-fog">{tpl.hint}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={saveAi} disabled={aiBusy} className="btn-primary px-4 py-2.5 text-[13px]">
                    {aiBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save AI settings
                  </button>
                  {aiMsg && <span className="text-[12px] text-mist">{aiMsg}</span>}
                </div>
              </div>
            </div>
          )}

          {tab === "account" && (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-line bg-coal/60 p-5">
                <p className="font-display text-[1.15rem] font-medium tracking-[-0.02em] text-bone">Admin account</p>
                <p className="mt-1 text-[12.5px] text-fog">
                  Signed in as <span className="font-medium text-bone">{accountEmail}</span>. Admin sign in stays limited to
                  hello@fubrio.in and nithincrazy081563@gmail.com.
                </p>
                <form onSubmit={updatePasskey} className="mt-4 grid max-w-md gap-3">
                  <div>
                    <label htmlFor="acc-pass" className="label">
                      New passkey
                    </label>
                    <input
                      id="acc-pass"
                      type="password"
                      value={passkey}
                      onChange={(e) => setPasskey(e.target.value)}
                      autoComplete="new-password"
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="acc-pass2" className="label">
                      Repeat new passkey
                    </label>
                    <input
                      id="acc-pass2"
                      type="password"
                      value={passkey2}
                      onChange={(e) => setPasskey2(e.target.value)}
                      autoComplete="new-password"
                      className="field"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="submit" disabled={accBusy} className="btn-primary px-4 py-2.5 text-[13px]">
                      {accBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                      Update passkey
                    </button>
                    {accMsg && <span className="text-[12px] text-mist">{accMsg}</span>}
                  </div>
                </form>
              </div>
              <div className="rounded-2xl border border-line bg-coal/60 p-5">
                <p className="font-display text-[1.15rem] font-medium tracking-[-0.02em] text-bone">Staff login page</p>
                <p className="mt-1 text-[12.5px] text-fog">
                  Staff sign in at <span className="font-medium text-bone">https://fubrio.in/staff</span> with the email and
                  passkey you set in the Staff section. They only see the sections and actions you allow.
                </p>
                <a href="/staff" className="btn-ghost mt-3 px-4 py-2 text-[12px]">
                  Open staff sign in
                </a>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
