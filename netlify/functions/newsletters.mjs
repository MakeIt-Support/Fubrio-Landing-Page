// Newsletter drafts, sending, campaign history and unsubscribe links.
import { RESEND_API, json, db, authorize, getSetting, validEmail, esc, chunk, resendSend } from "./lib.mjs";
import { sendAlert } from "./alerts.mjs";

// ---------- Newsletters ----------

function renderInline(value) {
  let s = esc(value);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" style="color:#b5552f;text-decoration:underline">$1</a>');
  return s;
}

function renderNewsletterBody(content) {
  const blocks = String(content || "")
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  return blocks
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length && lines.every((l) => /^[-*]\s+/.test(l))) {
        return `<ul style="margin:0 0 18px;padding-left:20px">${lines
          .map((l) => `<li style="margin-bottom:6px">${renderInline(l.replace(/^[-*]\s+/, ""))}</li>`)
          .join("")}</ul>`;
      }
      if (/^#{2,3}\s+/.test(block)) {
        return `<h2 style="margin:26px 0 10px;font-size:19px;line-height:1.3;color:#151517">${renderInline(block.replace(/^#{2,3}\s+/, ""))}</h2>`;
      }
      if (/^#\s+/.test(block)) {
        return `<h1 style="margin:0 0 12px;font-size:23px;line-height:1.25;color:#151517">${renderInline(block.replace(/^#\s+/, ""))}</h1>`;
      }
      if (/^>\s+/.test(block)) {
        return `<blockquote style="margin:0 0 18px;padding:8px 16px;border-left:3px solid #d26a42;color:#55514a">${renderInline(block.replace(/^>\s+/, ""))}</blockquote>`;
      }
      return `<p style="margin:0 0 16px">${lines.map(renderInline).join("<br>")}</p>`;
    })
    .join("");
}

function newsletterEmail(newsletter, unsubscribeUrl) {
  const bodyHtml = renderNewsletterBody(newsletter.content);
  const inner = `
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(newsletter.preview_text || "")}</div>
    ${bodyHtml}
    <p style="margin:24px 0 0;font-size:13px;color:#77736c">Nithin<br><strong style="color:#151517">Fubrio</strong></p>`;
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f3f1ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#151517">
  <div style="padding:28px 14px">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e4e0d8;border-radius:14px;overflow:hidden">
      <div style="background:#0b0b0d;padding:22px 28px">
        <span style="display:inline-block;color:#f2f0ea;font-size:15px;font-weight:800;letter-spacing:5px">FUBRIO</span>
        <span style="float:right;color:#9a968d;font-size:11px;letter-spacing:2px;text-transform:uppercase;padding-top:3px">Monthly letter</span>
      </div>
      <div style="padding:28px;font-size:15px;line-height:1.65">${inner}</div>
      <div style="padding:18px 28px;border-top:1px solid #ece8e1;background:#faf9f6;color:#77736c;font-size:12px;line-height:1.6">
        You get this letter because you signed up at <a href="https://fubrio.in" style="color:#b5552f;text-decoration:none">fubrio.in</a>.<br>
        Fubrio, India &middot; <a href="${esc(unsubscribeUrl)}" style="color:#b5552f;text-decoration:underline">Unsubscribe</a>
      </div>
    </div>
  </div></body></html>`;
  const text = [
    String(newsletter.content || "").trim(),
    "",
    "Nithin",
    "Fubrio",
    "",
    "Unsubscribe: " + unsubscribeUrl,
  ].join("\n");
  return { html, text };
}

async function sendNewsletter(auth, body) {
  const id = String(body.id || "");
  if (!id) return json({ error: "Missing newsletter id." }, 400);
  const rows = await db(`newsletters?id=eq.${encodeURIComponent(id)}&select=*`);
  const nl = rows && rows[0];
  if (!nl) return json({ error: "Newsletter not found." }, 404);
  if (nl.status === "sent") return json({ error: "This newsletter was already sent." }, 400);
  if (!String(nl.subject || "").trim()) return json({ error: "Add a subject before sending." }, 400);
  if (!String(nl.content || "").trim()) return json({ error: "Write the newsletter before sending." }, 400);

  const emailSettings = await getSetting("email");
  const key = String(emailSettings.resend_api_key || "").trim();
  if (!key) return json({ error: "No Resend API key is saved. Add it in Settings, then Email." }, 400);
  const fromAddr = String(emailSettings.default_from || "hello@fubrio.in");
  const fromName = String(emailSettings.from_name || "Fubrio");
  const replyTo = String(emailSettings.reply_to || fromAddr);

  const subs = await db("subscribers?unsubscribed_at=is.null&select=email,unsubscribe_token&order=created_at.asc");
  if (!subs || subs.length === 0) return json({ error: "No active subscribers yet. Share the signup form on fubrio.in first." }, 400);

  let sentCount = 0;
  let failedCount = 0;
  const errors = [];
  for (const batch of chunk(subs, 40)) {
    const payload = batch.map((sub) => {
      const pageUrl = `https://fubrio.in/unsubscribe?token=${sub.unsubscribe_token}`;
      const oneClick = `https://fubrio.in/api/unsubscribe?token=${sub.unsubscribe_token}`;
      const mail = newsletterEmail(nl, pageUrl);
      return {
        from: `${fromName} <${fromAddr}>`,
        to: [sub.email],
        subject: nl.subject,
        html: mail.html,
        text: mail.text,
        reply_to: replyTo,
        headers: {
          "List-Unsubscribe": `<${oneClick}>, <mailto:${fromAddr}?subject=unsubscribe>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      };
    });
    try {
      const res = await fetch(`${RESEND_API}/emails/batch`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        sentCount += batch.length;
      } else {
        failedCount += batch.length;
        errors.push(data?.message || data?.error?.message || `Resend refused the batch (${res.status}).`);
      }
    } catch (error) {
      failedCount += batch.length;
      errors.push(String(error.message || "Network error."));
    }
  }

  if (sentCount === 0) {
    return json({ error: errors[0] || "Could not send the newsletter." }, 502);
  }

  await db(`newsletters?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    prefer: "return=minimal",
    actor: auth.user.email,
    body: JSON.stringify({
      status: "sent",
      sent_at: new Date().toISOString(),
      recipients_count: sentCount,
      failed_count: failedCount,
      updated_at: new Date().toISOString(),
    }),
  });
  await sendAlert("newsletter", { subject: nl.subject, sent: sentCount, failed: failedCount }).catch(() => {});
  return json({ ok: true, sent: sentCount, failed: failedCount, errors: errors.slice(0, 3) });
}

async function handleNewsletters(req) {
  if (req.method === "GET") {
    const auth = await authorize(req, "newsletters", "view");
    if (!auth) return json({ error: "You do not have permission to view newsletters." }, 403);
    const rows = await db("newsletters?select=*&order=created_at.desc");
    const subs = await db("subscribers?unsubscribed_at=is.null&select=id");
    return json({ newsletters: rows || [], active_subscribers: Array.isArray(subs) ? subs.length : 0 });
  }
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "save");

  if (action === "delete") {
    const auth = await authorize(req, "newsletters", "delete");
    if (!auth) return json({ error: "You do not have permission to delete newsletters." }, 403);
    const id = String(body.id || "");
    if (!id) return json({ error: "Missing newsletter id." }, 400);
    await db(`newsletters?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", prefer: "return=minimal", actor: auth.user.email });
    return json({ ok: true });
  }

  if (action === "send") {
    const auth = await authorize(req, "newsletters", "send");
    if (!auth) return json({ error: "You do not have permission to send newsletters." }, 403);
    return await sendNewsletter(auth, body);
  }

  if (action === "test") {
    const auth = await authorize(req, "newsletters", "send");
    if (!auth) return json({ error: "You do not have permission to send newsletters." }, 403);
    const to = String(body.test_email || "").trim().toLowerCase();
    if (!validEmail(to)) return json({ error: "Enter a valid email address for the test." }, 400);
    let nl = null;
    if (body.id) {
      const rows = await db(`newsletters?id=eq.${encodeURIComponent(String(body.id))}&select=*`);
      nl = rows && rows[0] ? rows[0] : null;
    }
    if (!nl && body.subject && body.content) {
      nl = { subject: String(body.subject), content: String(body.content), preview_text: String(body.preview_text || "") };
    }
    if (!nl) return json({ error: "Add a subject and some content first." }, 400);
    if (!String(nl.subject || "").trim()) return json({ error: "Add a subject first." }, 400);
    if (!String(nl.content || "").trim()) return json({ error: "Write the newsletter first." }, 400);
    const emailSettings = await getSetting("email");
    const fromAddr = String(emailSettings.default_from || "hello@fubrio.in");
    const fromName = String(emailSettings.from_name || "Fubrio");
    const mail = newsletterEmail(nl, "https://fubrio.in/unsubscribe?token=00000000-0000-0000-0000-000000000000");
    try {
      const sent = await resendSend(emailSettings, {
        from: `${fromName} <${fromAddr}>`,
        to: [to],
        subject: `[Test] ${nl.subject}`,
        html: mail.html,
        text: mail.text,
        reply_to: String(emailSettings.reply_to || fromAddr),
      });
      return json({ ok: true, sent: true, to, id: sent.id });
    } catch (error) {
      return json({ error: error.message || "Could not send the test newsletter." }, error.status || 502);
    }
  }

  const id = String(body.id || "");
  const auth = id ? await authorize(req, "newsletters", "edit") : await authorize(req, "newsletters", "create");
  if (!auth) return json({ error: "You do not have permission to save newsletters." }, 403);
  const subject = String(body.subject || "").trim();
  const content = String(body.content || "").trim();
  if (!subject) return json({ error: "Add a subject." }, 400);
  if (!content) return json({ error: "Write the newsletter first." }, 400);
  const payload = {
    subject,
    preview_text: String(body.preview_text || "").trim(),
    content,
    updated_at: new Date().toISOString(),
  };
  if (id) {
    const rows = await db(`newsletters?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      prefer: "return=representation",
      actor: auth.user.email,
      body: JSON.stringify(payload),
    });
    return json({ ok: true, newsletter: rows && rows[0] ? rows[0] : null });
  }
  const rows = await db("newsletters", {
    method: "POST",
    prefer: "return=representation",
    actor: auth.user.email,
    body: JSON.stringify({ ...payload, status: "draft", created_by: auth.user.email, created_at: new Date().toISOString() }),
  });
  return json({ ok: true, newsletter: rows && rows[0] ? rows[0] : null });
}

async function handleUnsubscribe(req, url) {
  const token = url.searchParams.get("token") || "";
  if (!/^[0-9a-f-]{36}$/i.test(token)) return json({ error: "This unsubscribe link is not valid." }, 400);
  const rows = await db(`subscribers?unsubscribe_token=eq.${encodeURIComponent(token)}&select=id,email,unsubscribed_at`);
  const sub = rows && rows[0];
  if (!sub) return json({ error: "We could not find this subscription." }, 404);
  if (req.method === "GET") return json({ ok: true, email: sub.email, unsubscribed: Boolean(sub.unsubscribed_at) });
  if (req.method === "POST") {
    if (!sub.unsubscribed_at) {
      await db(`subscribers?id=eq.${encodeURIComponent(sub.id)}`, {
        method: "PATCH",
        prefer: "return=minimal",
        body: JSON.stringify({ unsubscribed_at: new Date().toISOString() }),
      });
    }
    return json({ ok: true, email: sub.email, unsubscribed: true });
  }
  return json({ error: "Method not allowed." }, 405);
}

export { renderInline, renderNewsletterBody, newsletterEmail, sendNewsletter, handleNewsletters, handleUnsubscribe };
