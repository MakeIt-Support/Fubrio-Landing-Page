// Telegram and Discord alerts for new orders, mail, subscribers and newsletters.
import { json, getSetting, getInternal, authorize, cleanList, indiaTime } from "./lib.mjs";

function alertText(type, data) {
  const d = data || {};
  if (type === "inquiry") {
    const lines = [
      "New order " + (d.ref || ""),
      "",
      "Name: " + (d.name || ""),
      "Email: " + (d.email || ""),
      d.handle ? "Company or project: " + d.handle : "",
      d.website ? "Website: " + d.website : "",
      "Request type: " + (d.role === "partnership" ? "Partnership" : "Project"),
      d.audience_scale ? "Project or partnership type: " + d.audience_scale : "",
      d.budget ? "Budget: " + d.budget : "",
      "",
      "Message:",
      String(d.message || "").slice(0, 1500),
      "",
      "Time: " + indiaTime(d.created_at),
    ];
    return lines.filter((line) => line !== "").join("\n").replace("\nMessage:", "\n\nMessage:");
  }
  if (type === "subscriber") {
    return ["New newsletter subscriber", "", "Email: " + (d.email || ""), "Time: " + indiaTime(d.created_at)].join("\n");
  }
  if (type === "mail") {
    const from = d.from_name ? `${d.from_name} <${d.from_email || ""}>` : d.from_email || "Unknown sender";
    const to = cleanList(d.to_emails).join(", ");
    return [
      "New email in the Fubrio inbox",
      "",
      "From: " + from,
      "To: " + (to || "-"),
      "Subject: " + (d.subject || "(no subject)"),
      "",
      String(d.snippet || d.text_body || "").slice(0, 600),
      "",
      "Time: " + indiaTime(d.created_at),
    ].join("\n");
  }
  if (type === "newsletter") {
    return [
      "Newsletter sent",
      "",
      "Subject: " + (d.subject || ""),
      "Delivered to: " + (d.sent ?? 0) + " subscribers",
      d.failed ? "Failed: " + d.failed : "",
    ]
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

async function sendAlert(type, data) {
  const alerts = await getSetting("alerts");
  const flag = alerts[`notify_${type}`] !== false;
  if (!flag) return { skipped: true };
  const text = alertText(type, data);
  if (!text) return { skipped: true };
  const results = {};
  const token = String(alerts.telegram_bot_token || "").trim();
  const chatId = String(alerts.telegram_chat_id || "").trim();
  if (token && chatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      });
      const body = await res.json().catch(() => ({}));
      results.telegram = res.ok && body.ok ? "sent" : body.description || "failed";
    } catch (error) {
      results.telegram = String(error.message || "failed");
    }
  }
  const discord = String(alerts.discord_webhook_url || "").trim();
  if (discord) {
    try {
      const res = await fetch(discord, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text.slice(0, 1900) }),
      });
      results.discord = res.ok ? "sent" : `failed (${res.status})`;
    } catch (error) {
      results.discord = String(error.message || "failed");
    }
  }
  return results;
}

async function handleNotify(req) {
  const secret = req.headers.get("x-internal-secret") || "";
  const expected = await getInternal("webhook_secret");
  if (!expected || secret !== expected) return json({ error: "Not allowed." }, 403);
  const body = await req.json().catch(() => ({}));
  const map = { inquiries: "inquiry", subscribers: "subscriber", emails: "mail" };
  const type = map[body.type] || String(body.type || "");
  if (!type) return json({ error: "Missing alert type." }, 400);
  const results = await sendAlert(type, body.data || {});
  return json({ ok: true, results });
}

async function handleAlertsTest(req) {
  const auth = await authorize(req, null, null);
  if (!auth || !auth.admin) return json({ error: "Only the admin can test alerts." }, 403);
  const body = await req.json().catch(() => ({}));
  const channel = String(body.channel || "telegram");
  const alerts = await getSetting("alerts");
  const text = "Fubrio alerts are connected. This is a test message.";
  try {
    if (channel === "telegram") {
      const token = String(alerts.telegram_bot_token || "").trim();
      const chatId = String(alerts.telegram_chat_id || "").trim();
      if (!token || !chatId) return json({ error: "Add the Telegram bot token and chat ID first." }, 400);
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) return json({ error: data.description || "Telegram refused the message. Check the token and chat ID." }, 400);
      return json({ ok: true });
    }
    if (channel === "discord") {
      const url = String(alerts.discord_webhook_url || "").trim();
      if (!url) return json({ error: "Add the Discord webhook URL first." }, 400);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      if (!res.ok) return json({ error: `Discord refused the message (${res.status}). Check the webhook URL.` }, 400);
      return json({ ok: true });
    }
    return json({ error: "Unknown channel." }, 400);
  } catch (error) {
    return json({ error: error.message || "Could not send the test." }, 502);
  }
}

async function handleAlertsChatId(req) {
  const auth = await authorize(req, null, null);
  if (!auth || !auth.admin) return json({ error: "Only the admin can do this." }, 403);
  const alerts = await getSetting("alerts");
  const token = String(alerts.telegram_bot_token || "").trim();
  if (!token) return json({ error: "Add the Telegram bot token first, then save." }, 400);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=50`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) return json({ error: data.description || "Telegram refused the bot token." }, 400);
    const chats = [];
    for (const update of data.result || []) {
      const msg = update.message || update.channel_post || update.edited_message || update.my_chat_member;
      const chat = msg?.chat;
      if (!chat) continue;
      if (!chats.some((c) => c.id === String(chat.id))) {
        chats.push({
          id: String(chat.id),
          title: chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(" ") || chat.username || "Chat",
        });
      }
    }
    return json({ ok: true, chats });
  } catch (error) {
    return json({ error: error.message || "Could not ask Telegram." }, 502);
  }
}

export { alertText, sendAlert, handleNotify, handleAlertsTest, handleAlertsChatId };
