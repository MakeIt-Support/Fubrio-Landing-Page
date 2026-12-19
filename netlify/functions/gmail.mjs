// Gmail inbox: read studio mail and sync it into the admin inbox.
import crypto from "node:crypto";
import { json, db, getSetting, saveSetting, getInternal, authorize, cleanList, parseAddress, splitAddressHeader, makeSnippet, RESEND_API, GMAIL_API, GMAIL_REDIRECT } from "./lib.mjs";

// ---------- Gmail inbox ----------

async function gmailAccessToken(gmail) {
  const clientId = String(gmail.client_id || "").trim();
  const clientSecret = String(gmail.client_secret || "").trim();
  const refreshToken = String(gmail.refresh_token || "").trim();
  if (!refreshToken || !clientId || !clientSecret) {
    const err = new Error("Gmail is not connected. Open Settings, then Email, and connect Gmail.");
    err.status = 400;
    throw err;
  }
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    const err = new Error(
      data.error === "invalid_grant"
        ? "Google rejected the saved Gmail connection. Open Settings, then Email, and connect Gmail again."
        : data.error_description || "Could not get a Gmail token.",
    );
    err.status = 400;
    throw err;
  }
  return data.access_token;
}

function parseGmailMessage(msg) {
  const headerMap = {};
  for (const h of msg.payload?.headers || []) headerMap[String(h.name || "").toLowerCase()] = String(h.value || "");
  const out = { text: [], html: [], attachments: [] };
  const walk = (part) => {
    if (!part) return;
    if (Array.isArray(part.parts) && part.parts.length) {
      part.parts.forEach(walk);
      return;
    }
    const mime = String(part.mimeType || "");
    const data = part.body?.data ? Buffer.from(part.body.data, "base64url").toString("utf8") : "";
    if (part.filename) {
      out.attachments.push({
        name: part.filename,
        type: mime || "application/octet-stream",
        size: part.body?.size || 0,
        attachment_id: part.body?.attachmentId || "",
        gmail_id: msg.id,
      });
    } else if (mime === "text/plain" && data) {
      out.text.push(data);
    } else if (mime === "text/html" && data) {
      out.html.push(data);
    }
  };
  walk(msg.payload);
  const from = parseAddress(headerMap.from || "");
  const text = out.text.join("\n").trim();
  const html = out.html.join("\n").trim();
  return {
    fromEmail: from.email,
    fromName: from.name,
    toEmails: splitAddressHeader(headerMap.to || ""),
    ccEmails: splitAddressHeader(headerMap.cc || ""),
    subject: headerMap.subject || "(no subject)",
    messageId: headerMap["message-id"] || "",
    inReplyTo: headerMap["in-reply-to"] || "",
    refs: (headerMap.references || "").split(/\s+/).filter(Boolean),
    text,
    html,
    attachments: out.attachments,
    recipientHeaders: [headerMap.to, headerMap.cc, headerMap["x-forwarded-for"], headerMap["x-original-to"], headerMap.delivered-to]
      .filter(Boolean)
      .join(" "),
  };
}

async function runGmailSync(gmail) {
  const token = await gmailAccessToken(gmail);
  const listRes = await fetch(
    `${GMAIL_API}/users/me/messages?maxResults=40&q=${encodeURIComponent("to:fubrio.in")}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const list = await listRes.json().catch(() => ({}));
  if (!listRes.ok) {
    throw new Error(list?.error?.message || "Gmail did not return messages.");
  }
  const ids = Array.isArray(list.messages) ? list.messages.map((m) => m.id).filter(Boolean) : [];
  let synced = 0;
  for (const id of ids) {
    const existing = await db(`emails?provider_id=eq.${encodeURIComponent(id)}&select=id&limit=1`);
    if (existing && existing.length) continue;
    const msgRes = await fetch(`${GMAIL_API}/users/me/messages/${encodeURIComponent(id)}?format=full`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!msgRes.ok) continue;
    const msg = await msgRes.json();
    const parsed = parseGmailMessage(msg);
    if (!/@fubrio\.in/i.test(parsed.recipientHeaders)) continue;
    await db("emails", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify({
        direction: "in",
        from_email: parsed.fromEmail,
        from_name: parsed.fromName,
        to_emails: parsed.toEmails,
        cc_emails: parsed.ccEmails,
        subject: parsed.subject,
        text_body: parsed.text,
        html_body: parsed.html,
        snippet: makeSnippet(parsed.text, parsed.html),
        message_id: parsed.messageId || null,
        in_reply_to: parsed.inReplyTo || null,
        refs: parsed.refs,
        provider_id: id,
        thread_id: msg.threadId || id,
        status: "received",
        folder: "inbox",
        read: false,
        starred: false,
        archived: false,
        labels: [],
        attachments: parsed.attachments,
        created_at: msg.internalDate ? new Date(Number(msg.internalDate)).toISOString() : new Date().toISOString(),
      }),
    });
    synced += 1;
  }
  return { ok: true, connected: true, synced, total: ids.length, account: gmail.email || "" };
}

function signState(email, secret) {
  const payload = Buffer.from(JSON.stringify({ email, t: Date.now() })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function verifyState(state, secret) {
  try {
    const [payload, sig] = String(state || "").split(".");
    if (!payload || !sig) return null;
    const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || Date.now() - Number(data.t) > 15 * 60 * 1000) return null;
    return data;
  } catch {
    return null;
  }
}

async function handleGmailConnect(req) {
  const auth = await authorize(req, null, null);
  if (!auth || !auth.admin) return json({ error: "Only the admin can connect Gmail." }, 403);
  const gmail = await getSetting("gmail");
  const clientId = String(gmail.client_id || "").trim();
  if (!clientId) return json({ error: "Add the Google Client ID and Client Secret first, then save." }, 400);
  if (!gmail.client_secret) return json({ error: "Add the Google Client Secret first, then save." }, 400);
  const secret = (await getInternal("webhook_secret")) || "fubrio";
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: gmail.redirect_uri || GMAIL_REDIRECT,
    response_type: "code",
    scope: "openid email https://www.googleapis.com/auth/gmail.readonly",
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state: signState(auth.user.email, secret),
  });
  return json({ ok: true, url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
}

function redirectTo(location) {
  return new Response(null, { status: 302, headers: { Location: location, "Cache-Control": "no-store" } });
}

async function handleGmailCallback(url) {
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const oauthError = url.searchParams.get("error") || "";
  if (oauthError) return redirectTo(`https://fubrio.in/admin?gmail=error&reason=${encodeURIComponent(oauthError)}#emails`);
  const secret = (await getInternal("webhook_secret")) || "fubrio";
  const verified = verifyState(state, secret);
  if (!verified) return redirectTo("https://fubrio.in/admin?gmail=error&reason=expired#emails");
  if (!code) return redirectTo("https://fubrio.in/admin?gmail=error&reason=missing-code#emails");
  try {
    const gmail = await getSetting("gmail");
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: String(gmail.client_id || ""),
        client_secret: String(gmail.client_secret || ""),
        redirect_uri: gmail.redirect_uri || GMAIL_REDIRECT,
        grant_type: "authorization_code",
      }),
    });
    const token = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !token.access_token) {
      throw new Error(token.error_description || token.error || "Google refused the sign in.");
    }
    if (!token.refresh_token) {
      throw new Error("Google did not return a refresh token. Remove Fubrio from your Google account permissions and connect again.");
    }
    let accountEmail = "";
    try {
      const infoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${token.access_token}` },
      });
      if (infoRes.ok) {
        const info = await infoRes.json();
        accountEmail = String(info.email || "").toLowerCase();
      }
    } catch {
      accountEmail = "";
    }
    await saveSetting("gmail", {
      ...gmail,
      redirect_uri: gmail.redirect_uri || GMAIL_REDIRECT,
      refresh_token: token.refresh_token,
      email: accountEmail,
      connected_at: new Date().toISOString(),
    });
    return redirectTo("https://fubrio.in/admin?gmail=connected#emails");
  } catch (error) {
    return redirectTo(`https://fubrio.in/admin?gmail=error&reason=${encodeURIComponent(error.message || "failed")}#emails`);
  }
}

async function handleGmailDisconnect(req) {
  const auth = await authorize(req, null, null);
  if (!auth || !auth.admin) return json({ error: "Only the admin can disconnect Gmail." }, 403);
  const gmail = await getSetting("gmail");
  const next = { ...gmail };
  delete next.refresh_token;
  delete next.email;
  delete next.connected_at;
  await saveSetting("gmail", next);
  return json({ ok: true });
}

async function handleGmailSync(req) {
  const internal = req.headers.get("x-internal-secret") || "";
  const expected = await getInternal("webhook_secret");
  const fromCron = Boolean(expected) && internal === expected;
  if (!fromCron) {
    const auth = (await authorize(req, "emails", "view")) || (await authorize(req, "emails", "send"));
    if (!auth) return json({ error: "You do not have permission to sync email." }, 403);
  }
  const gmail = await getSetting("gmail");
  if (!gmail.refresh_token) return json({ ok: true, connected: false, synced: 0 });
  try {
    return json(await runGmailSync(gmail));
  } catch (error) {
    return json({ error: error.message || "Could not sync Gmail." }, error.status || 502);
  }
}

async function handleEmailSync(req) {
  const auth = (await authorize(req, "emails", "view")) || (await authorize(req, "emails", "send"));
  if (!auth) return json({ error: "You do not have permission to view email." }, 403);
  const gmail = await getSetting("gmail");
  if (gmail.refresh_token) {
    try {
      return json(await runGmailSync(gmail));
    } catch (error) {
      return json({ error: error.message || "Could not sync Gmail." }, error.status || 502);
    }
  }
  const settings = await getSetting("email");
  const key = String(settings.resend_api_key || "").trim();
  if (!key) return json({ error: "Gmail is not connected and no Resend API key is saved." }, 400);
  try {
    const listRes = await fetch(`${RESEND_API}/emails/receiving?limit=50`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    const list = await listRes.json().catch(() => ({}));
    if (!listRes.ok) return json({ error: list?.message || "Resend receiving is not available for this account.", detail: list }, 502);
    const items = Array.isArray(list.data) ? list.data : [];
    let synced = 0;
    for (const item of items) {
      const existing = await db(`emails?provider_id=eq.${encodeURIComponent(item.id)}&select=id`);
      if (existing && existing.length) continue;
      let detail = item;
      if (!item.html && !item.text && !item.html_body && !item.text_body) {
        const dres = await fetch(`${RESEND_API}/emails/receiving/${item.id}`, {
          headers: { Authorization: `Bearer ${key}` },
        });
        if (dres.ok) detail = await dres.json();
      }
      const fromRaw = detail.from || item.from || "";
      const fromEmail = typeof fromRaw === "string" ? (fromRaw.match(/<([^>]+)>/)?.[1] || fromRaw) : fromRaw.email || "";
      const fromName = typeof fromRaw === "string" ? fromRaw.replace(/<[^>]+>/, "").trim() : fromRaw.name || "";
      const toList = cleanList(detail.to ?? item.to);
      const text = String(detail.text ?? detail.text_body ?? "");
      const html = String(detail.html ?? detail.html_body ?? "");
      await db("emails", {
        method: "POST",
        prefer: "return=minimal",
        body: JSON.stringify({
          direction: "in",
          from_email: fromEmail,
          from_name: fromName,
          to_emails: toList,
          cc_emails: cleanList(detail.cc),
          subject: String(detail.subject || item.subject || "(no subject)"),
          text_body: text,
          html_body: html,
          snippet: makeSnippet(text, html),
          message_id: detail.message_id || item.message_id || null,
          provider_id: item.id,
          thread_id: `resend-${item.id}`,
          status: "received",
          folder: "inbox",
          created_at: detail.created_at || item.created_at || new Date().toISOString(),
        }),
      });
      synced += 1;
    }
    return json({ ok: true, connected: false, synced, total: items.length });
  } catch (error) {
    return json({ error: error.message || "Could not sync received email." }, 502);
  }
}

export { gmailAccessToken, runGmailSync, handleGmailConnect, handleGmailCallback, handleGmailDisconnect, handleGmailSync, handleEmailSync };
