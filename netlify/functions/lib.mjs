// Shared helpers for the Fubrio API.
import crypto from "node:crypto";

const ADMINS = ["hello@fubrio.in", "nithincrazy081563@gmail.com"];
const RESEND_API = "https://api.resend.com";
const GMAIL_API = "https://gmail.googleapis.com/gmail/v1";
const GMAIL_REDIRECT = "https://fubrio.in/api/gmail/callback";
const PERMISSIONS = {
  notes: ["view", "create", "edit", "delete"],
  products: ["view", "create", "edit", "delete"],
  services: ["view", "create", "edit", "delete"],
  team: ["view", "create", "edit", "delete"],
  inquiries: ["view", "update", "delete"],
  subscribers: ["view", "delete"],
  emails: ["view", "send", "delete"],
  newsletters: ["view", "create", "edit", "delete", "send"],
  audit: ["view"],
};

function env(name) {
  return process.env[name] || "";
}
function sbUrl() {
  return env("SUPABASE_URL").replace(/\/$/, "");
}
function sbKey() {
  return env("SUPABASE_SERVICE_ROLE_KEY");
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function db(path, options = {}) {
  const headers = {
    apikey: sbKey(),
    Authorization: `Bearer ${sbKey()}`,
    "Content-Type": "application/json",
    Prefer: options.prefer || "return=representation",
    ...(options.actor ? { "x-actor-email": String(options.actor) } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${sbUrl()}/rest/v1/${path}`, { ...options, headers });
  const raw = await res.text();
  if (!res.ok) throw new Error(`Database error (${res.status}): ${raw.slice(0, 300)}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

async function getSetting(id) {
  const rows = await db(`app_settings?id=eq.${id}&select=value`);
  return rows && rows[0] ? rows[0].value : {};
}

async function saveSetting(id, value) {
  await db("app_settings?on_conflict=id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: JSON.stringify({ id, value, updated_at: new Date().toISOString() }),
  });
}

async function getInternal(key) {
  const rows = await db(`internal_config?key=eq.${encodeURIComponent(key)}&select=value`);
  return rows && rows[0] ? rows[0].value : "";
}

async function currentUser(req) {
  const header = req.headers.get("authorization") || "";
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const res = await fetch(`${sbUrl()}/auth/v1/user`, {
    headers: { apikey: sbKey(), Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const user = await res.json();
  return { id: user.id, email: String(user.email || "").toLowerCase() };
}

async function authorize(req, section, action) {
  const user = await currentUser(req);
  if (!user) return null;
  if (ADMINS.includes(user.email)) return { user, admin: true, staff: null };
  if (!section || !action) return null;
  const rows = await db(`staff?user_id=eq.${user.id}&select=*`);
  const staff = rows && rows[0];
  if (!staff || !staff.active) return null;
  const allowed = [action];
  if (section === "newsletters" && action === "view") allowed.push("send");
  if (section === "emails" && action === "view") allowed.push("send");
  if (!allowed.some((a) => staff.permissions?.[section]?.[a] === true)) return null;
  return { user, admin: false, staff };
}

function cleanList(value) {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === "string") return value.split(",").map((v) => v.trim()).filter(Boolean);
  return [];
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripHtml(value) {
  return String(value ?? "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function makeSnippet(text, html) {
  const source = text && text.trim() ? text : stripHtml(html);
  return source.replace(/\s+/g, " ").trim().slice(0, 220);
}

function parseAddress(value) {
  const v = String(value || "").trim();
  const m = v.match(/^(.*)<([^>]+)>\s*$/);
  if (m) return { name: m[1].trim().replace(/^"|"$/g, "").replace(/\\"/g, '"'), email: m[2].trim().toLowerCase() };
  return { name: "", email: v.replace(/^<|>$/g, "").trim().toLowerCase() };
}

function splitAddressHeader(value) {
  return String(value || "")
    .split(/,\s*(?![^<]*>)/)
    .map((item) => parseAddress(item).email)
    .filter(validEmail);
}

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

function indiaTime(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";
}

async function resendSend(settings, payload) {
  const key = String(settings.resend_api_key || "").trim();
  if (!key) {
    const err = new Error("No Resend API key is saved. Add it in Settings, then Email.");
    err.status = 400;
    throw err;
  }
  const body = { from: payload.from, to: payload.to, subject: payload.subject };
  if (payload.cc?.length) body.cc = payload.cc;
  if (payload.bcc?.length) body.bcc = payload.bcc;
  if (payload.html) body.html = payload.html;
  if (payload.text) body.text = payload.text;
  if (payload.reply_to) body.reply_to = payload.reply_to;
  if (payload.headers && Object.keys(payload.headers).length) body.headers = payload.headers;
  if (payload.attachments?.length) body.attachments = payload.attachments;
  const res = await fetch(`${RESEND_API}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.message || data?.error?.message || `Resend failed (${res.status})`);
    err.status = res.status === 401 || res.status === 403 ? 400 : 502;
    throw err;
  }
  return data;
}

function plainToHtml(text) {
  const paras = String(text || "")
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px;line-height:1.65">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return emailShell(paras);
}

function emailShell(inner) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f3f1ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#151517">
  <div style="padding:28px 14px">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e4e0d8;border-radius:14px;overflow:hidden">
      <div style="background:#0b0b0d;padding:20px 28px">
        <span style="display:inline-block;color:#f2f0ea;font-size:15px;font-weight:800;letter-spacing:5px">FUBRIO</span>
      </div>
      <div style="padding:28px;font-size:15px;line-height:1.65">${inner}</div>
      <div style="padding:18px 28px;border-top:1px solid #ece8e1;background:#faf9f6;color:#77736c;font-size:12px;line-height:1.6">
        Fubrio, India &middot; <a href="https://fubrio.in" style="color:#b5552f;text-decoration:none">fubrio.in</a> &middot; <a href="mailto:hello@fubrio.in" style="color:#b5552f;text-decoration:none">hello@fubrio.in</a>
      </div>
    </div>
  </div></body></html>`;
}

function confirmationEmail(inquiry) {
  const ref = String(inquiry.ref || "");
  const first = String(inquiry.name || "there").trim().split(/\s+/)[0] || "there";
  const isPartner = inquiry.role === "partnership";
  const rows = [
    ["Order ID", ref],
    ["Request type", isPartner ? "Partnership" : "Project"],
    [isPartner ? "Partnership" : "Project", inquiry.audience_scale || "Not specified"],
  ];
  if (inquiry.budget) rows.push(["Budget range", inquiry.budget]);
  if (inquiry.handle) rows.push(["Company or project", inquiry.handle]);
  if (inquiry.website) rows.push(["Website", inquiry.website]);

  const rowsHtml = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:9px 0;color:#77736c;font-size:12px;letter-spacing:.06em;text-transform:uppercase;vertical-align:top;width:42%">${esc(label)}</td><td style="padding:9px 0;font-weight:600;color:#151517;font-size:14px;vertical-align:top">${esc(value)}</td></tr>`,
    )
    .join("");

  const subject = `Order ${ref} received - Fubrio`;
  const text = [
    `Hi ${first},`,
    "",
    "Thanks for sending this in. We have your request and your order ID is " + ref + ".",
    "",
    "Order ID: " + ref,
    "Request type: " + (isPartner ? "Partnership" : "Project"),
    (isPartner ? "Partnership" : "Project") + ": " + (inquiry.audience_scale || "Not specified"),
    ...(inquiry.budget ? ["Budget range: " + inquiry.budget] : []),
    ...(inquiry.handle ? ["Company or project: " + inquiry.handle] : []),
    ...(inquiry.website ? ["Website: " + inquiry.website] : []),
    "",
    "What happens next:",
    "1. One of us reads your note, usually the same day.",
    "2. We reply with a few questions or a time for a short call.",
    "3. You get a written scope with a fixed price and timeline before any work starts.",
    "",
    "You do not need to send the details again. Reply to this email if anything changes.",
    "",
    "Nithin",
    "Fubrio",
    "hello@fubrio.in",
    "https://fubrio.in",
  ].join("\n");

  const inner = `
    <p style="margin:0 0 16px">Hi ${esc(first)},</p>
    <p style="margin:0 0 16px">Thanks for sending this in. We have your request and your order ID is <strong>${esc(ref)}</strong>. Keep this ID for any follow up.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:20px 0;border-top:1px solid #ece8e1;border-bottom:1px solid #ece8e1">${rowsHtml}</table>
    <p style="margin:0 0 8px;font-weight:700">What happens next</p>
    <ol style="margin:0 0 18px;padding-left:20px">
      <li style="margin-bottom:6px">One of us reads your note, usually the same day.</li>
      <li style="margin-bottom:6px">We reply with a few questions or a time for a short call.</li>
      <li style="margin-bottom:6px">You get a written scope with a fixed price and timeline before any work starts.</li>
    </ol>
    <p style="margin:0 0 20px">You do not need to send the details again. Reply to this email if anything changes.</p>
    <p style="margin:0">Nithin<br><strong>Fubrio</strong></p>`;

  return { subject, text, html: emailShell(inner) };
}

// ---------- Storage for sent attachments ----------

async function uploadAttachment(name, type, base64) {
  const safe = name.replace(/[^\w.\-]+/g, "_").slice(0, 80) || "file";
  const path = `${crypto.randomUUID()}/${safe}`;
  const buf = Buffer.from(base64, "base64");
  const res = await fetch(`${sbUrl()}/storage/v1/object/attachments/${encodeURIComponent(path).replace(/%2F/g, "/")}`, {
    method: "POST",
    headers: {
      apikey: sbKey(),
      Authorization: `Bearer ${sbKey()}`,
      "Content-Type": type || "application/octet-stream",
      "x-upsert": "true",
    },
    body: buf,
  });
  if (!res.ok) return "";
  return path;
}

async function downloadStoredAttachment(path) {
  const res = await fetch(`${sbUrl()}/storage/v1/object/attachments/${path}`, {
    headers: { apikey: sbKey(), Authorization: `Bearer ${sbKey()}` },
  });
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

export { ADMINS, RESEND_API, GMAIL_API, GMAIL_REDIRECT, PERMISSIONS, env, sbUrl, sbKey, json, db, getSetting, saveSetting, getInternal, currentUser, authorize, cleanList, validEmail, esc, stripHtml, makeSnippet, parseAddress, splitAddressHeader, chunk, indiaTime, resendSend, plainToHtml, emailShell, confirmationEmail, uploadAttachment, downloadStoredAttachment };
