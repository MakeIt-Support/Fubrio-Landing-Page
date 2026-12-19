// Studio email: send, attachments, inbound webhook and order confirmation.
import crypto from "node:crypto";
import { GMAIL_API, json, db, getSetting, getInternal, authorize, cleanList, validEmail, stripHtml, makeSnippet, parseAddress, resendSend, plainToHtml, uploadAttachment, confirmationEmail } from "./lib.mjs";
import { gmailAccessToken } from "./gmail.mjs";

// ---------- Email send ----------

async function handleEmailSend(req) {
  const auth = await authorize(req, "emails", "send");
  if (!auth) return json({ error: "You do not have permission to send email." }, 403);
  const body = await req.json().catch(() => ({}));
  const settings = await getSetting("email");
  const allowed = cleanList(settings.from_addresses);
  if (allowed.length === 0) allowed.push("hello@fubrio.in");
  const fromAddr = String(body.from || settings.default_from || allowed[0]).trim().toLowerCase();
  if (!allowed.map((a) => a.toLowerCase()).includes(fromAddr)) {
    return json({ error: `You can only send from: ${allowed.join(", ")}. Add this address in Settings, then Email.` }, 400);
  }
  const to = cleanList(body.to).filter(validEmail);
  const cc = cleanList(body.cc).filter(validEmail);
  const bcc = cleanList(body.bcc).filter(validEmail);
  const subject = String(body.subject || "").trim();
  const text = String(body.text || "").trim();
  const html = String(body.html || "").trim();
  if (to.length === 0) return json({ error: "Add at least one valid recipient." }, 400);
  if (!subject) return json({ error: "Add a subject." }, 400);
  if (!text && !html) return json({ error: "Write a message first." }, 400);

  // Attachments: incoming shape is {filename, content_type, content (base64)}
  let totalBytes = 0;
  const resendAttachments = [];
  const pendingStored = [];
  for (const raw of (Array.isArray(body.attachments) ? body.attachments : []).slice(0, 10)) {
    const filename = String(raw?.filename || "attachment").replace(/[^\w.\- ()]+/g, "_").slice(0, 120) || "attachment";
    const type = String(raw?.content_type || "application/octet-stream");
    const content = String(raw?.content || "").replace(/^data:[^;]+;base64,/, "");
    if (!content) continue;
    const buf = Buffer.from(content, "base64");
    if (!buf.length) continue;
    totalBytes += buf.length;
    if (totalBytes > 15 * 1024 * 1024) return json({ error: "Attachments can be up to 15 MB in total." }, 400);
    resendAttachments.push({ filename, content, content_type: type });
    pendingStored.push({ name: filename, type, size: buf.length, content });
  }

  const fromName = String(settings.from_name || "Fubrio").trim();
  const headers = {};
  if (body.in_reply_to) headers["In-Reply-To"] = String(body.in_reply_to);
  if (Array.isArray(body.refs) && body.refs.length) headers["References"] = body.refs.join(" ");

  let threadId = String(body.thread_id || "").trim();
  if (!threadId) {
    const probe = [
      body.in_reply_to ? String(body.in_reply_to) : "",
      ...(Array.isArray(body.refs) ? body.refs.slice(-3).map(String) : []),
    ].filter(Boolean);
    for (const mid of probe) {
      const rows = await db(`emails?message_id=eq.${encodeURIComponent(mid)}&select=thread_id&limit=1`);
      if (rows?.[0]?.thread_id) {
        threadId = rows[0].thread_id;
        break;
      }
    }
  }
  if (!threadId) threadId = `sent-${crypto.randomUUID()}`;

  try {
    const sent = await resendSend(settings, {
      from: `${fromName} <${fromAddr}>`,
      to,
      cc,
      bcc,
      subject,
      text: text || stripHtml(html),
      html: html || plainToHtml(text),
      reply_to: body.reply_to || settings.reply_to || fromAddr,
      headers,
      attachments: resendAttachments,
    });

    const storedAttachments = [];
    for (const att of pendingStored) {
      let storagePath = "";
      try {
        storagePath = await uploadAttachment(att.name, att.type, att.content);
      } catch {
        storagePath = "";
      }
      if (storagePath) storedAttachments.push({ name: att.name, type: att.type, size: att.size, storage_path: storagePath });
    }

    const logged = await db("emails", {
      method: "POST",
      prefer: "return=representation",
      actor: auth.user.email,
      body: JSON.stringify({
        direction: "out",
        from_email: fromAddr,
        from_name: fromName,
        to_emails: to,
        cc_emails: cc,
        bcc_emails: bcc,
        subject,
        text_body: text || stripHtml(html),
        html_body: html || plainToHtml(text),
        snippet: makeSnippet(text, html),
        message_id: null,
        in_reply_to: body.in_reply_to || null,
        refs: Array.isArray(body.refs) ? body.refs : [],
        provider_id: sent.id || null,
        status: "sent",
        read: true,
        starred: false,
        archived: false,
        labels: [],
        folder: "sent",
        thread_id: threadId,
        attachments: storedAttachments,
      }),
    });

    let inquiryUpdated = false;
    if (body.inquiry_id) {
      const patch = { status: "replied", replied_at: new Date().toISOString() };
      await db(`inquiries?id=eq.${encodeURIComponent(String(body.inquiry_id))}`, {
        method: "PATCH",
        prefer: "return=minimal",
        actor: auth.user.email,
        body: JSON.stringify(patch),
      });
      inquiryUpdated = true;
    }

    return json({ ok: true, id: sent.id, thread_id: threadId, inquiry_replied: inquiryUpdated, email: logged && logged[0] ? logged[0] : null });
  } catch (error) {
    return json({ error: error.message || "Could not send the email." }, error.status || 502);
  }
}

async function handleEmailAttachment(req, url) {
  const auth = (await authorize(req, "emails", "view")) || (await authorize(req, "emails", "send"));
  if (!auth) return json({ error: "You do not have permission to view attachments." }, 403);
  const emailId = url.searchParams.get("email_id") || "";
  const index = Number(url.searchParams.get("index") || "0");
  if (!emailId) return json({ error: "Missing email_id." }, 400);
  const rows = await db(`emails?id=eq.${encodeURIComponent(emailId)}&select=id,attachments`);
  const row = rows && rows[0];
  if (!row) return json({ error: "Email not found." }, 404);
  const attachments = Array.isArray(row.attachments) ? row.attachments : [];
  const att = attachments[index];
  if (!att) return json({ error: "Attachment not found." }, 404);

  try {
    let buf = null;
    if (att.storage_path) {
      buf = await downloadStoredAttachment(att.storage_path);
    } else if (att.attachment_id && att.gmail_id) {
      const gmail = await getSetting("gmail");
      const token = await gmailAccessToken(gmail);
      const res = await fetch(
        `${GMAIL_API}/users/me/messages/${encodeURIComponent(att.gmail_id)}/attachments/${encodeURIComponent(att.attachment_id)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.data) buf = Buffer.from(data.data, "base64url");
    } else if (att.url) {
      const res = await fetch(att.url);
      if (res.ok) buf = Buffer.from(await res.arrayBuffer());
    }
    if (!buf) return json({ error: "Attachment content is not available anymore." }, 404);
    const filename = String(att.name || "attachment").replace(/["\r\n]/g, "");
    return new Response(buf, {
      status: 200,
      headers: {
        "Content-Type": String(att.type || "application/octet-stream"),
        "Content-Disposition": `attachment; filename="${filename.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return json({ error: error.message || "Could not get the attachment." }, 502);
  }
}

async function handleInbound(req, url) {
  const settings = await getSetting("email");
  const token = url.searchParams.get("token") || "";
  if (!settings.inbound_token || token !== settings.inbound_token) {
    return json({ error: "Invalid inbound token." }, 401);
  }
  const payload = await req.json().catch(() => null);
  if (!payload || typeof payload !== "object") return json({ error: "Expected a JSON email payload." }, 400);

  // Resend webhook shape is also accepted when someone points it here.
  const data = payload.type === "email.received" && payload.data ? payload.data : payload;
  const fromObj = data.from && typeof data.from === "object" ? data.from : parseAddress(String(data.from || ""));
  const toList = Array.isArray(data.to)
    ? data.to.map((t) => (typeof t === "string" ? t : t.email || t.address || "")).filter(Boolean)
    : cleanList(data.to);
  const headers = data.headers && typeof data.headers === "object" ? data.headers : {};
  const headerValue = (name) => {
    const found = Object.keys(headers).find((k) => k.toLowerCase() === name.toLowerCase());
    if (!found) return "";
    const v = headers[found];
    return Array.isArray(v) ? String(v[0] || "") : String(v || "");
  };
  const text = String(data.text ?? data.text_body ?? "");
  const html = String(data.html ?? data.html_body ?? "");
  const subject = String(data.subject || "(no subject)");
  const messageId = String(data["message-id"] || data.message_id || headerValue("Message-ID") || "");
  const attachments = Array.isArray(data.attachments)
    ? data.attachments.map((a) => ({ name: a.name || a.filename || "attachment", type: a.type || a.content_type || "", url: a.download_url || a.url || "" }))
    : [];

  const before = messageId
    ? await db(`emails?provider_id=eq.${encodeURIComponent(messageId)}&select=id`)
    : [];
  if (before && before.length) return json({ ok: true, duplicate: true });

  const inserted = await db("emails", {
    method: "POST",
    prefer: "return=representation",
    body: JSON.stringify({
      direction: "in",
      from_email: String(fromObj.email || ""),
      from_name: String(fromObj.name || ""),
      to_emails: toList,
      cc_emails: cleanList(data.cc),
      subject,
      text_body: text,
      html_body: html,
      snippet: makeSnippet(text, html),
      message_id: messageId || null,
      in_reply_to: headerValue("In-Reply-To") || null,
      refs: headerValue("References") ? headerValue("References").split(/\s+/).filter(Boolean) : [],
      provider_id: messageId || null,
      status: "received",
      folder: "inbox",
      thread_id: messageId ? `inbound-${messageId}` : `inbound-${crypto.randomUUID()}`,
      attachments,
      created_at: data.timestamp ? new Date(Number(data.timestamp) * 1000).toISOString() : new Date().toISOString(),
    }),
  });
  return json({ ok: true, email: inserted && inserted[0] ? inserted[0].id : null });
}

async function handleEmailConfirm(req) {
  const secret = req.headers.get("x-internal-secret") || "";
  const expected = await getInternal("webhook_secret");
  if (!expected || secret !== expected) return json({ error: "Not allowed." }, 403);
  const body = await req.json().catch(() => ({}));
  const ref = String(body.ref || "").trim();
  if (!ref) return json({ error: "Missing ref." }, 400);
  const rows = await db(`inquiries?ref=eq.${encodeURIComponent(ref)}&select=*`);
  const inquiry = rows && rows[0];
  if (!inquiry) return json({ error: "Inquiry not found." }, 404);
  if (inquiry.confirmation_sent_at) return json({ ok: true, skipped: "already sent" });
  const settings = await getSetting("email");
  if (settings.auto_confirm === false) return json({ ok: true, skipped: "auto confirm is off" });
  if (!settings.resend_api_key) return json({ ok: true, skipped: "no resend key" });
  if (!inquiry.email || !validEmail(inquiry.email)) return json({ ok: true, skipped: "invalid recipient" });

  const mail = confirmationEmail(inquiry);
  const fromAddr = String(settings.default_from || "hello@fubrio.in");
  const fromName = String(settings.from_name || "Fubrio");
  try {
    const sent = await resendSend(settings, {
      from: `${fromName} <${fromAddr}>`,
      to: [inquiry.email],
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      reply_to: settings.reply_to || fromAddr,
    });
    await db("emails", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify({
        direction: "out",
        from_email: fromAddr,
        from_name: fromName,
        to_emails: [inquiry.email],
        subject: mail.subject,
        text_body: mail.text,
        html_body: mail.html,
        snippet: makeSnippet(mail.text, mail.html),
        provider_id: sent.id || null,
        status: "sent",
        read: true,
        folder: "sent",
        thread_id: `inquiry-${inquiry.ref}`,
      }),
    });
    await db(`inquiries?id=eq.${inquiry.id}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: JSON.stringify({ confirmation_sent_at: new Date().toISOString() }),
    });
    return json({ ok: true, sent: true, id: sent.id });
  } catch (error) {
    return json({ error: error.message || "Confirmation email failed." }, 502);
  }
}

export { handleEmailSend, handleEmailAttachment, handleInbound, handleEmailConfirm };
