// Shared helpers for the Fubrio API.
import crypto from "node:crypto";

const ADMINS = ["hello@fubrio.in", "nithincrazy081563@gmail.com"];
const RESEND_API = "https://api.resend.com";
const GMAIL_API = "https://gmail.googleapis.com/gmail/v1";
const GMAIL_REDIRECT = "https://fubrio.in/api/gmail/callback";
const PERMISSIONS = {
  posts: ["view", "create", "edit", "delete"],
  products: ["view", "create", "edit", "delete"],
  services: ["view", "create", "edit", "delete"],
  team_members: ["view", "create", "edit", "delete"],
  inquiries: ["view", "edit", "delete"],
  emails: ["view", "send"],
  subscribers: ["view", "delete"],
  newsletters: ["view", "create", "edit", "delete", "send"],
  staff: ["view", "create", "edit", "delete"],
  settings: ["view", "edit"],
  audit: ["view"],
};

function env(name) {
  return process.env[name] || "";
}

function sbUrl() {
  return env("SUPABASE_URL");
}

function sbKey() {
  return env("SUPABASE_SERVICE_ROLE_KEY") || env("SUPABASE_SERVICE_KEY") || env("SUPABASE_ANON_KEY");
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

// Small Supabase REST helper. options.actor sets x-actor-email for the audit trigger.
async function db(path, options = {}) {
  const url = sbUrl();
  const key = sbKey();
  if (!url || !key) {
    const error = new Error("Supabase is not configured on the server.");
    error.status = 500;
    throw error;
  }
  const { method = "GET", body, prefer, actor } = options;
  const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;
  if (actor) headers["x-actor-email"] = actor;
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    const message = (data && (data.message || data.hint || data.error_description || data.error)) || `Request failed (${res.status})`;
    const error = new Error(String(message));
    error.status = res.status;
    throw error;
  }
  return data;
}

async function getSetting(id) {
  const rows = await db(`app_settings?id=eq.${encodeURIComponent(id)}&select=value`);
  const value = Array.isArray(rows) && rows[0] ? rows[0].value : null;
  return value && typeof value === "object" ? value : {};
}

async function saveSetting(id, value) {
  await db("app_settings?on_conflict=id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: { id, value, updated_at: new Date().toISOString() },
  });
}

async function getInternal(key) {
  const value = await getSetting("internal");
  return String(value[key] || "");
}

async function currentUser(req) {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const url = sbUrl();
  const anon = env("SUPABASE_ANON_KEY");
  if (!token || !url || !anon) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const user = await res.json();
    const email = String(user.email || "").toLowerCase();
    if (!email) return null;
    return { id: user.id, email, admin: ADMINS.includes(email) };
  } catch {
    return null;
  }
}

// Admin can do everything. Staff are checked against their permissions row.
async function authorize(req, section, action) {
  const user = await currentUser(req);
  if (!user) return null;
  if (user.admin) return user;
  const rows = await db(`staff?email=eq.${encodeURIComponent(user.email)}&select=*`);
  const staff = Array.isArray(rows) ? rows[0] : null;
  if (!staff) return null;
  if (!section) return { ...user, staff };
  const perms = staff.permissions && typeof staff.permissions === "object" ? staff.permissions : {};
  const list = Array.isArray(perms[section]) ? perms[section] : [];
  if (action && !list.includes(action)) return null;
  return { ...user, staff, perms };
}

function cleanList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item || "").trim()).filter(Boolean);
  if (typeof value === "string") return value.split(/[;,]/).map((item) => item.trim()).filter(Boolean);
  return [];
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripHtml(value) {
  return String(value || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function makeSnippet(text, html) {
  const source = String(text || "").trim() || stripHtml(html || "");
  return source.slice(0, 240);
}

function parseAddress(value) {
  const raw = String(value || "").trim();
  const match = raw.match(/<([^>]+)>/);
  const email = (match ? match[1] : raw).trim().toLowerCase();
  let name = match ? raw.slice(0, match.index).trim() : "";
  name = name.replace(/^["']|["']$/g, "").trim();
  return { email, name };
}

function splitAddressHeader(value) {
  return String(value || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => parseAddress(part));
}

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

function indiaTime(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return String(value || "");
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
}

async function resendSend(settings, payload) {
  const key = String(settings.api_key || "").trim();
  if (!key) {
    const error = new Error("Resend API key is not set. Add it in Settings then Email.");
    error.status = 400;
    throw error;
  }
  const res = await fetch(`${RESEND_API}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.message || data.error || `Resend refused the message (${res.status}).`;
    const error = new Error(String(message));
    error.status = res.status >= 400 && res.status < 500 ? 400 : 502;
    throw error;
  }
  return data;
}

function plainToHtml(text) {
  const safe = esc(text || "");
  const linked = safe.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#1f6f5c">$1</a>');
  return linked.replace(/\r?\n/g, "<br>");
}

function emailShell(inner) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f3f1ea;font-family:Arial,Helvetica,sans-serif;color:#1c1c1c"><div style="max-width:600px;margin:0 auto;padding:28px 20px"><div style="font-size:20px;font-weight:700;letter-spacing:-0.02em;margin-bottom:18px">Fubrio</div><div style="background:#ffffff;border:1px solid #e4e0d4;border-radius:14px;padding:26px;font-size:15px;line-height:1.65">${inner}</div><div style="font-size:12px;color:#7a7568;margin-top:18px;line-height:1.6">Fubrio, software studio. This email was sent by Fubrio regarding your order.</div></div></body></html>`;
}

// Confirmation email for a new order or partnership request.
function confirmationEmail(inquiry) {
  const ref = inquiry.ref || "";
  const name = String(inquiry.name || "there").split(" ")[0];
  const partnership = inquiry.role === "partnership";
  const kind = partnership ? "partnership request" : "project request";
  const rows = [
    ["Reference", ref],
    ["Name", inquiry.name || ""],
    ["Email", inquiry.email || ""],
    ["Request type", partnership ? "Partnership" : "Project"],
    inquiry.handle ? [partnership ? "Company" : "Project or company", inquiry.handle] : null,
    inquiry.website ? ["Website", inquiry.website] : null,
    inquiry.audience_scale ? [partnership ? "Partnership type" : "Project type", inquiry.audience_scale] : null,
    inquiry.budget ? ["Budget", inquiry.budget] : null,
  ].filter(Boolean);
  const table = rows
    .map(([label, value]) => `<tr><td style="padding:6px 0;color:#7a7568;width:150px;vertical-align:top">${esc(label)}</td><td style="padding:6px 0;font-weight:600">${esc(value)}</td></tr>`)
    .join("");
  const inner = `<p style="margin:0 0 14px">Hi ${esc(name)},</p><p style="margin:0 0 14px">Thanks for reaching out to Fubrio. I received your ${esc(kind)} and will reply within one working day.</p><p style="margin:0 0 6px">Here is a copy of what you sent:</p><table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:14px">${table}</table><p style="margin:0 0 6px;color:#7a7568">Your message</p><div style="background:#f7f5ef;border-radius:10px;padding:14px;white-space:pre-wrap;margin-bottom:16px">${esc(String(inquiry.message || "").slice(0, 4000))}</div><p style="margin:0 0 6px">You can reply directly to this email. It reaches the Fubrio studio inbox.</p><p style="margin:14px 0 0">Nithin<br>Fubrio</p>`;
  const textLines = [
    `Hi ${name},`,
    "",
    `Thanks for reaching out to Fubrio. I received your ${kind} and will reply within one working day.`,
    "",
    "Here is a copy of what you sent:",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Your message:",
    String(inquiry.message || "").slice(0, 4000),
    "",
    "You can reply directly to this email. It reaches the Fubrio studio inbox.",
    "",
    "Nithin",
    "Fubrio",
  ];
  return {
    subject: `Order ${ref} received - Fubrio`,
    html: emailShell(inner),
    text: textLines.join("\n"),
  };
}

// ---------- Storage for sent attachments ----------

async function uploadAttachment(name, type, base64) {
  const url = sbUrl();
  const key = sbKey();
  if (!url || !key) {
    const error = new Error("Supabase is not configured on the server.");
    error.status = 500;
    throw error;
  }
  const raw = String(name || "file").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "file";
  const safe = raw.replace(/^[._]+/, "") || "file";
  const path = `${crypto.randomUUID()}/${safe}`;
  const buffer = Buffer.from(String(base64 || ""), "base64");
  if (!buffer.length) {
    const error = new Error("The attachment is empty.");
    error.status = 400;
    throw error;
  }
  if (buffer.length > 20 * 1024 * 1024) {
    const error = new Error("Each attachment must be 20 MB or less.");
    error.status = 400;
    throw error;
  }
  const res = await fetch(`${url}/storage/v1/object/attachments/${encodeURI(path)}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": type || "application/octet-stream", "x-upsert": "false" },
    body: buffer,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const error = new Error(data.message || `Could not store the attachment (${res.status}).`);
    error.status = 502;
    throw error;
  }
  return path;
}

async function downloadStoredAttachment(path) {
  const url = sbUrl();
  const key = sbKey();
  const res = await fetch(`${url}/storage/v1/object/attachments/${encodeURI(path)}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) return null;
  return { buffer: Buffer.from(await res.arrayBuffer()), type: res.headers.get("content-type") || "application/octet-stream" };
}

export { ADMINS, RESEND_API, GMAIL_API, GMAIL_REDIRECT, PERMISSIONS, env, sbUrl, sbKey, json, db, getSetting, saveSetting, getInternal, currentUser, authorize, cleanList, validEmail, esc, stripHtml, makeSnippet, parseAddress, splitAddressHeader, chunk, indiaTime, resendSend, plainToHtml, emailShell, confirmationEmail, uploadAttachment, downloadStoredAttachment };
