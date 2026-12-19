// AI writer, staff accounts and admin settings.
import { ADMINS, GMAIL_REDIRECT, PERMISSIONS, sbUrl, sbKey, json, db, getSetting, saveSetting, authorize, cleanList, validEmail } from "./lib.mjs";

// ---------- AI writer ----------

function normalizePermissions(input) {
  const out = {};
  for (const [section, actions] of Object.entries(PERMISSIONS)) {
    const picked = [];
    for (const action of actions) {
      const value = input?.[section]?.[action];
      if (value === true || value === "true") picked.push(action);
    }
    out[section] = Object.fromEntries(actions.map((action) => [action, picked.includes(action)]));
  }
  return out;
}

function providerDefaults(kind) {
  if (kind === "openrouter") return { base_url: "https://openrouter.ai/api/v1", model: "openai/gpt-4o-mini" };
  if (kind === "groq") return { base_url: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" };
  if (kind === "gemini") return { base_url: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-2.0-flash" };
  if (kind === "openai") return { base_url: "https://api.openai.com/v1", model: "gpt-4o-mini" };
  return { base_url: "", model: "" };
}

async function callAi(provider, messages) {
  const kind = String(provider.kind || "openai");
  const base = String(provider.base_url || providerDefaults(kind).base_url || "").replace(/\/$/, "");
  const model = String(provider.model || providerDefaults(kind).model || "");
  const apiKey = String(provider.api_key || "").trim();
  if (!base) throw new Error("Provider base URL is missing.");
  if (!model) throw new Error("Provider model is missing.");
  if (!apiKey && provider.kind !== "custom") {
    throw new Error(`Add the ${provider.name || kind} API key in Settings, then AI.`);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 50000);
  try {
    if (kind === "gemini") {
      const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const contents = messages
        .filter((m) => m.role !== "system")
        .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
      const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
      const res = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: system ? { parts: [{ text: system }] } : undefined,
          contents,
          generationConfig: { temperature: 0.65, maxOutputTokens: 1400 },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `Gemini failed (${res.status})`);
      const parts = data?.candidates?.[0]?.content?.parts || [];
      return parts.map((p) => p.text || "").join("").trim();
    }
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...(kind === "openrouter" ? { "HTTP-Referer": "https://fubrio.in", "X-Title": "Fubrio Admin" } : {}),
      },
      body: JSON.stringify({ model, messages, temperature: 0.65, max_tokens: 1400 }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || data?.message || `Provider failed (${res.status})`);
    return String(data?.choices?.[0]?.message?.content || "").trim();
  } finally {
    clearTimeout(timer);
  }
}

function parseEmailJson(raw, fallbackSubject) {
  const cleaned = String(raw || "").replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      const obj = JSON.parse(cleaned.slice(start, end + 1));
      if (typeof obj.body === "string") {
        return { subject: typeof obj.subject === "string" ? obj.subject : fallbackSubject, body: obj.body };
      }
    } catch {
      // fall through
    }
  }
  return { subject: fallbackSubject, body: cleaned };
}

const WRITING_RULES = `You write email for Fubrio, a small software studio in India run by Nithin.
Write like a real person, not like an AI assistant.
Rules:
- Use plain, simple English. Short sentences. Be warm and direct.
- Never use em dashes or en dashes. Use commas, full stops or brackets.
- Do not use these words or phrases: delve, seamless, elevate, leverage, robust, comprehensive, tailored, cutting-edge, game-changer, thrilled, excited to, reach out, circle back, touch base, at your earliest convenience, I hope this email finds you well, please do not hesitate, kindly, we value your time.
- Do not add filler introductions or summaries. Say the useful thing first.
- No fake facts, no made up prices, timelines, client names or promises. If a detail is unknown, leave it out or write it as a question.
- No markdown, no bold, no bullet lists unless the user asked for steps. Write normal email text.
- Keep the signature simple: "Nithin" then "Fubrio" on the next line. Do not add a title like CEO.
- The writer's own idea is given in rough notes. Turn it into a clean email that keeps their meaning and tone. Do not over-polish it.
Return strict JSON only, in this shape: {"subject": "...", "body": "..."} where body is the full email text with greeting and signature.`;

async function handleAi(req) {
  const auth = await authorize(req, "emails", "send");
  if (!auth) return json({ error: "You do not have permission to use the AI writer." }, 403);
  const body = await req.json().catch(() => ({}));
  const settings = await getSetting("ai");
  const providers = Array.isArray(settings.providers) ? settings.providers : [];
  if (providers.length === 0) {
    return json({ error: "No AI provider is set up. Open Settings, then AI writer, and add one." }, 400);
  }
  const provider =
    providers.find((p) => p.id === body.provider_id) ||
    providers.find((p) => p.id === settings.default_provider) ||
    providers.find((p) => p.enabled !== false) ||
    providers[0];
  if (!provider) return json({ error: "No AI provider is set up." }, 400);

  const mode = body.mode === "reply" || body.mode === "improve" ? body.mode : "compose";
  const subject = String(body.subject || "").trim();
  const to = cleanList(body.to);
  const thread = Array.isArray(body.thread) ? body.thread.slice(-8) : [];
  const threadText = thread
    .map((m) => `[${m.direction === "out" ? "Fubrio" : m.from || "Sender"} | ${m.date || ""} | ${m.subject || ""}]\n${String(m.text || "").slice(0, 2500)}`)
    .join("\n\n---\n\n");

  let userPrompt = "";
  if (mode === "compose") {
    userPrompt = [
      "Write a new email.",
      to.length ? `Recipients: ${to.join(", ")}` : "",
      subject ? `Draft subject if useful: ${subject}` : "",
      `What the writer wants to say (rough notes):\n${String(body.idea || "").trim()}`,
      body.instruction ? `Extra instruction: ${body.instruction}` : "",
      "Return JSON with a short clear subject and the full email body.",
    ].filter(Boolean).join("\n\n");
  } else if (mode === "reply") {
    userPrompt = [
      "Write a reply to the email conversation below. Reply only as the latest message in the thread.",
      threadText ? `Conversation:\n${threadText}` : "",
      `Subject: ${subject || "(no subject)"}`,
      `What the writer wants to say (rough notes):\n${String(body.idea || "").trim()}`,
      body.instruction ? `Extra instruction: ${body.instruction}` : "",
      "Use the same subject line (keep Re: if it is there). Return JSON with subject and the full reply body.",
    ].filter(Boolean).join("\n\n");
  } else {
    userPrompt = [
      "Improve the draft below. Keep the writer's meaning, facts and level of formality. Fix flow, tone and mistakes. Do not add new promises.",
      `Recipients: ${to.join(", ") || "unknown"}`,
      threadText ? `Conversation it replies to:\n${threadText}` : "",
      `Subject: ${subject || "(no subject)"}`,
      `Draft:\n${String(body.text || "").trim()}`,
      body.instruction ? `Extra instruction: ${body.instruction}` : "",
      "Return JSON with the same subject and the improved full body.",
    ].filter(Boolean).join("\n\n");
  }

  try {
    const raw = await callAi(provider, [
      { role: "system", content: WRITING_RULES },
      { role: "user", content: userPrompt },
    ]);
    const result = parseEmailJson(raw, subject);
    return json({ ok: true, subject: result.subject || subject, body: result.body, provider: provider.name || provider.kind });
  } catch (error) {
    const message = error.name === "AbortError" ? "The AI provider took too long to answer. Try again." : error.message;
    return json({ error: message || "AI writer failed." }, 502);
  }
}

// ---------- Staff ----------

async function staffRequest(path, options = {}) {
  const res = await fetch(`${sbUrl()}/auth/v1/admin/${path}`, {
    ...options,
    headers: {
      apikey: sbKey(),
      Authorization: `Bearer ${sbKey()}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const raw = await res.text();
  let data = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = { message: raw };
  }
  if (!res.ok) {
    const err = new Error(data?.msg || data?.message || data?.error_description || `Auth error (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function handleStaff(req) {
  const auth = await authorize(req, null, null);
  if (!auth || !auth.admin) return json({ error: "Only the admin can manage staff." }, 403);

  if (req.method === "GET") {
    const rows = await db("staff?select=*&order=created_at.asc");
    return json({ staff: rows || [] });
  }

  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "");

  try {
    if (action === "create") {
      const email = String(body.email || "").trim().toLowerCase();
      const passkey = String(body.passkey || "");
      const name = String(body.name || "").trim();
      if (!validEmail(email)) return json({ error: "Enter a valid staff email address." }, 400);
      if (ADMINS.includes(email)) return json({ error: "That email is an admin account already." }, 400);
      if (passkey.length < 6) return json({ error: "Passkey must be at least 6 characters." }, 400);
      const existing = await db(`staff?email=eq.${encodeURIComponent(email)}&select=id`);
      if (existing && existing.length) return json({ error: "A staff account with this email already exists." }, 409);

      let created = null;
      try {
        created = await staffRequest("users", {
          method: "POST",
          body: JSON.stringify({ email, password: passkey, email_confirm: true, user_metadata: { name, role: "staff" } }),
        });
      } catch (error) {
        if (/registered|exists/i.test(error.message)) {
          return json({ error: "This email already has a login account. Use another email or delete it in Supabase Auth first." }, 409);
        }
        throw error;
      }
      const permissions = normalizePermissions(body.permissions);
      try {
        const rows = await db("staff", {
          method: "POST",
          prefer: "return=representation",
          actor: auth.user.email,
          body: JSON.stringify({ user_id: created.id, email, name, permissions, active: true }),
        });
        return json({ ok: true, staff: rows && rows[0] });
      } catch (error) {
        await staffRequest(`users/${created.id}`, { method: "DELETE" }).catch(() => {});
        throw error;
      }
    }

    const id = String(body.id || "");
    if (!id) return json({ error: "Missing staff id." }, 400);
    const rows = await db(`staff?id=eq.${encodeURIComponent(id)}&select=*`);
    const existing = rows && rows[0];
    if (!existing) return json({ error: "Staff member not found." }, 404);

    if (action === "update") {
      const patch = {};
      if (body.permissions !== undefined) patch.permissions = normalizePermissions(body.permissions);
      if (body.active !== undefined) patch.active = Boolean(body.active);
      if (body.name !== undefined) patch.name = String(body.name || "").trim();
      if (typeof body.passkey === "string" && body.passkey.length > 0) {
        if (body.passkey.length < 6) return json({ error: "Passkey must be at least 6 characters." }, 400);
        if (existing.user_id) {
          await staffRequest(`users/${existing.user_id}`, {
            method: "PUT",
            body: JSON.stringify({ password: body.passkey }),
          });
        }
      }
      const updated = Object.keys(patch).length
        ? await db(`staff?id=eq.${encodeURIComponent(id)}`, {
            method: "PATCH",
            prefer: "return=representation",
            actor: auth.user.email,
            body: JSON.stringify(patch),
          })
        : [existing];
      return json({ ok: true, staff: updated && updated[0] });
    }

    if (action === "delete") {
      if (existing.user_id) {
        await staffRequest(`users/${existing.user_id}`, { method: "DELETE" }).catch(() => {});
      }
      await db(`staff?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", prefer: "return=minimal", actor: auth.user.email });
      return json({ ok: true });
    }

    return json({ error: "Unknown staff action." }, 400);
  } catch (error) {
    return json({ error: error.message || "Staff request failed." }, error.status || 500);
  }
}

// ---------- Settings ----------

async function handleSettings(req) {
  const auth = await authorize(req, null, null);
  if (!auth || !auth.admin) return json({ error: "Only the admin can change settings." }, 403);
  if (req.method === "GET") {
    const email = await getSetting("email");
    const ai = await getSetting("ai");
    const alerts = await getSetting("alerts");
    const gmail = await getSetting("gmail");
    const inboundToken = email.inbound_token || "";
    return json({
      email: {
        default_from: email.default_from || "hello@fubrio.in",
        from_addresses: email.from_addresses || ["hello@fubrio.in", "support@fubrio.in"],
        from_name: email.from_name || "Fubrio",
        reply_to: email.reply_to || "hello@fubrio.in",
        auto_confirm: email.auto_confirm !== false,
        has_resend_key: Boolean(email.resend_api_key),
        resend_key_preview: email.resend_api_key ? `${String(email.resend_api_key).slice(0, 6)}...${String(email.resend_api_key).slice(-4)}` : "",
        inbound_token: inboundToken,
        inbound_url: `https://fubrio.in/api/email/inbound?token=${inboundToken}`,
      },
      gmail: {
        connected: Boolean(gmail.refresh_token),
        email: gmail.email || "",
        connected_at: gmail.connected_at || "",
        client_id: gmail.client_id || "",
        has_client_secret: Boolean(gmail.client_secret),
        redirect_uri: gmail.redirect_uri || GMAIL_REDIRECT,
      },
      alerts: {
        telegram_bot_token: alerts.telegram_bot_token || "",
        telegram_chat_id: alerts.telegram_chat_id || "",
        discord_webhook_url: alerts.discord_webhook_url || "",
        notify_inquiry: alerts.notify_inquiry !== false,
        notify_subscriber: alerts.notify_subscriber !== false,
        notify_mail: alerts.notify_mail !== false,
        notify_newsletter: alerts.notify_newsletter !== false,
      },
      ai: { providers: Array.isArray(ai.providers) ? ai.providers : [], default_provider: ai.default_provider || "" },
    });
  }
  const body = await req.json().catch(() => ({}));
  if (body.email) {
    const old = await getSetting("email");
    const incoming = body.email;
    const next = {
      ...old,
      default_from: String(incoming.default_from || old.default_from || "hello@fubrio.in").trim(),
      from_addresses: cleanList(incoming.from_addresses?.length ? incoming.from_addresses : old.from_addresses),
      from_name: String(incoming.from_name || "Fubrio").trim(),
      reply_to: String(incoming.reply_to || incoming.default_from || "hello@fubrio.in").trim(),
      auto_confirm: incoming.auto_confirm !== false,
      inbound_token: old.inbound_token || "",
    };
    if (typeof incoming.resend_api_key === "string" && incoming.resend_api_key.trim()) {
      next.resend_api_key = incoming.resend_api_key.trim();
    }
    if (incoming.clear_resend_key === true) delete next.resend_api_key;
    await saveSetting("email", next);
  }
  if (body.gmail) {
    const old = await getSetting("gmail");
    const incoming = body.gmail;
    const next = {
      ...old,
      redirect_uri: old.redirect_uri || GMAIL_REDIRECT,
      client_id: String(incoming.client_id ?? old.client_id ?? "").trim(),
    };
    if (typeof incoming.client_secret === "string" && incoming.client_secret.trim()) {
      next.client_secret = incoming.client_secret.trim();
    }
    if (incoming.clear_client_secret === true) delete next.client_secret;
    await saveSetting("gmail", next);
  }
  if (body.alerts) {
    const old = await getSetting("alerts");
    const incoming = body.alerts;
    await saveSetting("alerts", {
      ...old,
      telegram_bot_token: String(incoming.telegram_bot_token ?? old.telegram_bot_token ?? "").trim(),
      telegram_chat_id: String(incoming.telegram_chat_id ?? old.telegram_chat_id ?? "").trim(),
      discord_webhook_url: String(incoming.discord_webhook_url ?? old.discord_webhook_url ?? "").trim(),
      notify_inquiry: incoming.notify_inquiry !== false,
      notify_subscriber: incoming.notify_subscriber !== false,
      notify_mail: incoming.notify_mail !== false,
      notify_newsletter: incoming.notify_newsletter !== false,
    });
  }
  if (body.ai) {
    const incoming = body.ai;
    const providers = (Array.isArray(incoming.providers) ? incoming.providers : []).map((p, index) => {
      const kind = String(p.kind || "custom");
      const def = providerDefaults(kind);
      return {
        id: String(p.id || `provider-${index + 1}`),
        name: String(p.name || kind).trim(),
        kind,
        base_url: String(p.base_url || def.base_url || "").trim(),
        model: String(p.model || def.model || "").trim(),
        api_key: String(p.api_key || "").trim(),
        enabled: p.enabled !== false,
      };
    });
    await saveSetting("ai", {
      providers,
      default_provider: String(incoming.default_provider || providers[0]?.id || ""),
    });
  }
  return json({ ok: true });
}

export { handleAi, handleStaff, handleSettings };
