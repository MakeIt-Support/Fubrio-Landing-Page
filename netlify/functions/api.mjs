// Fubrio API router. Runs as a Netlify Function (classic handler).
// Talks to Supabase, Resend and Google over HTTP.
import { sbUrl, sbKey, json, db } from "./lib.mjs";
import { handleEmailSend, handleEmailAttachment, handleInbound, handleEmailConfirm } from "./email.mjs";
import { handleGmailConnect, handleGmailCallback, handleGmailSync, handleGmailDisconnect, handleEmailSync } from "./gmail.mjs";
import { handleNotify, handleAlertsTest, handleAlertsChatId } from "./alerts.mjs";
import { handleNewsletters, handleUnsubscribe } from "./newsletters.mjs";
import { handleAi, handleStaff, handleSettings } from "./admin.mjs";

export const config = { path: "/api/*" };

async function app(req) {
  const url = new URL(req.url);
  let path = url.pathname;
  if (path.startsWith("/.netlify/functions/api")) path = "/api" + path.slice("/.netlify/functions/api".length);
  if (!path.startsWith("/api")) path = "/api" + path;
  if (path.length > 4 && path.endsWith("/")) path = path.slice(0, -1);

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": url.origin,
        "Access-Control-Allow-Headers": "authorization, content-type, x-internal-secret",
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      },
    });
  }

  try {
    if (path === "/api/health") {
      let dbOk = false;
      let dbError = "";
      try {
        const probe = await db("app_settings?id=eq.email&select=id");
        dbOk = Array.isArray(probe) && probe.length > 0;
      } catch (error) {
        dbError = String(error.message || error).slice(0, 200);
      }
      return json({ ok: true, service: "fubrio-api", time: new Date().toISOString(), env: Boolean(sbUrl() && sbKey()), db: dbOk, dbError });
    }
    if (path === "/api/email/send" && req.method === "POST") return await handleEmailSend(req);
    if (path === "/api/email/inbound") {
      if (req.method === "GET") return json({ ok: true, info: "Inbound email webhook. Gmail sync is the main inbox path." });
      if (req.method === "POST") return await handleInbound(req, url);
    }
    if (path === "/api/email/sync" && req.method === "POST") return await handleEmailSync(req);
    if (path === "/api/email/confirm" && req.method === "POST") return await handleEmailConfirm(req);
    if (path === "/api/email/attachment" && req.method === "GET") return await handleEmailAttachment(req, url);

    if (path === "/api/gmail/connect" && req.method === "GET") return await handleGmailConnect(req);
    if (path === "/api/gmail/callback" && req.method === "GET") return await handleGmailCallback(url);
    if (path === "/api/gmail/sync" && req.method === "POST") return await handleGmailSync(req);
    if (path === "/api/gmail/disconnect" && req.method === "POST") return await handleGmailDisconnect(req);

    if (path === "/api/notify" && req.method === "POST") return await handleNotify(req);
    if (path === "/api/alerts/test" && req.method === "POST") return await handleAlertsTest(req);
    if (path === "/api/alerts/chat-id" && req.method === "POST") return await handleAlertsChatId(req);

    if (path === "/api/newsletters") return await handleNewsletters(req);
    if (path === "/api/unsubscribe") return await handleUnsubscribe(req, url);

    if (path === "/api/ai" && req.method === "POST") return await handleAi(req);
    if (path === "/api/staff") return await handleStaff(req);
    if (path === "/api/settings") return await handleSettings(req);
    return json({ error: "Not found." }, 404);
  } catch (error) {
    return json({ error: error.message || "Server error." }, error.status || 500);
  }
}

// Netlify classic handler wrapper so the same code runs from a plain zip.
export async function handler(event) {
  const headers = {};
  for (const [key, value] of Object.entries(event.headers || {})) headers[key] = value;
  const host = headers.host || "fubrio.in";
  const proto = headers["x-forwarded-proto"] || "https";
  const search = event.rawQuery ? `?${event.rawQuery}` : "";
  const url = event.rawUrl || `${proto}://${host}${event.path}${search}`;
  const method = event.httpMethod || "GET";
  const init = { method, headers };
  if (method !== "GET" && method !== "HEAD" && event.body != null) {
    init.body = event.isBase64Encoded ? Buffer.from(event.body, "base64") : event.body;
  }
  const req = new Request(url, init);
  const res = await app(req);
  const outHeaders = {};
  res.headers.forEach((value, key) => {
    outHeaders[key] = value;
  });
  return { statusCode: res.status, headers: outHeaders, body: await res.text() };
}

export default handler;
